import json
import sqlite3
import time
from contextlib import contextmanager

SCHEMA = """
create table if not exists jobs(
  id integer primary key autoincrement, topic text not null, length_seconds integer not null,
  budget_cap_usd real not null, cost_usd real not null default 0, platforms text not null,
  status text not null, stage integer not null default 0, revision integer not null default 0,
  reference_url text, title text, scenes text, copy text, video_url text, notes text, created_at real not null);
create table if not exists logs(
  id integer primary key autoincrement, job_id integer not null, ts real not null, message text not null);
create table if not exists approvals(
  id integer primary key autoincrement, job_id integer not null, decision text not null,
  notes text, decided_at real not null);
create table if not exists publish_results(
  id integer primary key autoincrement, job_id integer not null, platform text not null,
  status text not null, url text, error text, ts real not null);
"""
JSON_FIELDS = {"platforms", "scenes", "copy"}


class DB:
    def __init__(self, path: str):
        self.path = path
        with self.conn() as c:
            c.executescript(SCHEMA)
            try:  # upgrade databases created before reference_url existed
                c.execute("alter table jobs add column reference_url text")
            except sqlite3.OperationalError:
                pass

    @contextmanager
    def conn(self):
        c = sqlite3.connect(self.path)
        c.row_factory = sqlite3.Row
        try:
            yield c
            c.commit()
        finally:
            c.close()

    @staticmethod
    def _job(row):
        if row is None:
            return None
        j = dict(row)
        j["platforms"] = json.loads(j["platforms"] or "[]")
        j["scenes"] = json.loads(j["scenes"] or "[]")
        j["copy"] = json.loads(j["copy"] or "{}")
        return j

    def create_job(self, topic, length_seconds, budget_cap_usd, platforms, reference_url=None) -> int:
        with self.conn() as c:
            cur = c.execute(
                "insert into jobs(topic,length_seconds,budget_cap_usd,platforms,reference_url,status,created_at)"
                " values(?,?,?,?,?,?,?)",
                (topic, length_seconds, budget_cap_usd, json.dumps(platforms), reference_url,
                 "working", time.time()))
            return cur.lastrowid

    def get_job(self, jid):
        with self.conn() as c:
            return self._job(c.execute("select * from jobs where id=?", (jid,)).fetchone())

    def list_jobs(self):
        with self.conn() as c:
            return [self._job(r) for r in c.execute("select * from jobs order by id desc")]

    def update_job(self, jid, **fields):
        # Column names come from our own code only, never from request data.
        if not fields:
            return
        cols = ", ".join(f"{k}=?" for k in fields)
        vals = [json.dumps(v) if k in JSON_FIELDS else v for k, v in fields.items()]
        with self.conn() as c:
            c.execute(f"update jobs set {cols} where id=?", [*vals, jid])

    def add_log(self, jid, message):
        with self.conn() as c:
            c.execute("insert into logs(job_id,ts,message) values(?,?,?)", (jid, time.time(), message))

    def logs(self, jid):
        with self.conn() as c:
            return [dict(r) for r in c.execute("select ts,message from logs where job_id=? order by id desc", (jid,))]

    def add_approval(self, jid, decision, notes=None):
        with self.conn() as c:
            c.execute("insert into approvals(job_id,decision,notes,decided_at) values(?,?,?,?)",
                      (jid, decision, notes, time.time()))

    def approvals(self, jid):
        with self.conn() as c:
            return [dict(r) for r in c.execute("select decision,notes,decided_at from approvals where job_id=?", (jid,))]

    def add_result(self, jid, platform, status, url=None, error=None):
        with self.conn() as c:
            c.execute("insert into publish_results(job_id,platform,status,url,error,ts) values(?,?,?,?,?,?)",
                      (jid, platform, status, url, error, time.time()))

    def results(self, jid):
        with self.conn() as c:
            return [dict(r) for r in c.execute(
                "select platform,status,url,error from publish_results where job_id=?", (jid,))]
