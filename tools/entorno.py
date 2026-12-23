"""Add the surroundings (aerial photo, neighbouring houses and trees) to the model JSON, as site.around.

The photo is registered onto the sheet through the lot corners the owner marked on it in red
("corners": lot vertex index -> photo pixel). Houses and trees are traced on the photo by eye, in pixels:
  houses [centre x, centre y, width, depth, angle in degrees (of the width side, clockwise on screen), height in metres, 1 if its roof is dark metal sheet (optional)]
  trees  [x, y, crown radius]
  roads  [width kerb to kerb in metres, [[x, y], ...] along the axis]; the viewer lays pavers and kerbs over them (optional)
Run it again after every model.py run (model.py rewrites the JSON without site.around).

Usage: python -I entorno.py <exp_data.json> <entorno.json> [check.html]
The optional check page draws the lot, the house and the surveyed trees over the photo (2x, with a pixel grid).
"""
import base64, cmath, io, json, math, os, sys

model_path, cfg_path = sys.argv[1], sys.argv[2]
model = json.load(open(model_path, encoding="utf-8"))
cfg = json.load(open(cfg_path, encoding="utf-8"))
site = model["site"]
from PIL import Image
im = Image.open(os.path.join(os.path.dirname(cfg_path), cfg["image"]))   # beside the config (also a bare file name)
assert im.format in ("PNG", "JPEG"), "photo must be PNG or JPEG"
width, height = im.size
buf = io.BytesIO()                                              # embedded as WebP: about half the JPEG's bytes
im.convert("RGB").save(buf, "WEBP", quality=80, method=6)
raw, mime = buf.getvalue(), "image/webp"

# least-squares similarity px = a * sheet + b (both x right / y down, so no mirror)
pairs = [(complex(*site["lot"][int(i)]), complex(*p)) for i, p in cfg["corners"].items()]
mz = sum(z for z, w in pairs) / len(pairs); mw = sum(w for z, w in pairs) / len(pairs)
a = sum((w - mw) * (z - mz).conjugate() for z, w in pairs) / sum(abs(z - mz) ** 2 for z, w in pairs)
if cfg.get("north_up"):                                         # hand-drawn marks give a poor rotation: take it from the
    rot = complex(0, -1) / complex(*site["north"]); rot /= abs(rot)   # model's north instead (the photo is north-up)
    a = rot * sum(((w - mw) * (rot * (z - mz)).conjugate()).real for z, w in pairs) / sum(abs(z - mz) ** 2 for z, w in pairs)
a *= cfg.get("scale", 1)                                        # "scale" / "shift" (px): fine-tuning by eye on the check page,
b = mw - a * mz + complex(*cfg.get("shift", [0, 0]))            # until the surveyed kerb points sit on the photo's kerbs
worst = max(abs(a * z + b - w) for z, w in pairs) / abs(a)
up = a * complex(*site["north"]) / abs(a)                       # north of the model, on the photo
off_north = abs(math.degrees(cmath.phase(up / complex(0, -1))))
print(f"photo {width} x {height} px | {abs(a):.2f} px/m | corners fit within {worst:.2f} m | model north is {off_north:.1f} deg off photo-up")
assert len(pairs) >= 3 and worst < 8 and off_north < 6, "photo does not register onto the lot"
to_m = lambda x, y: ((complex(x, y) - b) / a)
turn = cmath.phase(a)

site["around"] = {
    "src": f"data:{mime};base64," + base64.b64encode(raw).decode(), "size": [width, height],
    "a": [round(a.real, 5), round(a.imag, 5)], "b": [round(b.real, 2), round(b.imag, 2)],
    "marks": [] if cfg.get("no_marks") else list(cfg["corners"].values()),   # red marks patched out by viewer if present
    "houses": [[round(to_m(x, y).real, 2), round(to_m(x, y).imag, 2), round(w / abs(a), 2), round(d / abs(a), 2),
                round(math.radians(deg) - turn, 4), h, *sheet] for x, y, w, d, deg, h, *sheet in cfg["houses"]],
    "trees": [[round(to_m(x, y).real, 2), round(to_m(x, y).imag, 2), round(r / abs(a), 2)] for x, y, r in cfg["trees"]],
    "roads": [[w, [[round(to_m(x, y).real, 2), round(to_m(x, y).imag, 2)] for x, y in axis]] for w, axis in cfg.get("roads", [])],
}
json.dump(model, open(model_path, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=True)
print(f"wrote site.around into {model_path}: {len(cfg['houses'])} houses, {len(cfg['trees'])} trees, {len(cfg.get('roads', []))} roads")

if len(sys.argv) > 3:                                           # check page: everything drawn back onto the photo
    px = lambda x, y: [round(v, 1) for v in ((a * complex(x, y) + b).real, (a * complex(x, y) + b).imag)]
    data = {"lot": [px(*p) for p in site["lot"]], "trees": [px(t[0], t[1]) + [t[2]] for t in site["trees"]],
            "roof": [[px(x, y), px(x + w, y), px(x + w, y + d), px(x, y + d)] for x, y, w, d, *_ in model["roof"]],
            "survey": {k: [px(*p) for p in v] for k, v in site.get("survey", {}).items()},
            "houses": cfg["houses"], "ntrees": cfg["trees"], "src": site["around"]["src"], "size": [width, height]}
    open(sys.argv[3], "w", encoding="utf-8").write("""<!doctype html><meta charset=utf-8><body style="margin:0"><canvas id=c></canvas><script>
const D = """ + json.dumps(data) + """, img = new Image();
const [OX, OY, K] = (location.hash.slice(1) || '0,0,2').split(',').map(Number);      // #x,y,zoom: top-left photo pixel and zoom
img.onload = () => {
  const c = document.getElementById('c'), g = c.getContext('2d'); c.width = D.size[0] * 2; c.height = D.size[1] * 2;
  g.scale(K, K); g.translate(-OX, -OY); g.drawImage(img, 0, 0);
  g.font = 14 / K + 'px sans-serif'; g.lineWidth = 0.3;
  for (let v = 0; v < 700; v += K > 3 ? 10 : 50) { g.strokeStyle = 'rgba(255,255,0,.45)'; g.beginPath(); g.moveTo(v, 0); g.lineTo(v, 700); g.moveTo(0, v); g.lineTo(700, v); g.stroke();
    g.fillStyle = 'yellow'; g.fillText(v, v + 1, OY + 14 / K); g.fillText(v, OX + 1, v - 1); }
  const poly = (pts, colour, w) => { g.strokeStyle = colour; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke(); };
  poly(D.lot, 'cyan', 1); D.roof.forEach(r => poly(r, 'white', 0.6));
  for (const [x, y, kind] of D.trees) { g.strokeStyle = ['lime', 'orange', 'magenta'][kind]; g.lineWidth = 0.6; g.beginPath(); g.arc(x, y, kind ? 2 : 4, 0, 7); g.stroke(); }
  const MARK = { cv: 'yellow', 'eje calle': 'white', Mfe: 'red', pilar: 'blue', 't em': 'cyan' };       // surveyed kerbs, street axis, pegs
  for (const k in D.survey) for (const [x, y] of D.survey[k]) { g.fillStyle = MARK[k] || 'grey'; g.fillRect(x - 1.2, y - 1.2, 2.4, 2.4); }
  for (const [x, y, w, d, deg] of D.houses) { g.save(); g.translate(x, y); g.rotate(deg * Math.PI / 180); g.strokeStyle = 'red'; g.lineWidth = 0.8; g.strokeRect(-w / 2, -d / 2, w, d); g.restore(); }
  for (const [x, y, r] of D.ntrees) { g.strokeStyle = 'red'; g.lineWidth = 0.6; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
}; img.src = D.src;</script>""")
    print("wrote", sys.argv[3])
