#!/bin/sh
# Static audit of apps/marigram/.
# Exit 0: the site passes. Exit 1: a real problem. Exit 2: only *_TODO tokens remain.
# Run from anywhere: scripts/audit-marigram.sh
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
exec python3 - "$ROOT/apps/marigram" <<'PY'
import os, re, sys

site = sys.argv[1]
required = ["index.html", "site.css", "curve-math.js", "curve.js", "curve-math.test.mjs",
            "privacy.html", "terms.html", "support.html",
            "img/og.png", "img/icon.svg", "img/icon-180.png", "img/app-store-badge.svg"]
allowed_hosts = {"apps.apple.com", "developer.apple.com", "weatherkit.apple.com", "www.apple.com", "www.noaa.gov", "docs.github.com", "pressware.co"}
problems, todos = [], []

for name in required:
    if not os.path.exists(os.path.join(site, name)):
        problems.append(f"missing file: {name}")

for name in sorted(os.listdir(site)):
    if not name.endswith((".html", ".css", ".js")):
        continue
    text = open(os.path.join(site, name), encoding="utf-8").read()
    for token in sorted(set(re.findall(r"[A-Z_]+_TODO", text))):
        todos.append(f"{name}: {token}")
    if not name.endswith(".html"):
        continue
    for host in re.findall(r'(?:src|href)="https?://([^/"]+)', text):
        if host not in allowed_hosts:
            problems.append(f"{name}: external host {host}")
    for tag in re.findall(r"<img\b[^>]*>", text):
        for attr in ("width", "height", "alt"):
            if not re.search(rf"\b{attr}=", tag):
                problems.append(f"{name}: <img> without {attr}: {tag[:70]}")
    for link in re.findall(r'(?:src|href|srcset)="([^"]+)"', text):
        for part in link.split(","):
            target = part.strip().split(" ")[0]
            if not target or "_TODO" in target or re.match(r"(https?:|mailto:|#|data:)", target) or target.startswith("/"):
                continue
            path = os.path.join(site, target.split("#")[0])
            if target.split("#")[0] and not os.path.exists(path):
                problems.append(f"{name}: broken link {target}")

for line in problems:
    print("PROBLEM", line)
for line in todos:
    print("OPEN", line)
if problems:
    sys.exit(1)
if todos:
    print("Only open items remain. Replace them before publishing.")
    sys.exit(2)
print("Audit passed.")
PY
