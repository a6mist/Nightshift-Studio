import time

import pytest
from fastapi.testclient import TestClient

from app.main import create_app

BRIEF = {"topic": "How neural networks learn", "length_seconds": 60,
         "budget_cap_usd": 5, "platforms": ["YouTube", "TikTok"]}


def wait_for(client, jid, status, timeout=5):
    end = time.time() + timeout
    while time.time() < end:
        j = client.get(f"/jobs/{jid}").json()
        if j["status"] == status:
            return j
        time.sleep(0.02)
    raise AssertionError(f"job {jid} never reached {status}; last={j['status']}")


@pytest.fixture
def client(tmp_path):
    with TestClient(create_app(db_path=str(tmp_path / "t.db"), step_seconds=0, api_key="")) as c:
        yield c


@pytest.fixture
def slow(tmp_path):
    with TestClient(create_app(db_path=str(tmp_path / "s.db"), step_seconds=0.5, api_key="")) as c:
        yield c


def test_full_flow_posts_only_after_approval(client):
    jid = client.post("/briefs", json=BRIEF).json()["id"]
    job = wait_for(client, jid, "review")
    assert job["title"] and job["scenes"] and set(job["copy"]) == {"YouTube", "TikTok"}
    assert job["publish_results"] == []  # nothing posted before approval
    client.post(f"/jobs/{jid}/approve")
    job = wait_for(client, jid, "published")
    assert {r["platform"] for r in job["publish_results"]} == {"YouTube", "TikTok"}
    assert job["approvals"][0]["decision"] == "approved"


def test_cannot_approve_before_review(slow):
    jid = slow.post("/briefs", json=BRIEF).json()["id"]
    assert slow.post(f"/jobs/{jid}/approve").status_code == 409


def test_request_changes_reruns_from_script(client):
    jid = client.post("/briefs", json=BRIEF).json()["id"]
    wait_for(client, jid, "review")
    r = client.post(f"/jobs/{jid}/request-changes", json={"notes": "Make the hook shorter"})
    assert r.status_code == 200
    job = wait_for(client, jid, "review")
    assert job["revision"] == 1 and any("hook shorter" in s for s in job["scenes"])


def test_budget_cap_stops_job(client):
    jid = client.post("/briefs", json={**BRIEF, "length_seconds": 180, "budget_cap_usd": 0.5}).json()["id"]
    job = wait_for(client, jid, "rejected")
    assert any("budget cap" in l["message"] for l in job["logs"])


def test_reject_and_final_states_are_final(client):
    jid = client.post("/briefs", json=BRIEF).json()["id"]
    wait_for(client, jid, "review")
    assert client.post(f"/jobs/{jid}/reject").status_code == 200
    assert client.post(f"/jobs/{jid}/approve").status_code == 409


def test_validation(client):
    assert client.post("/briefs", json={**BRIEF, "platforms": ["Myspace"]}).status_code == 422
    assert client.post("/briefs", json={**BRIEF, "length_seconds": 5}).status_code == 422
    assert client.post("/briefs", json={**BRIEF, "topic": "x"}).status_code == 422
    assert client.get("/jobs/999").status_code == 404


def test_api_key(tmp_path):
    with TestClient(create_app(db_path=str(tmp_path / "k.db"), step_seconds=0, api_key="secret")) as c:
        assert c.get("/jobs").status_code == 401
        assert c.get("/jobs", headers={"x-api-key": "secret"}).status_code == 200
        assert c.get("/health").status_code == 200


def test_reference_link_is_kept_and_validated(client):
    ok = client.post("/briefs", json={**BRIEF, "reference_url": "https://www.youtube.com/watch?v=abc"})
    assert ok.status_code == 201 and ok.json()["reference_url"].startswith("https://www.youtube.com")
    job = wait_for(client, ok.json()["id"], "review")
    assert any("youtube.com" in s for s in job["scenes"])
    for bad in ["ftp://example.com/x", "http://localhost:8000/x", "http://192.168.1.5/x", "not a link"]:
        assert client.post("/briefs", json={**BRIEF, "reference_url": bad}).status_code == 422
    assert client.post("/briefs", json=BRIEF).json()["reference_url"] is None
