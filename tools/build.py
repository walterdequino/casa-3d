"""Assemble the self-contained viewer from tools/src/ + plan JSON + three.js (inlined, no CDN).

Usage: python -I build.py <data.json> <three.bundle.js> <out.html> [extra-script.js]
tools/src/shell.html is the page; its /*__STYLES__*/ line takes tools/src/styles.css and its /*__APP__*/ line takes
tools/src/js/*.js concatenated in name order (one shared IIFE scope: order matters, keep the NN- prefixes).
The optional extra script is appended for automated checks only (never for the deliverable).
The gallery JPGs (render-*.jpg) are not inlined: they are served next to the output file.
"""
import glob, hashlib, os, sys

data, three, out = sys.argv[1:4]
read = lambda p: open(p, encoding="utf-8").read()
src = os.path.join(os.path.dirname(os.path.abspath(__file__)), "src")
js = sorted(glob.glob(os.path.join(src, "js", "*.js")))
assert js, f"no scripts in {src}/js"
# Pinned IIFE bundle of three@0.187.0 + addons (tools/lib/three.entry.js, built with esbuild; see its banner).
PINNED = {
    three: "dd65e8c4511773066735a68911027cc3ae967a7542fde0ae97de494706161e84",
}
for path, want in PINNED.items():                 # hash LF bytes: a Windows checkout (core.autocrlf) has CRLF on disk
    got = hashlib.sha256(open(path, "rb").read().replace(b"\r\n", b"\n")).hexdigest()
    assert got == want, f"{path}: sha256 {got} != pinned {want}"

parts = {
    "/*__STYLES__*/\n": read(os.path.join(src, "styles.css")),   # marker lines are replaced newline included
    "/*__APP__*/\n": "".join(map(read, js)),
    "__PLAN_JSON__": read(data).replace("<", "\\u003c"),     # cannot close the script element
    "/*__THREE__*/": read(three),
}
html = read(os.path.join(src, "shell.html"))
for key, value in parts.items():
    assert html.count(key) == 1, f"placeholder {key!r} must appear exactly once"
    assert "</script" not in value.lower() and "</style" not in value.lower(), f"{key!r} payload would terminate its element"
for key, value in parts.items():                  # replace after all checks; payloads never contain placeholders
    assert not any(k in value for k in parts), "payload contains a placeholder"
    html = html.replace(key, value)
if len(sys.argv) > 4:
    html = html.replace("</body>", "<script>" + read(sys.argv[4]) + "</script></body>")
open(out, "w", encoding="utf-8", newline="\n").write(html)
print("wrote", out, len(html.encode("utf-8")), "bytes")
