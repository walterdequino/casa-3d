"""Apply exact-string replacements listed in a JSON file: [[old, new], ...]. Each old must occur exactly once."""
import json, sys
path, edits = sys.argv[1], json.load(open(sys.argv[2], encoding="utf-8"))
s = open(path, encoding="utf-8").read()
for old, new in edits:
    assert s.count(old) == 1, f"{s.count(old)} matches for: {old[:80]!r}"
    s = s.replace(old, new)
open(path, "w", encoding="utf-8", newline="\n").write(s)
print("applied", len(edits), "edits to", path)
