#!/usr/bin/env python3
"""Read-only scanner of reachable Git blobs. Never prints credential values.
Run with --details ONLY on a trusted local terminal. This is a heuristic, not certification."""
import base64
import json
import re
import subprocess
import sys
from collections import Counter

PATTERNS = {
    "private_key": rb"-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED |DSA )?PRIVATE KEY-----",
    "supabase_secret": rb"\bsb_secret_[A-Za-z0-9_-]{15,}",
    "github_token": rb"\b(?:gh[pousr]_[A-Za-z0-9]{25,}|github_pat_[A-Za-z0-9_]{30,})\b",
    "aws_key_id": rb"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b",
    "api_token": rb"\b(?:sk-(?:proj-|live-)?[A-Za-z0-9_-]{24,}|xox[baprs]-[A-Za-z0-9-]{15,})\b",
    "database_url_with_password": rb"(?i)\b(?:postgres(?:ql)?|mysql)://[^/\s:@'\"<>]+:[^/\s@'\"<>]{6,}@[^/\s'\"<>]+",
}
JWT = re.compile(rb"\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b")
REVIEW = re.compile(r"(?i)(?:^|/)(?:\.env(?:\.(?!example$|sample$)[^/]*)?|.*\.(?:pem|key|pfx|p12|sqlite3?|dump|bkenc|bkbak))$|(?:^|/)(?:backups?|yedek(?:ler)?)(?:/|$)")
MAX_BLOB = 32 * 1024 * 1024
details = "--details" in sys.argv
objects = {}
for line in subprocess.check_output(["git", "rev-list", "--objects", "--all"], text=True).splitlines():
    oid, _, path = line.partition(" ")
    objects[oid] = path
batch = subprocess.Popen(["git", "cat-file", "--batch"], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
findings = Counter()
review = skipped = checked = 0
for oid, path in objects.items():
    batch.stdin.write((oid + "\n").encode())
    batch.stdin.flush()
    header = batch.stdout.readline().split()
    if len(header) != 3:
        skipped += 1
        continue
    kind, size = header[1], int(header[2])
    if kind != b"blob" or size > MAX_BLOB:
        remaining = size
        while remaining:
            data = batch.stdout.read(min(remaining, 1024 * 1024))
            if not data:
                raise RuntimeError("Git object stream ended unexpectedly")
            remaining -= len(data)
        batch.stdout.read(1)
        if kind == b"blob":
            skipped += 1
        continue
    data = batch.stdout.read(size)
    batch.stdout.read(1)
    if len(data) != size:
        raise RuntimeError("Incomplete Git blob")
    checked += 1
    kinds = [name for name, pattern in PATTERNS.items() if re.search(pattern, data)]
    for token in JWT.finditer(data):
        try:
            payload = token.group().split(b".")[1]
            obj = json.loads(base64.urlsafe_b64decode(payload + b"=" * (-len(payload) % 4)))
            if obj.get("role") == "service_role":
                kinds.append("supabase_service_role_jwt")
            elif obj.get("role") == "authenticated":
                kinds.append("authenticated_jwt_review")
        except (ValueError, TypeError):
            pass
    if REVIEW.search(path):
        review += 1
        if details:
            print("Review historical path:", repr(path))
    for name in set(kinds):
        findings[name] += 1
        if details:
            print("Potential exposure:", name, "object", oid[:12], "path", repr(path))
batch.stdin.close()
batch.wait()
if batch.returncode:
    raise RuntimeError("Git object inspection failed")
print("Reachable blobs checked:", checked)
print("Blobs skipped (size/missing):", skipped)
print("Potentially sensitive path objects for review:", review)
print("Credential-pattern findings:", dict(findings))
print("No credential values printed. A clean result does not rule out proprietary data or custom credentials.")
sys.exit(1 if findings or skipped else 0)
