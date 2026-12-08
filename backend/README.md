# Nightshift Studio backend

FastAPI backend for the AI video studio. It runs fully offline with a **simulated** video
producer and publisher, so you can connect the office frontend before adding real services.

## Run it
```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # then edit APP_API_KEY and CORS_ORIGINS
export $(grep -v '^#' .env | sed 's/ *#.*//' | xargs)
uvicorn app.main:app --reload --port 8000
NS_AUTOCREATE=0 python -m pytest    # run the tests
```
Docs: http://localhost:8000/docs  (click Authorize is not needed, send the `X-API-Key` header).

## API
| Method | Path | What it does |
|---|---|---|
| POST | /briefs | Start a video: `{topic, length_seconds, budget_cap_usd, platforms, reference_url?}`. `reference_url` is the link that defines the niche and style |
| GET | /jobs, /jobs/{id} | List jobs, or one job with logs, approvals and publish results |
| POST | /jobs/{id}/approve | Approve (only from `review`). Starts posting. |
| POST | /jobs/{id}/request-changes | `{notes}`: send back to the Scriptwriter |
| POST | /jobs/{id}/reject | Reject |
| GET | /events | Live Server-Sent Events stream |

Job statuses: `working`, `review`, `posting`, `published`, `rejected`.
Stages: Research, Script, Scene plan, Assets, Render, Titles and captions.

**Safety rules built in:** nothing posts without a recorded approval; a job stops when the next
stage would exceed its budget cap; invalid status changes return 409; jobs resume after a restart.

## Connect the office frontend
The published page can't call your server, so host `nightshift-studio.html` yourself and replace
the simulated `tick`, `act` and state with API calls. The office only needs this:
```js
const API="http://localhost:8000", KEY="change-me";
const es=new EventSource(`${API}/events?key=${KEY}`);
es.onmessage=e=>{const ev=JSON.parse(e.data); if(ev.role&&ev.text) OF.say(ev.role,ev.text,3500); refreshJobs();};
const call=(p,o={})=>fetch(API+p,{...o,headers:{"x-api-key":KEY,"content-type":"application/json"}}).then(r=>r.json());
```
Event shape: `{type, job_id, role, text, status, stage}`. Types: brief_received, stage_done,
ready_for_review, approved, changes_requested, rejected, budget_stop, posted, post_failed,
published, error.

## What is still a stub
- `app/producers.py` `OpenMontageProducer`: real video generation (Copilot step 4).
- `app/publishers.py` `YouTubePublisher`: real upload; Facebook and TikTok need app review.
- Idle chatter from Claude (Copilot step 6), Docker/Postgres/Redis (Copilot steps 1 and 7).
- Licensing: OpenMontage is AGPL-3.0 and Remotion may need a company license. Check before launch.
