"""Set every ?v=YYYYMMDD<letter> in build.py to today's date (New York) plus the next free letter."""
import re
import string
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

build = Path(__file__).resolve().parents[3] / "build.py"
text = build.read_text(encoding="utf-8")
today = datetime.now(ZoneInfo("America/New_York")).strftime("%Y%m%d")

current = set(re.findall(r"\?v=(\d{8})([a-z]?)", text))
used = [letter for day, letter in current if day == today]
if used:
    last = max(used) or "a"
    nxt = string.ascii_lowercase[min(string.ascii_lowercase.index(last) + 1, 25)]
else:
    nxt = "a"
new = today + nxt

text, n = re.subn(r"\?v=\d{8}[a-z]?", f"?v={new}", text)
build.write_text(text, encoding="utf-8")
print(f"cache version -> {new} ({n} links)")
