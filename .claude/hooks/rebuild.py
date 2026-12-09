"""PostToolUse hook: after build.py or src/ changes, rebuild the pages and check the
addresses that must never move. Exit code 2 sends the problem back to Claude."""
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(os.environ.get("CLAUDE_PROJECT_DIR", Path(__file__).resolve().parents[2])).resolve()

try:
    data = json.load(sys.stdin)
except Exception:
    sys.exit(0)

path = (data.get("tool_input") or {}).get("file_path") or ""
p = Path(path)
if not p.is_absolute():
    p = ROOT / p
p = p.resolve()
is_source = p == ROOT / "build.py" or (ROOT / "src") in p.parents
if not is_source:
    sys.exit(0)

r = subprocess.run([sys.executable, "build.py"], cwd=ROOT, capture_output=True, text=True)
if r.returncode != 0:
    print("build.py failed after your edit — fix it before going on:\n" + (r.stderr or r.stdout)[-3000:], file=sys.stderr)
    sys.exit(2)

problems = []
PROTECTED = {
    "docs/privacy-policy-2/index.html": "the 10DLC texting registration points to this address",
    "docs/terms-conditions/index.html": "the 10DLC texting registration points to this address",
    "docs/wigcare/index.html": "the Instagram 'Comment WIG' replies link here",
    "docs/top4/index.html": "the Instagram 'Comment WIG' replies link here",
    "docs/top3/index.html": "older Instagram 'Comment WIG' replies link here",
}
for page, why in PROTECTED.items():
    if not (ROOT / page).exists():
        problems.append(f"{page} is missing ({why})")
cname = ROOT / "docs/CNAME"
if not cname.exists() or cname.read_text().strip() != "chanikrwigs.com":
    problems.append("docs/CNAME must contain exactly chanikrwigs.com")
redirects = (ROOT / "docs/_redirects").read_text() if (ROOT / "docs/_redirects").exists() else ""
for line in ("/privacy-policy-2", "/terms-conditions"):
    if line not in redirects:
        problems.append(f"docs/_redirects lost its {line} line")

if problems:
    print("Rebuilt, but protected addresses are broken:\n- " + "\n- ".join(problems), file=sys.stderr)
    sys.exit(2)
print("Rebuilt pages from build.py.")
sys.exit(0)
