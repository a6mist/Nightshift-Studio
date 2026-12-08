import asyncio
import ipaddress
import json
import os
from contextlib import asynccontextmanager
from urllib.parse import urlparse

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, field_validator

from .db import DB
from .pipeline import PLATFORMS, ROLES, STAGES, Bus, Engine
from .producers import get_producer
from .publishers import get_publisher


class Brief(BaseModel):
    topic: str = Field(min_length=3, max_length=120)
    length_seconds: int = Field(60, ge=10, le=180)
    budget_cap_usd: float = Field(5.0, ge=0.5, le=50)
    platforms: list[str] = Field(min_length=1)
    reference_url: str | None = Field(None, max_length=500)  # link that defines the niche and style

    @field_validator("platforms")
    @classmethod
    def known(cls, v):
        bad = [p for p in v if p not in PLATFORMS]
        if bad:
            raise ValueError(f"Unknown platform: {', '.join(bad)}")
        return list(dict.fromkeys(v))


    @field_validator("reference_url")
    @classmethod
    def safe_link(cls, v):
        if not v or not v.strip():
            return None
        u = urlparse(v.strip())
        if u.scheme not in ("http", "https") or not u.hostname:
            raise ValueError("Use a full link that starts with http:// or https://.")
        host = u.hostname.lower()
        try:
            ip = ipaddress.ip_address(host)
        except ValueError:
            ip = None
        private = ip is not None and (ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved)
        if private or host == "localhost" or host.endswith((".local", ".internal")):
            raise ValueError("Links to private or local addresses are not allowed.")
        return v.strip()


class Changes(BaseModel):
    notes: str = Field(min_length=3, max_length=500)


def create_app(db_path=None, step_seconds=None, api_key=None, producer=None, publisher=None):
    db = DB(db_path or os.getenv("NS_DB", "nightshift.db"))
    step = float(os.getenv("STEP_SECONDS", "1.5")) if step_seconds is None else step_seconds
    key = api_key if api_key is not None else os.getenv("APP_API_KEY", "")
    bus = Bus()
    engine = Engine(db, bus, producer or get_producer(os.getenv("PRODUCER", "simulated"), step),
                    publisher or get_publisher(os.getenv("PUBLISHER", "simulated")))

    @asynccontextmanager
    async def lifespan(app):
        engine.resume()
        yield

    app = FastAPI(title="Nightshift Studio", lifespan=lifespan)
    origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",")]
    app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["*"], allow_headers=["*"])

    def auth(request: Request):
        given = request.headers.get("x-api-key") or request.query_params.get("key")
        if key and given != key:
            raise HTTPException(401, "Missing or wrong API key.")

    guard = [Depends(auth)]

    def detail(jid):
        j = db.get_job(jid)
        if j is None:
            raise HTTPException(404, "No such job.")
        j["logs"], j["approvals"], j["publish_results"] = db.logs(jid), db.approvals(jid), db.results(jid)
        j["stage_name"] = STAGES[j["stage"]] if j["stage"] < len(STAGES) else None
        j["role"] = ROLES[j["stage"]] if j["stage"] < len(ROLES) else None
        return j

    def run(fn, jid, *args):
        if db.get_job(jid) is None:
            raise HTTPException(404, "No such job.")
        try:
            fn(jid, *args)
        except ValueError as e:
            raise HTTPException(409, str(e))
        return detail(jid)

    @app.get("/health")
    async def health():
        return {"ok": True}

    @app.post("/briefs", dependencies=guard, status_code=201)
    async def brief(b: Brief):
        return detail(engine.new_job(b.topic, b.length_seconds, b.budget_cap_usd, b.platforms, b.reference_url))

    @app.get("/jobs", dependencies=guard)
    async def jobs():
        return db.list_jobs()

    @app.get("/jobs/{jid}", dependencies=guard)
    async def job(jid: int):
        return detail(jid)

    @app.post("/jobs/{jid}/approve", dependencies=guard)
    async def approve(jid: int):
        return run(engine.approve, jid)

    @app.post("/jobs/{jid}/request-changes", dependencies=guard)
    async def changes(jid: int, c: Changes):
        return run(engine.request_changes, jid, c.notes)

    @app.post("/jobs/{jid}/reject", dependencies=guard)
    async def reject(jid: int):
        return run(engine.reject, jid)

    @app.get("/events", dependencies=guard)
    async def events(request: Request):
        q = bus.subscribe()

        async def gen():
            try:
                yield ": connected\n\n"
                while not await request.is_disconnected():
                    try:
                        ev = await asyncio.wait_for(q.get(), 15)
                    except asyncio.TimeoutError:
                        yield ": ping\n\n"
                        continue
                    yield f"data: {json.dumps(ev)}\n\n"
            finally:
                bus.unsubscribe(q)

        return StreamingResponse(gen(), media_type="text/event-stream")

    return app


app = create_app() if os.getenv("NS_AUTOCREATE", "1") == "1" else None
