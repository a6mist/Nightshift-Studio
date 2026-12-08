import asyncio
from dataclasses import dataclass, field

STAGES = ["Research", "Script", "Scene plan", "Assets", "Render", "Titles and captions"]
ROLES = ["Researcher", "Scriptwriter", "Scriptwriter", "Editor", "Editor", "Social manager"]
STAGE_COST = [0.05, 0.08, 0.02, 1.10, 0.30, 0.02]  # USD per 60 seconds of video
HAND = ["Research done. Over to script!", "Script's written.", "Scenes are planned.",
        "Assets are ready.", "Render finished!", "Captions are done."]
PLATFORMS = ["YouTube", "Facebook", "TikTok"]
ALLOWED = {
    "working": {"review", "rejected"},
    "review": {"posting", "working", "rejected"},
    "posting": {"published"},
    "published": set(),
    "rejected": set(),
}


def stage_estimate(job: dict, stage: int) -> float:
    return round(STAGE_COST[stage] * job["length_seconds"] / 60, 4)


@dataclass
class StageResult:
    cost: float
    updates: dict = field(default_factory=dict)


class Bus:
    """Fan-out of events to every connected /events client."""

    def __init__(self):
        self.subs: set[asyncio.Queue] = set()

    def publish(self, ev: dict):
        for q in list(self.subs):
            try:
                q.put_nowait(ev)
            except asyncio.QueueFull:
                pass

    def subscribe(self) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue(maxsize=200)
        self.subs.add(q)
        return q

    def unsubscribe(self, q):
        self.subs.discard(q)


class Engine:
    def __init__(self, db, bus, producer, publisher):
        self.db, self.bus, self.producer, self.publisher = db, bus, producer, publisher
        self.tasks: set[asyncio.Task] = set()

    # ---- state ----
    def move(self, jid: int, new: str):
        job = self.db.get_job(jid)
        if new not in ALLOWED[job["status"]]:
            raise ValueError(f"A video that is {job['status']} cannot become {new}.")
        self.db.update_job(jid, status=new)

    def _note(self, jid, message, etype, role=None, text=None):
        self.db.add_log(jid, message)
        job = self.db.get_job(jid)
        self.bus.publish({"type": etype, "job_id": jid, "role": role, "text": text or message,
                          "status": job["status"], "stage": job["stage"]})

    def _spawn(self, coro):
        t = asyncio.create_task(coro)
        self.tasks.add(t)
        t.add_done_callback(self.tasks.discard)

    # ---- commands ----
    def new_job(self, topic, length_seconds, budget_cap_usd, platforms, reference_url=None) -> int:
        jid = self.db.create_job(topic, length_seconds, budget_cap_usd, platforms, reference_url)
        self._note(jid, "Brief received", "brief_received", "Researcher", "New brief! On it.")
        self._spawn(self._run(jid, 0))
        return jid

    def approve(self, jid):
        self._need(jid, "review", "Only videos waiting for review can be approved.")
        self.move(jid, "posting")
        self.db.add_approval(jid, "approved")
        self._note(jid, "You approved the video", "approved", "Publisher", "Approved! Posting now.")
        self._spawn(self._publish(jid))

    def request_changes(self, jid, notes):
        self._need(jid, "review", "Changes can only be requested while a video is waiting for review.")
        job = self.db.get_job(jid)
        self.db.update_job(jid, stage=1, revision=job["revision"] + 1, notes=notes)
        self.move(jid, "working")
        self.db.add_approval(jid, "changes_requested", notes)
        self._note(jid, f"Changes requested: {notes}", "changes_requested", "Scriptwriter", "Got it. Revising the script.")
        self._spawn(self._run(jid, 1))

    def reject(self, jid):
        job = self.db.get_job(jid)
        if job["status"] not in ("working", "review"):
            raise ValueError(f"A video that is {job['status']} cannot be rejected.")
        self.move(jid, "rejected")
        self.db.add_approval(jid, "rejected")
        self._note(jid, "You rejected the video", "rejected")

    def _need(self, jid, status, message):
        if self.db.get_job(jid)["status"] != status:
            raise ValueError(message)

    def resume(self):
        """After a restart, continue jobs that were mid-flight."""
        for j in self.db.list_jobs():
            if j["status"] == "working":
                self._spawn(self._run(j["id"], j["stage"]))
            elif j["status"] == "posting":
                self._spawn(self._publish(j["id"]))

    # ---- background work ----
    async def _run(self, jid, start):
        try:
            for stage in range(start, len(STAGES)):
                job = self.db.get_job(jid)
                if job["status"] != "working":
                    return
                if job["cost_usd"] + stage_estimate(job, stage) > job["budget_cap_usd"]:
                    self.move(jid, "rejected")
                    self._note(jid, "Stopped: budget cap reached", "budget_stop", ROLES[stage],
                               "I'm stopping here. We hit the budget cap.")
                    return
                res = await self.producer.run_stage(job, stage)
                job = self.db.get_job(jid)
                if job["status"] != "working":
                    return
                self.db.update_job(jid, cost_usd=round(job["cost_usd"] + res.cost, 4),
                                   stage=stage + 1, **res.updates)
                self._note(jid, f"{ROLES[stage]} finished: {STAGES[stage].lower()}",
                           "stage_done", ROLES[stage], HAND[stage])
            self.move(jid, "review")
            self._note(jid, "Ready for your review", "ready_for_review", "Social manager",
                       "Video's ready! Check your desk.")
        except Exception as e:  # keep the worker alive, surface the error
            self.db.add_log(jid, f"Error: {e}")
            if self.db.get_job(jid)["status"] == "working":
                self.move(jid, "rejected")
            self.bus.publish({"type": "error", "job_id": jid, "role": None, "text": str(e)})

    async def _publish(self, jid):
        job = self.db.get_job(jid)
        for p in job["platforms"]:
            try:
                url = await self.publisher.publish(job, p)
                self.db.add_result(jid, p, "posted", url=url)
                self._note(jid, f"Publisher posted to {p}", "posted", "Publisher", f"Posted to {p}!")
            except Exception as e:  # one platform failing must not block the others
                self.db.add_result(jid, p, "failed", error=str(e))
                self._note(jid, f"Posting to {p} failed: {e}", "post_failed", "Publisher",
                           f"Couldn't post to {p}.")
        self.move(jid, "published")
        self._note(jid, "All platforms done", "published", "Publisher", "All done!")
