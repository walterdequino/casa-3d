"""Assemble the self-contained viewer: template + plan JSON + three.js (inlined, no CDN).

Usage: python -I build.py <template.html> <data.json> <three.min.js> <OrbitControls.js> <out.html> [extra-script.js]
The optional extra script is appended for automated checks only (never for the deliverable).
"""
import base64, glob, hashlib, io, json, os, sys

tpl, data, three, orbit, out = sys.argv[1:6]
read = lambda p: open(p, encoding="utf-8").read()
tools_dir = os.path.dirname(os.path.abspath(tpl))
proj_dir = os.path.dirname(tools_dir)
pbr_path = os.path.join(tools_dir, "pbr_pack.json")
pbr_json = read(pbr_path) if os.path.exists(pbr_path) else "{}"

def pack_renders(folder):
    packed = {}
    try:
        from PIL import Image
    except Exception:
        Image = None
    for path in sorted(glob.glob(os.path.join(folder, "render-*.jpg"))):
        name = os.path.basename(path)
        if Image is not None:
            with Image.open(path) as im:
                im = im.convert("RGB")
                if im.width > 1280:
                    im = im.resize((1280, round(im.height * 1280 / im.width)), Image.LANCZOS)
                buf = io.BytesIO()
                im.save(buf, format="JPEG", quality=84, optimize=True)
                raw = buf.getvalue()
        else:
            raw = open(path, "rb").read()
        packed[name] = "data:image/jpeg;base64," + base64.b64encode(raw).decode("ascii")
    return json.dumps(packed)

renders_json = pack_renders(proj_dir)

# Pinned three@0.147.0 from the npm registry tarball (npm verifies its integrity on pack).
PINNED = {
    three: "f34446bf875b5fb0dcd93819ffe1d9e182d46634ee855f5d904c6c4ac7cdbc95",
    orbit: "b4c6e53f98538535b11fd6655627d47fb5877b3ad972568bff0a7026c4b6d5c4",
}
for path, want in PINNED.items():
    got = hashlib.sha256(open(path, "rb").read()).hexdigest()
    assert got == want, f"{path}: sha256 {got} != pinned {want}"

parts = {
    "__PLAN_JSON__": read(data).replace("<", "\\u003c"),     # cannot close the script element
    "__PBR_JSON__": pbr_json.replace("<", "\\u003c"),
    "__RENDERS_JSON__": renders_json.replace("<", "\\u003c"),
    "/*__THREE__*/": read(three),
    "/*__ORBIT__*/": read(orbit),
}
html = read(tpl)
for key, value in parts.items():
    assert html.count(key) == 1, f"placeholder {key} must appear exactly once"
    assert "</script" not in value.lower(), f"{key} payload would terminate its <script> element"
for key, value in parts.items():                  # replace after all checks; payloads never contain placeholders
    assert not any(k in value for k in parts), "payload contains a placeholder"
    html = html.replace(key, value)
if len(sys.argv) > 6:
    html = html.replace("</body>", "<script>" + read(sys.argv[6]) + "</script></body>")
open(out, "w", encoding="utf-8", newline="\n").write(html)
print("wrote", out, len(html.encode("utf-8")), "bytes")
