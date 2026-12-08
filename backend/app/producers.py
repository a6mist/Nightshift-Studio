import asyncio
from urllib.parse import urlparse

from .pipeline import StageResult, stage_estimate


class SimulatedProducer:
    """Fake video production so the whole system runs with no keys and no GPU."""

    def __init__(self, step_seconds: float = 1.5):
        self.step = step_seconds

    async def run_stage(self, job: dict, stage: int) -> StageResult:
        await asyncio.sleep(self.step)
        t, up = job["topic"], {}
        if stage == 1:
            up["title"] = t[:1].upper() + t[1:] + ": the short version"
        if stage == 2:
            up["scenes"] = [f"Hook: a surprising question about {t}", f"Context: why {t} matters now",
                            "Three key points, one visual each", "Wrap-up and call to action"]
            if job.get("reference_url"):
                up["scenes"].append(f"Pacing and style inspired by {urlparse(job['reference_url']).hostname}")
            if job.get("notes"):
                up["scenes"].append(f"Revision note applied: {job['notes']}")
        if stage == 4:
            up["video_url"] = f"simulated://job-{job['id']}/final.mp4"
        if stage == 5:
            slug = "".join(ch for ch in t.lower() if ch.isalnum())[:20] or "video"
            tags = f"#{slug} #explained #madewithAI"
            up["copy"] = {p: f"{t} in {job['length_seconds']} seconds. Made with AI. {tags}"
                          for p in job["platforms"]}
        return StageResult(stage_estimate(job, stage), up)


class OpenMontageProducer:
    """TODO (Copilot step 4). If job['reference_url'] is set, analyze it for niche, pacing, hook and
    structure, then make something new. Never download or re-upload someone else's video. Plan: one isolated folder per job, start OpenMontage headlessly
    the way its AGENT_GUIDE.md describes, map its stages to ours, stop at its approval gates,
    and upload the final video to storage. Read its docs first and do not guess."""

    async def run_stage(self, job, stage):
        raise NotImplementedError("OpenMontageProducer is not built yet.")


def get_producer(name: str, step_seconds: float):
    if name == "simulated":
        return SimulatedProducer(step_seconds)
    if name == "openmontage":
        return OpenMontageProducer()
    raise ValueError(f"Unknown PRODUCER: {name}")
