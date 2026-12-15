"""ERP-only stock service. Call with an actor resolved by trusted authentication."""
from contextlib import closing
import json
import sqlite3
from datetime import date

SCHEMA = """
CREATE TABLE IF NOT EXISTS members (
  actor TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('warehouse','quality','production','admin'))
);
CREATE TABLE IF NOT EXISTS lots (
  lot TEXT PRIMARY KEY,
  product TEXT NOT NULL,
  grams INTEGER NOT NULL CHECK (grams >= 0),
  expiry TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('quarantine','released','blocked'))
);
CREATE TABLE IF NOT EXISTS events (
  request TEXT PRIMARY KEY, actor TEXT NOT NULL,
  body TEXT NOT NULL, result TEXT NOT NULL,
  at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
"""
ROLES = {
    'receive': {'warehouse'}, 'issue': {'production'},
    'release': {'quality'}, 'block': {'quality'},
}


def connect(path):
    db = sqlite3.connect(path, timeout=10)
    db.row_factory = sqlite3.Row
    return db


def initialize(path):
    with closing(connect(path)) as db:
        db.execute('PRAGMA journal_mode=WAL')
        db.executescript(SCHEMA)


def post(path, actor, request, kind, lot, **fields):
    """One commit covers stock and audit. Reusing a request returns its original result."""
    if not all(isinstance(s, str) and 0 < len(s.strip()) <= 160
               for s in (actor, request, lot)):
        raise ValueError('Invalid actor, request or lot')
    expected = {
        'receive': {'product', 'grams', 'expiry'}, 'issue': {'grams'},
        'release': {'reason'}, 'block': {'reason'},
    }
    if kind not in expected or set(fields) != expected[kind]:
        raise ValueError('Invalid stock command')
    if 'grams' in fields and (type(fields['grams']) is not int
                              or not 0 < fields['grams'] <= 10**12):
        raise ValueError('Enter positive whole grams')
    body = json.dumps([kind, lot, fields], sort_keys=True)
    with closing(connect(path)) as db, db:
        db.execute('BEGIN IMMEDIATE')
        member = db.execute('SELECT role FROM members WHERE actor=?', (actor,)).fetchone()
        if not member or member['role'] not in ROLES[kind] | {'admin'}:
            raise PermissionError('Operation outside assigned role')
        old = db.execute('SELECT actor,body,result FROM events WHERE request=?',
                         (request,)).fetchone()
        if old:
            if old['actor'] != actor or old['body'] != body:
                raise ValueError('Request ID already used')
            return json.loads(old['result'])
        today = date.today().isoformat()
        if kind == 'receive':
            expiry = date.fromisoformat(fields['expiry']).isoformat()
            product = fields['product']
            if expiry < today or not isinstance(product, str) or not product.strip():
                raise ValueError('Invalid product or expiry')
            db.execute("INSERT INTO lots VALUES (?,?,?,?,'quarantine')",
                       (lot, product, fields['grams'], expiry))
        elif kind == 'issue':
            q = fields['grams']
            changed = db.execute(
                """UPDATE lots SET grams=grams-?
                WHERE lot=? AND status='released' AND expiry>=? AND grams>=?""",
                (q, lot, today, q))
            if not changed.rowcount:
                raise ValueError('Insufficient eligible stock')
        else:
            reason = fields['reason']
            if not isinstance(reason, str) or not reason.strip():
                raise ValueError('Quality reason required')
            if kind == 'release':
                changed = db.execute(
                    """UPDATE lots SET status='released'
                    WHERE lot=? AND status='quarantine' AND expiry>=? AND grams>0""",
                    (lot, today))
            else:
                changed = db.execute(
                    "UPDATE lots SET status='blocked' WHERE lot=? AND status<>'blocked'",
                    (lot,))
            if not changed.rowcount:
                raise ValueError('Invalid quality transition')
        result = dict(db.execute('SELECT * FROM lots WHERE lot=?', (lot,)).fetchone())
        db.execute('INSERT INTO events(request,actor,body,result) VALUES (?,?,?,?)',
                   (request, actor, body, json.dumps(result)))
        return result
