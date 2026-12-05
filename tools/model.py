"""Build the 3D-viewer model from the APPROVED municipal sheet (exp 721, 1:100).

Everything comes from that one sheet:
  PLANTA baja ........ walls (hatch masks), floor linework, opening tags, lot lines, survey points, trees
  planilla ........... opening types: designation, quantity, width, height
  PLANTA de techos ... roof outline
  cortes / vistas .... heights (constants below, measured on the drawings)
Output: JSON in metres, x right / y down, origin = top-left of REGION.
Usage: python -I model.py <expediente.pdf> <out.json> <plano-general.pdf> <agrimensor-FD.pdf> [agrimensor-3D.dxf]
The optional DXF (the surveyor's 3D DWG exported with ODA File Converter) gives every surveyed point and
every contour line with its exact level; without it the levels are read / inferred from the PDFs.
"""
import collections, json, math, re, sys
sys.path.insert(0, __file__.replace("\\", "/").rsplit("/", 1)[0])
import pdfvec as P

U = 72 / 2.54                       # PDF points per metre at 1:100
REGION = (300, 700, 1150, 1750)     # page points around the house on "PLANTA baja" (floor texture extent)
HOUSE = (500, 800, 900, 1620)       # the building on the ground-floor plan
SITE = (200, 100, 1260, 2780)       # whole "PLANTA baja" drawing (lot, streets, survey)
SCHEDULE_BOX = (3680, 955, 4020, 1075)

HEIGHT = 2.60                       # interior clear height: the builder's contract (the cortes a-a / b-b dimension 2.63)
ROOF_MAIN = (HEIGHT, 3.30)          # enclosed house: ceiling / top of fascia (+3.30 on the cortes)
ROOF_LOW = (2.56, 2.85)             # quincho + carport roof, lower (vista a-a, +2.85)
LOT_AREA = 1949.11                  # "Sup. de terreno" on the sheet; self-check for the lot polygon
SIDEWALK, ROADWAY = 2.00, 8.00      # L.C.V - L.M = 2.00 (corte b-b); public street 12.00 wide
# Sill = height of the bottom edge above the floor, measured on corte b-b (PV1, V3, V5, doors) and
# vista b-b (V1, V2).
# ponytail: V4 and V6 are on no approved elevation; their heads are assumed level with PV1 (2.25).
SILL = {"P1": 0, "P2": 0, "P3": 0, "PV1": 0, "V1": 2.00, "V2": 1.25, "V3": 0.40, "V5": 1.05,
        "V4": 2.25 - 1.25, "V6": 2.25 - 0.65}

# Fixed fittings the plan draws as plain linework, [x, y, w, d] measured on it (metres, as in the output):
#   quincho: the counter along its north wall, the grill ("asador") on it with hood and flue, and the island;
#   west side: the slab outside the corridor's sliding door (a timber deck with a small table on the owner's renders).
# The flue circle is read from the linework further down, which also checks these still match the sheet.
FITTINGS = {"counter": [13.55, 20.51, 1.75, 0.79], "grill": [15.30, 20.51, 2.25, 0.79], "island": [14.75, 22.29, 1.60, 0.71],
            "deck": [10.25, 13.60, 2.00, 4.07]}

src, dst = sys.argv[1], sys.argv[2]                 # argv[3]: PLANO GENERAL (survey points), argv[4]: surveyor's certified plan
objs = P.load(src)
pg, data = P.page(objs)
assert re.search(rb"/Rotate 0\b", pg), "extractor assumes an unrotated page"
strokes_pt, texts_pt, images = P.parse(objs, pg, data)
X0, Y0, X1, Y1 = REGION
to_m = lambda x, y: ((x - X0) / U, (Y1 - y) / U)
inside = lambda x, y, r: r[0] <= x <= r[2] and r[1] <= y <= r[3]

# ---- carpentry schedule: read the table rows ---------------------------------
rows = collections.defaultdict(list)
for s, x, y, d, sz in texts_pt:
    if inside(x, y, SCHEDULE_BOX):
        rows[round(y / 3)].append((x, " ".join(s.split())))
TYPES = {}
for k in sorted(rows):
    cells = sorted(rows[k])
    if not re.fullmatch(r"(P|V|PV)\d", cells[0][1]):
        continue
    near = sorted(c for kk in (k - 1, k, k + 1) for c in rows.get(kk, []))      # designation sits ~1 pt higher
    name = next(t for x, t in near if 3710 < x < 3730)
    nums = [t for x, t in cells if 3840 < x < 3930]
    TYPES[cells[0][1]] = {"name": name, "qty": int(nums[0]), "w": float(nums[1]), "h": float(nums[2]),
                          "glazed": 0 if re.fullmatch(r"P\d", cells[0][1]) else 1}
assert set(TYPES) == set(SILL), f"schedule rows not read correctly: {sorted(TYPES)}"
for k, v in TYPES.items():
    print(f"   {k:4} x{v['qty']}  {v['w']:.2f} x {v['h']:.2f}  sill {SILL[k]:.2f}  {v['name'].encode('ascii', 'replace').decode()}")

# ---- walls: hatch masks -> axis-aligned rectangles ---------------------------
xobj = P.refs(pg, rb"Im\d+")
walls = []
for name, ctm in images:
    if name not in xobj or abs(ctm[1]) > 1e-9 or abs(ctm[2]) > 1e-9:
        continue
    if not (inside(ctm[4], ctm[5], HOUSE) and inside(ctm[4] + ctm[0], ctm[5] + ctm[3], HOUSE)):
        continue
    sm = re.search(rb"/SMask (\d+) 0 R", objs[xobj[name]])
    if not sm:
        continue
    mh, px = P.stream(objs, int(sm.group(1)))
    w = int(re.search(rb"/Width (\d+)", mh).group(1)); h = int(re.search(rb"/Height (\d+)", mh).group(1))
    assert len(px) >= w * h, f"{name}: mask not decoded"
    sx, sy = ctm[0] / w, ctm[3] / h
    active = {}
    def close(run, r0, r1):
        (ax, ay), (bx, by) = to_m(ctm[4] + run[0] * sx, ctm[5] + (h - r0) * sy), to_m(ctm[4] + run[1] * sx, ctm[5] + (h - r1) * sy)
        walls.append([min(ax, bx), min(ay, by), abs(bx - ax), abs(by - ay)])
    for r in range(h + 1):
        runs = {(m.start(), m.end()) for m in re.finditer(rb"[^\x00]+", px[r * w:(r + 1) * w])} if r < h else set()
        for run in [k for k in active if k not in runs]:
            close(run, active.pop(run), r)
        for run in runs:
            active.setdefault(run, r)
walls = [r for r in walls if r[2] > 0.02 and r[3] > 0.02]

# ---- wall lines: gaps (openings) and defects of the hatch ---------------------
near = lambda v, vals: any(abs(v - x) <= 0.03 for x in vals)


def wall_lines():
    """(t, s_, band, t0, t1) per wall line. t: thickness axis, s_: the axis it runs along, band: its thin pieces."""
    out = []
    for t, s_ in ((0, 1), (1, 0)):
        thin = sorted((r for r in walls if r[2 + t] <= 0.35), key=lambda r: r[t])
        bands, band = [], []
        for r in thin:
            if band and r[t] - band[0][t] > 0.08:        # same wall line = faces start within 8 cm
                bands.append(band); band = []
            band.append(r)
        bands.append(band)
        out += [(t, s_, band, min(r[t] for r in band), max(r[t] + r[2 + t] for r in band)) for band in bands if band]
    return out


def covered(t, s_, t0, t1, overlap, rects):
    """Stretches of a wall line covered by any of `rects` (those overlapping its thickness by `overlap` or more)."""
    merged = []
    for a0, a1 in sorted((r[s_], r[s_] + r[2 + s_]) for r in rects if min(t1, r[t] + r[2 + t]) - max(t0, r[t]) >= overlap):
        if merged and a0 <= merged[-1][1] + 0.02:
            merged[-1][1] = max(merged[-1][1], a1)
        else:
            merged.append([a0, a1])
    return merged


def fill_islands(taken=()):
    """The CAD hatch leaves an empty island around every dimension text written on a wall: holes narrower than
    any opening (< 45 cm). Continue the wall piece that ends at the hole; at a corner, through the crossing wall.
    `taken`: openings already placed, which count as covered."""
    islands = []
    for t, s_, band, t0, t1 in wall_lines():
        starts, ends = [r[s_] for r in band], [r[s_] + r[2 + s_] for r in band]
        loose = covered(t, s_, t0, t1, 0.005, walls + list(taken))      # 5 mm: also walls that only touch the line (corners)
        for (a0, g0), (g1, b1) in zip(loose, loose[1:]):
            if 0.005 < g1 - g0 < 0.45:
                edge = lambda r: min(abs(r[s_] + r[2 + s_] - g0), abs(r[s_] - g1))
                host = min(band, key=edge)
                if edge(host) < 0.03 and host[2 + t] >= 0.08:            # not from a sliver: mend() thickens those first
                    lo = g0 if near(g0, ends) or g0 - a0 > 0.35 else a0
                    hi = g1 if near(g1, starts) or b1 - g1 > 0.35 else b1
                    piece = list(host); piece[s_], piece[2 + s_] = lo, hi - lo
                    islands.append(piece)
    walls.extend(islands)
    return [[round(v, 2) for v in r] for r in islands]


def find_gaps():
    """[x, y, w, d, aligned]: aligned = wall pieces line up on both sides (a real opening or open span);
    otherwise the gap ends on a crossing wall and only counts if an opening tag claims it."""
    out = []
    for t, s_, band, t0, t1 in wall_lines():
        starts, ends = [r[s_] for r in band], [r[s_] + r[2 + s_] for r in band]
        merged = covered(t, s_, t0, t1, 0.06, walls)
        for (_, g0), (g1, _) in zip(merged, merged[1:]):
            if 0.45 <= g1 - g0 <= 6.5:
                box = [0, 0, 0, 0]
                box[t], box[s_], box[2 + t], box[2 + s_] = t0, g0, t1 - t0, g1 - g0
                same = lambda g: (min(g[t] + g[2 + t], t1) - max(g[t], t0) > 0.08 and      # same wall line
                                  min(g[s_] + g[2 + s_], g1) - max(g[s_], g0) > 0.02)
                if not any(same(g) for g in out):
                    out.append(box + [near(g0, ends) and near(g1, starts)])
    return out


def mend():
    """What a text island leaves at a corner: slivers (a strip along one face of the wall) and no corner block."""
    solid = lambda: walls + [o[:4] for o in openings]
    hit = lambda a, q: min(a[0] + a[2], q[0] + q[2]) - max(a[0], q[0]) > 0.003 and min(a[1] + a[3], q[1] + q[3]) - max(a[1], q[1]) > 0.003
    log = []
    full = walls + [o[:4] for o in openings if o[7]]     # open spans carry the whole line's width, not a wall's thickness
    for r in walls:                      # 1. a sliver (< 9 cm strip on one face) continuing a full piece or an opening end to end:
        for t, s_ in ((0, 1), (1, 0)):   #    give it their thickness
            q = next((q for q in full if q is not r and 0.1 <= q[2 + t] <= 0.35 and r[2 + t] <= 0.09 and r[2 + s_] >= 0.05
                      and q[t] - 0.01 <= r[t] and r[t] + r[2 + t] <= q[t] + q[2 + t] + 0.01
                      and min(abs(r[t] - q[t]), abs(r[t] + r[2 + t] - q[t] - q[2 + t])) < 0.01
                      and min(abs(r[s_] - q[s_] - q[2 + s_]), abs(q[s_] - r[s_] - r[2 + s_])) < 0.02), None)
            if q:
                log.append("sliver %s -> as %s" % ([round(v, 2) for v in r], [round(v, 2) for v in q]))
                r[t], r[2 + t] = q[t], q[2 + t]
                break
    for r in walls:                      # 2. a wall stopping at the inner face of a wall line that is empty there: run it to the outer face
        for t, s_ in ((0, 1), (1, 0)):
            if not (0.1 <= r[2 + t] <= 0.35 and r[2 + s_] >= 0.2):
                continue
            for back in (True, False):
                end = r[s_] if back else r[s_] + r[2 + s_]
                probe = [0, 0, 0, 0]
                probe[t], probe[2 + t], probe[s_], probe[2 + s_] = r[t], r[2 + t], end - 0.03 if back else end, 0.03
                if any(hit(probe, q) for q in solid()):
                    continue                             # the end touches something: fine
                for q in solid():                        # a perpendicular piece beside it (< 60 cm) whose inner face is where r stops
                    inner, outer = (q[s_] + q[2 + s_], q[s_]) if back else (q[s_], q[s_] + q[2 + s_])
                    if 0.1 <= q[2 + s_] <= 0.35 and abs(inner - end) < 0.03 and max(q[t] - r[t] - r[2 + t], r[t] - q[t] - q[2 + t]) < 0.6:
                        log.append("corner %s" % [round(v, 2) for v in r])
                        r[2 + s_] += abs(end - outer)
                        if back:
                            r[s_] = outer
                        break
    return log


def narrow_gaps(limit=0.40, cell=0.02):
    """Self-check: empty spots squeezed between wall / opening material less than `limit` apart, as [x, y, w, d] boxes."""
    solid = walls + [o[:4] for o in openings]
    x0, y0 = min(r[0] for r in solid), min(r[1] for r in solid)
    nx = round((max(r[0] + r[2] for r in solid) - x0) / cell) + 1; ny = round((max(r[1] + r[3] for r in solid) - y0) / cell) + 1
    grid = [bytearray(nx) for _ in range(ny)]
    for x, y, w, d in solid:
        i0, i1 = round((x - x0) / cell), round((x + w - x0) / cell)
        for j in range(round((y - y0) / cell), round((y + d - y0) / cell)):
            grid[j][i0:i1] = b"\x01" * (i1 - i0)
    lines = {0: [bytes(g) for g in grid], 1: [bytes(grid[j][i] for j in range(ny)) for i in range(nx)]}
    runs = collections.defaultdict(list)                 # (axis, start, end) -> the rows / columns it shows up in
    for axis in (0, 1):
        for k, line in enumerate(lines[axis]):
            for m in re.finditer(rb"(?<=\x01)\x00{1,%d}(?=\x01)" % round(limit / cell), line):
                runs[(axis, m.start(), m.end())].append(k)
    boxes = []
    for (axis, a, b), ks in runs.items():
        if len(ks) * cell >= 0.06:                       # ignore hairlines
            along, across = [a * cell, (b - a) * cell], [min(ks) * cell, (max(ks) - min(ks) + 1) * cell]
            (bx, bw), (by, bd) = (along, across) if axis == 0 else (across, along)
            boxes.append([round(x0 + bx, 2), round(y0 + by, 2), round(bw, 2), round(bd, 2)])
    return sorted(boxes)


def respan(o, lo, hi, s_):
    """Make opening `o` span [lo, hi] along its wall (axis s_): fill the old gap, cut the new one."""
    t = 1 - s_
    c = (lo + hi) / 2
    band = [r for r in walls if r[2 + t] <= 0.35 and min(o[t] + o[2 + t], r[t] + r[2 + t]) - max(o[t], r[t]) >= 0.06]
    host = min(band, key=lambda r: max(r[s_] - c, c - r[s_] - r[2 + s_], 0))
    t0, t1 = host[t], host[t] + host[2 + t]          # the real wall thickness, not the band's
    for r in walls:                                  # keep clear of crossing walls: shift the span
        if r[2 + t] > 0.35 and min(t1, r[t] + r[2 + t]) - max(t0, r[t]) >= 0.06:
            a, b = r[s_], r[s_] + r[2 + s_]
            if b <= c and b > lo:
                lo, hi = b, hi + (b - lo)
            if a >= c and a < hi:
                lo, hi = lo - (hi - a), a
    fill = [0, 0, 0, 0]
    fill[t], fill[s_], fill[2 + t], fill[2 + s_] = t0, o[s_], t1 - t0, o[2 + s_]
    kept = []
    for r in walls + [fill]:
        a, b = r[s_], r[s_] + r[2 + s_]
        if r[2 + t] <= 0.35 and min(t1, r[t] + r[2 + t]) - max(t0, r[t]) >= 0.06 and a < hi and b > lo:
            for u, v in ((a, lo), (hi, b)):
                if v - u > 0.005:
                    piece = list(r); piece[s_], piece[2 + s_] = u, v - u
                    kept.append(piece)
        elif r[2] > 0.005 and r[3] > 0.005:
            kept.append(r)
    walls[:] = kept
    o[t], o[2 + t], o[s_], o[2 + s_] = t0, t1 - t0, lo, hi - lo


# ---- openings: every tag on the plan claims the gap it sits on ---------------
print("wall hatch islands filled:", fill_islands())
gaps = find_gaps()
tags = [(s.strip(), *to_m(x + 3.5, y + 1.5)) for s, x, y, d, sz in texts_pt
        if re.fullmatch(r"(P|V|PV)\d", s.strip()) and inside(x, y, HOUSE)]       # +3.5/+1.5 pt: centre of the tag text
got = collections.Counter(t[0] for t in tags)
assert got == {k: v["qty"] for k, v in TYPES.items()}, f"tags on plan {dict(got)} differ from the schedule quantities"

dist = lambda g, x, y: max(g[0] - x, x - g[0] - g[2], 0) + max(g[1] - y, y - g[1] - g[3], 0)
openings = []                                       # [x, y, w, d, sill, head, glazed, type]
for typ, x, y in sorted(tags):
    width, height = TYPES[typ]["w"], TYPES[typ]["h"]
    g = min((g for g in gaps if abs(max(g[2], g[3]) - width) <= 0.4), key=lambda g: dist(g, x, y))
    assert dist(g, x, y) < 1.0, f"{typ} tag at ({x:.2f},{y:.2f}): no matching gap nearby"
    gaps.remove(g)
    o = g[:4]
    s_ = 1 if o[3] > o[2] else 0
    lo = o[s_] + o[2 + s_] / 2 - width / 2
    respan(o, lo, lo + width, s_)
    assert abs(max(o[2], o[3]) - width) < 0.011, f"{typ}: span {max(o[2], o[3]):.3f} != schedule width {width}"
    openings.append([*o, SILL[typ], round(SILL[typ] + height, 2), TYPES[typ]["glazed"], typ])
# Openings the sheet draws without a tag (so they are in no schedule row), confirmed by the owner. Each is the
# wall piece at the given point (metres, as in the output): the plan marks it off with two cross lines and
# hatches it on its own, and no elevation on the sheet shows that side of the house.
#   PV2: corridor west wall, in front of the outside slab (owner, 2026-11-30: "falta el ventanal").
# ponytail: width = the marked stretch, head assumed level with PV1; replace with the real measures when known.
UNTAGGED = {"PV2": ((12.33, 15.5), "Puerta ventana corrediza al deck (medida a confirmar)", 0.0, 2.25)}
for typ, ((x, y), name, sill, head) in UNTAGGED.items():
    piece = next(r for r in walls if r[0] <= x <= r[0] + r[2] and r[1] <= y <= r[1] + r[3])
    width = max(piece[2], piece[3])
    assert 1.5 < width < 2.6, f"{typ}: the marked wall stretch is {width:.2f} m, not the ~2.05 expected"
    walls.remove(piece)
    TYPES[typ] = {"name": name, "qty": 1, "w": round(width, 2), "h": head - sill, "glazed": 1}
    openings.append([*piece, sill, head, 1, typ])
for g in gaps:                                       # untagged, aligned: open spans (quincho, carport) -> no lintel
    if g[4]:
        openings.append([*g[:4], 0, HEIGHT, 0, ""])
print("openings:", dict(collections.Counter(o[7] or "open span" for o in openings)))
print("corners mended:", mend(), "| islands after that:", fill_islands([o[:4] for o in openings]))
print("narrow gaps left (self-check):", narrow_gaps())

# ---- lot: boundary lines on layer AR_Medianera -------------------------------
long_lines = [(a, b) for pts, w, c, lay in strokes_pt if lay == "AR_Medianera"
              for a, b in zip(pts, pts[1:]) if math.dist(a, b) / U > 40 and inside(*a, SITE)]
west = min(long_lines, key=lambda s: min(s[0][0], s[1][0]))     # the 64.50 side
nw, sw = sorted(west, key=lambda p: -p[1])
x_east = max(p[0] for s in long_lines for p in s)
east = sorted({(round(p[0], 1), round(p[1], 1)) for s in long_lines for p in s if max(s[0][0], s[1][0]) > x_east - 1},
              key=lambda p: -p[1])                              # the 91.94 side: drawn as two lines with a slight kink
lot = [to_m(*p) for p in (nw, *east, sw)]
area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(lot, lot[1:] + lot[:1]))) / 2
side = lambda a, b: round(math.dist(a, b), 2)
print(f"lot: {len(lot)} vertices, area {area:.1f} m2 (sheet says {LOT_AREA}) | W {side(lot[0], lot[-1])} (64.50) "
      f"E {sum(side(a, b) for a, b in zip(lot[1:-1], lot[2:-1])):.2f} (91.94) N {side(lot[0], lot[1])} (26.23) S {side(lot[-2], lot[-1])} (33.22)")
assert abs(area - LOT_AREA) / LOT_AREA < 0.01, "lot polygon does not match the stated lot area"
cx, cy = sum(p[0] for p in lot) / len(lot), sum(p[1] for p in lot) / len(lot)
streets = []                                                    # [ax, ay, bx, by, nx, ny] with outward unit normal
for a, b in ((lot[0], lot[1]), (lot[-1], lot[-2])):
    nx, ny = b[1] - a[1], a[0] - b[0]
    ln = math.hypot(nx, ny)
    nx, ny = nx / ln, ny / ln
    if (a[0] - cx) * nx + (a[1] - cy) * ny < 0:
        nx, ny = -nx, -ny
    streets.append([*a, *b, nx, ny])

# ---- roof: outline on "PLANTA de techos" (same drawing shifted right) -------
wests = sorted(max(a, b, key=lambda p: p[1])[0] for pts, w, c, lay in strokes_pt if lay == "AR_Medianera"
               for a, b in zip(pts, pts[1:]) if abs(math.dist(a, b) - math.dist(*west)) < 1)
shift = wests[1] - wests[0]                                     # roof plan = ground plan + shift in x
bbox_area = lambda pts: (max(p[0] for p in pts) - min(p[0] for p in pts)) * (max(p[1] for p in pts) - min(p[1] for p in pts))
outline = max((pts for pts, w, c, lay in strokes_pt if len(pts) >= 8 and all(inside(x - shift, y, HOUSE) for x, y in pts)),
              key=bbox_area)
poly = [to_m(x - shift, y) for x, y in outline]
if poly[0] != poly[-1]:
    poly.append(poly[0])
assert all(abs(a[0] - b[0]) < 0.02 or abs(a[1] - b[1]) < 0.02 for a, b in zip(poly, poly[1:])), "roof outline is not rectilinear"
ys = sorted({round(p[1], 2) for p in poly})
vert = [(a[0], min(a[1], b[1]), max(a[1], b[1])) for a, b in zip(poly, poly[1:]) if abs(a[0] - b[0]) < 0.02]
quincho = next(o for o in openings if o[7] == "PV1" and o[0] > 10)       # the PV1 between estar and quincho
split_x = quincho[0] + quincho[2] / 2                            # east of this wall line ...
split_y = min(r[1] for r in walls if r[3] <= 0.35 and r[2] > 2 and r[0] + r[2] > split_x + 1 and abs(r[1] - quincho[1]) < 2)   # ... and south of the quincho's north wall = semi-covered
roof = []                                                        # [x, y, w, d, bottom, top]
for y0, y1 in zip(ys, ys[1:]):
    mid = (y0 + y1) / 2
    xs = sorted(x for x, a, b in vert if a < mid < b)
    for x0, x1 in zip(xs[::2], xs[1::2]):
        cuts = [x0] + ([split_x] if x0 < split_x < x1 and mid > split_y else []) + [x1]
        for u, v in zip(cuts, cuts[1:]):
            low = (u + v) / 2 > split_x and mid > split_y
            roof.append([u, y0, v - u, y1 - y0, *(ROOF_LOW if low else ROOF_MAIN)])
roof_area = sum(r[2] * r[3] for r in roof)
print(f"roof: shift {shift:.1f} pt, {len(roof)} rects, {roof_area:.1f} m2 "
      f"(sheet: covered 125.77 + semi-covered 60.07 = 185.84) | split at x={split_x:.2f} y={split_y:.2f}")
assert abs(roof_area - 185.84) / 185.84 < 0.03, "roof outline does not match covered + semi-covered area"
under_roof = lambda x, y, m=0.0: any(r[0] - m <= x <= r[0] + r[2] + m and r[1] - m <= y <= r[1] + r[3] + m for r in roof)

# ---- survey: spot heights, trees, rocks --------------------------------------
# The approved sheet draws only ~200 of the surveyed points, and as glyph outlines. The complete survey
# (462 points with level + code as real text) is on the 1:300 "PLANO GENERAL"; it is registered onto the
# approved sheet through the points both share, so the approved sheet stays the positional reference.
centre = lambda pts: ((min(p[0] for p in pts) + max(p[0] for p in pts)) / 2, (min(p[1] for p in pts) + max(p[1] for p in pts)) / 2)
LEVEL = r"6\d\d\.\d\d"
marks = [centre(pts) for pts, w, c, lay in strokes_pt if lay == "V-NODE" and len(pts) > 20 and inside(*pts[0], SITE)]
ref = collections.defaultdict(list)                             # level text -> marker(s) on the approved sheet
for text, rect in P.annots(objs):
    if re.fullmatch(LEVEL, text.strip()) and inside(rect[0], rect[1], SITE):
        n = min(marks, key=lambda n: math.dist(n, rect[:2]))   # the text hangs off its marker's lower-left
        if math.dist(n, rect[:2]) < 25:
            ref[text.strip()].append(n)

gobjs = P.load(sys.argv[3])
gpg, gdata = P.page(gobjs)
gstrokes, gtexts, _ = P.parse(gobjs, gpg, gdata)
gmarks = [centre(pts) for pts, w, c, lay in gstrokes if lay == "V-NODE" and len(pts) > 20]
def marker(x, y):
    n = min(gmarks, key=lambda n: math.dist(n, (x, y)))
    return n if math.dist(n, (x, y)) < 8 else None
levels_g = collections.defaultdict(list)
for s, x, y, d, sz in gtexts:
    if re.fullmatch(LEVEL, s.strip()) and marker(x, y):
        levels_g[s.strip()].append(marker(x, y))
pairs = [(complex(*levels_g[k][0]), complex(*ref[k][0])) for k in ref if len(ref[k]) == 1 and len(levels_g.get(k, [])) == 1]
def fit(pairs):                                                 # least-squares similarity w = a z + b
    mz = sum(z for z, w in pairs) / len(pairs); mw = sum(w for z, w in pairs) / len(pairs)
    a = sum((w - mw) * (z - mz).conjugate() for z, w in pairs) / sum(abs(z - mz) ** 2 for z, w in pairs)
    return a, mw - a * mz
a, b = fit(pairs)
pairs = [(z, w) for z, w in pairs if abs(a * z + b - w) < 2]     # drop mismatched duplicates, refit
a, b = fit(pairs)
worst = max(abs(a * z + b - w) for z, w in pairs)
print(f"survey registration: {len(pairs)} shared points, scale {abs(a):.4f}, rotation {math.degrees(math.atan2(a.imag, a.real)):.2f} deg, "
      f"worst residual {worst / U * 100:.1f} cm")
assert len(pairs) > 50 and abs(abs(a) - 3) < 0.01 and worst < 2, "general plan does not register onto the approved sheet"
on_sheet = lambda n: to_m((a * complex(*n) + b).real, (a * complex(*n) + b).imag)

spots, trees, rocks, poles = [], [], [], []
for s, x, y, d, sz in gtexts:
    t, n = s.strip(), marker(x, y)
    if n is None:
        continue
    if re.fullmatch(LEVEL, t):
        spots.append((*on_sheet(n), float(t)))
    elif t in ("arbol", "espinillo"):
        trees.append([*on_sheet(n), 0 if t == "arbol" else 1])
    elif t.startswith("piedra"):
        rocks.append(list(on_sheet(n)))
    elif t == "P luz":                                          # street-light poles
        poles.append(list(on_sheet(n)))
spots = sorted(set(spots))
print(f"survey: {len(spots)} spot heights {min(s[2] for s in spots):.2f}..{max(s[2] for s in spots):.2f} | "
      f"{len(trees)} trees | {len(rocks)} rocks")
assert len(spots) > 400, "too few survey points found"

# ---- optional: the surveyor's own 3D drawing (his DWG exported to ASCII DXF) --
# True metres (east, north) with real levels. It is registered onto the sheet through the points whose level
# is unique in both sets; it then replaces the points, trees and rocks read from the PDF, and further down
# its contour lines (each with its elevation) replace the ones whose level had to be inferred.
def read_dxf(path):
    """-> [(e, n, z)] V-NODE points, [(z, [(e, n), ...])] C-TOPO contours, [((e, n), text)] point descriptions."""
    points, contours, labels, ent, section = [], [], [], None, None
    def flush():
        if not ent or section != "ENTITIES":
            return
        g = lambda code: [v for k, v in ent[1:] if k == code]
        layer = (g(8) or [""])[0]
        if ent[0] == "INSERT" and layer == "V-NODE" and g(30):
            points.append((float(g(10)[0]), float(g(20)[0]), float(g(30)[0])))
        elif ent[0] == "LWPOLYLINE" and layer.startswith("C-TOPO-") and g(38):
            contours.append((float(g(38)[0]), list(zip(map(float, g(10)), map(float, g(20))))))
        elif ent[0] == "MTEXT" and layer == "V-NODE-TEXT":
            text = re.sub(r"\\[A-Za-z][^;]*;|[{}]", "", "".join(g(3) + g(1))).strip()      # drop inline formatting codes
            if not re.fullmatch(r"[\d.]*", text):
                labels.append(((float(g(10)[0]), float(g(20)[0])), text))
    with open(path, encoding="utf-8", errors="replace") as f:
        lines = [l.strip() for l in f]
    for code, val in zip(lines[0::2], lines[1::2]):                # group code / value on alternating lines
        if code == "0":
            flush()
            ent = [val]
            if val == "ENDSEC":
                section = None
        elif ent:
            if ent == ["SECTION"] and code == "2":
                section = val
            ent.append((int(code), val))
    flush()
    return points, contours, labels

dxf_contours, survey = None, {}                                 # survey: other described points (kerbs, street axis, pegs)
if len(sys.argv) > 5:
    dpts, dxf_contours, labels = read_dxf(sys.argv[5])
    e0, n0 = dpts[0][:2]
    local = lambda e, n: complex(e - e0, n0 - n)                  # north is up in the DXF, down on the sheet
    lv_pdf, lv_dxf = collections.defaultdict(list), collections.defaultdict(list)
    for x, y, z in spots:
        lv_pdf[round(z, 2)].append(complex(x, y))
    for e, n, z in dpts:
        lv_dxf[round(z, 2)].append(local(e, n))
    pairs = [(lv_dxf[k][0], lv_pdf[k][0]) for k in lv_pdf if len(lv_pdf[k]) == 1 and len(lv_dxf.get(k, [])) == 1]
    ad, bd = fit(pairs)
    pairs = [(z, w) for z, w in pairs if abs(ad * z + bd - w) < 0.5]     # drop chance matches, refit
    ad, bd = fit(pairs)
    res = sorted(abs(ad * z + bd - w) for z, w in pairs)
    print(f"3D DXF: {len(dpts)} points, {len(dxf_contours)} contour lines | registered through {len(pairs)} unique levels, "
          f"scale {abs(ad):.4f}, median residual {res[len(res) // 2] * 100:.1f} cm, worst {res[-1] * 100:.1f} cm")
    assert len(pairs) > 100 and abs(abs(ad) - 1) < 0.005 and res[len(res) // 2] < 0.05, "3D DXF does not register onto the survey"
    from_dxf = lambda e, n: ((ad * local(e, n) + bd).real, (ad * local(e, n) + bd).imag)
    spots = sorted({(*from_dxf(e, n), z) for e, n, z in dpts})
    KIND = {"arbol": 0, "atbol": 0, "espinillo": 1}               # "atbol": typo in the drawing; "arbol seco" (dead) is not drawn
    trees, rocks, poles, loose = [], [], [], 0
    for at, text in labels:
        p = min(dpts, key=lambda p: math.dist(p[:2], at))         # a description hangs next to its point
        if math.dist(p[:2], at) > 2:
            loose += 1
        elif text in KIND:
            trees.append([*from_dxf(*p[:2]), KIND[text]])
        elif text.startswith("piedra"):
            rocks.append(list(from_dxf(*p[:2])))
        elif text == "P luz":
            poles.append(list(from_dxf(*p[:2])))
        elif text != "t":                                         # "t" = plain ground shot; keep "cv" (kerb), "eje calle", "Mfe", ...
            survey.setdefault(text, []).append([round(v, 2) for v in from_dxf(*p[:2])])
    print(f"3D DXF: {len(trees)} trees, {len(rocks)} rocks, {len(poles)} poles | descriptions not next to a point: {loose} | "
          f"other: { {k: len(v) for k, v in survey.items()} }")
    assert loose == 0 and len(trees) > 50, "3D DXF point descriptions do not line up with the points"

def idw(x, y):
    """Fallback outside the surveyed area: inverse-distance weighting over the 10 nearest spot heights."""
    near = sorted(((px - x) ** 2 + (py - y) ** 2, pz) for px, py, pz in spots)[:10]
    if near[0][0] < 1e-4:
        return near[0][1]
    return sum(z / d for d, z in near) / sum(1 / d for d, z in near)


def delaunay(pts):
    """Bowyer-Watson triangulation of [(x, y), ...] -> [(i, j, k), ...]. O(n^2), fine for a few hundred points."""
    n = len(pts)
    lo_x, hi_x = min(p[0] for p in pts), max(p[0] for p in pts); lo_y, hi_y = min(p[1] for p in pts), max(p[1] for p in pts)
    d = max(hi_x - lo_x, hi_y - lo_y) * 20
    P2 = list(pts) + [(lo_x - d, lo_y - d), (hi_x + d, lo_y - d), ((lo_x + hi_x) / 2, hi_y + d)]
    def circle(i, j, k):
        (ax, ay), (bx, by), (cx_, cy_) = P2[i], P2[j], P2[k]
        den = 2 * (ax * (by - cy_) + bx * (cy_ - ay) + cx_ * (ay - by))
        ux = ((ax * ax + ay * ay) * (by - cy_) + (bx * bx + by * by) * (cy_ - ay) + (cx_ * cx_ + cy_ * cy_) * (ay - by)) / den
        uy = ((ax * ax + ay * ay) * (cx_ - bx) + (bx * bx + by * by) * (ax - cx_) + (cx_ * cx_ + cy_ * cy_) * (bx - ax)) / den
        return ux, uy, (ax - ux) ** 2 + (ay - uy) ** 2
    tris = {(n, n + 1, n + 2): circle(n, n + 1, n + 2)}
    for p in range(n):
        x, y = P2[p]
        bad = [t for t, (ux, uy, r2) in tris.items() if (x - ux) ** 2 + (y - uy) ** 2 < r2]
        edges = collections.Counter(tuple(sorted(e)) for t in bad for e in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])))
        for t in bad:
            del tris[t]
        for (a, b), count in edges.items():
            if count == 1:                           # boundary of the hole
                tris[(a, b, p)] = circle(a, b, p)
    return [t for t in tris if max(t) < n]


def triangulate(points):
    by_xy = collections.defaultdict(list)            # coincident points would break the triangulation
    for x, y, z in points:
        by_xy[(round(x, 2), round(y, 2))].append(z)
    pts = [(x, y, sum(zs) / len(zs)) for (x, y), zs in sorted(by_xy.items())]
    return pts, delaunay([(x, y) for x, y, z in pts])


tin_pts, tin = triangulate(spots)
print(f"terrain: {len(tin_pts)} surveyed points -> {len(tin)} triangles")


def bary(t, x, y):
    """Barycentric weights of (x, y) in triangle t, or None when outside."""
    (x1, y1, _), (x2, y2, _), (x3, y3, _) = (tin_pts[i] for i in t)
    det = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3)
    if abs(det) < 1e-12:
        return None
    l1 = ((y2 - y3) * (x - x3) + (x3 - x2) * (y - y3)) / det
    l2 = ((y3 - y1) * (x - x3) + (x1 - x3) * (y - y3)) / det
    return (l1, l2, 1 - l1 - l2) if min(l1, l2, 1 - l1 - l2) >= -1e-9 else None


def ground(x, y):
    """Natural ground level: linear interpolation on the triangulated survey (as surveying software does)."""
    for t in tin:
        w = bary(t, x, y)
        if w:
            return sum(wi * tin_pts[i][2] for wi, i in zip(w, t))
    return idw(x, y)

# ---- surveyor's certified plan (1:250, north up): contours as a check, true north, tree crowns ----
# It carries no point labels, so it is registered through the espinillo symbols, which are surveyed points.
DATUM = 676.40                                                  # "cota 0.00 en calle" = 676.40 (GNSS Cordoba), from its profiles
sobjs = P.load(sys.argv[4])
spg, sdata = P.page(sobjs)
sstrokes, _, _ = P.parse(sobjs, spg, sdata)
def clusters(points, reach):
    """Group points closer than `reach` (union-find over a hash grid)."""
    parent = list(range(len(points)))
    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]; i = parent[i]
        return i
    cells = collections.defaultdict(list)
    for i, (x, y) in enumerate(points):
        cx_, cy_ = int(x // reach), int(y // reach)
        for j in (j for dx in (-1, 0, 1) for dy in (-1, 0, 1) for j in cells[(cx_ + dx, cy_ + dy)]):
            if math.dist(points[i], points[j]) <= reach:
                parent[find(i)] = find(j)
        cells[(cx_, cy_)].append(i)
    groups = collections.defaultdict(list)
    for i in range(len(points)):
        groups[find(i)].append(points[i])
    return list(groups.values())
flip = lambda p: complex(p[0], -p[1])                           # page y is up, sheet y is down
mean = lambda zs: sum(zs) / len(zs)
stars = [mean([flip(p) for p in g]) for g in clusters([centre(pts) for pts, w, c, lay in sstrokes if lay == "0-JARDI"], 2.5) if len(g) >= 6]
esp = [complex(t[0], t[1]) for t in trees if t[2] == 1]
SCALE = 2.5 / U                                                 # metres per point at 1:250
best = (0, None)
far_pairs = sorted(((i, j) for i in range(len(stars)) for j in range(i)), key=lambda ij: -abs(stars[ij[0]] - stars[ij[1]]))
for i0, j0 in far_pairs[:60]:                                   # a symbol pair (the legend's symbol is a decoy) ...
    for k in range(len(esp)):                                   # ... and the two surveyed espinillos that far apart
        for l in range(len(esp)):
            if k != l and abs(abs(esp[k] - esp[l]) - abs(stars[i0] - stars[j0]) * SCALE) < 0.6:
                a_ = (esp[l] - esp[k]) / (stars[j0] - stars[i0]); b_ = esp[k] - a_ * stars[i0]
                hits = sum(1 for s in stars if min(abs(a_ * s + b_ - e) for e in esp) < 0.6)
                best = max(best, (hits, (a_, b_)), key=lambda h: h[0])
    if best[0] >= 0.6 * min(len(stars), len(esp)):
        break
print(f"espinillo symbols {len(stars)}, surveyed espinillos {len(esp)}, best alignment hits {best[0]}")
a_, b_ = best[1]
match = [(s, min(esp, key=lambda e: abs(a_ * s + b_ - e))) for s in stars]
a_, b_ = fit([(s, e) for s, e in match if abs(a_ * s + b_ - e) < 0.6])
resid = sorted(abs(a_ * s + b_ - e) for s, e in match if abs(a_ * s + b_ - e) < 0.6)
print(f"surveyor's plan: {len(stars)} espinillo symbols, {len(resid)} matched to surveyed espinillos, "
      f"scale 1:{abs(a_) * U * 100:.1f}, median residual {resid[len(resid) // 2] * 100:.0f} cm, worst {resid[-1] * 100:.0f} cm")
assert len(resid) >= 15 and abs(abs(a_) / SCALE - 1) < 0.01, "surveyor's plan does not register onto the survey"
from_survey = lambda p: ((a_ * flip(p) + b_).real, (a_ * flip(p) + b_).imag)
north = a_ / abs(a_)                                            # page +x is "up" on the rotated sheet = north
north = [north.real, north.imag]
if dxf_contours:                                                # the DXF is georeferenced (Gauss-Kruger): its north wins
    dn = ad * complex(0, -1) / abs(ad)                          # over "up on the certified plan", which is ~4 deg off
    turn = math.degrees(math.acos(max(-1, min(1, dn.real * north[0] + dn.imag * north[1]))))
    print(f"north: taken from the 3D DXF grid; the certified plan's page-up is {turn:.2f} deg away")
    assert turn < 10, "north of the certified plan and of the 3D DXF disagree"
    north = [dn.real, dn.imag]      # ponytail: grid north; true north is ~0.8 deg west of it here (meridian convergence), ignored

# Its contour lines (0.20 m, majors every 1.00 m) are the certified shape of the ground. Each line's level is
# not readable (text is drawn as outlines), so it is identified from the triangulated points: accepted only
# when that is unambiguous, then the line itself is added to the terrain.
errs, extra, used, unsure = [], [], 0, 0
for pts, w, c, lay in sstrokes:
    if lay in ("C-TOPO-MAJR", "C-TOPO-MINR") and len(pts) >= 6:
        step = 1.0 if lay == "C-TOPO-MAJR" else 0.2
        xy = [from_survey(p) for p in pts]
        rel = [ground(x, y) - DATUM for x, y in xy[::3]]
        med = sorted(rel)[len(rel) // 2]
        level = round(med / step) * step
        errs += [abs(r - level) for r in rel]
        if abs(med - level) > 0.07:
            unsure += 1
            continue
        used += 1
        last = None
        for q in xy:
            if last is None or math.dist(q, last) >= 1.5:
                extra.append((q[0], q[1], DATUM + level)); last = q
errs.sort()
print(f"contour check: points-only terrain vs {len(errs)} contour vertices: median {errs[len(errs) // 2] * 100:.0f} cm, "
      f"90% within {errs[int(len(errs) * 0.9)] * 100:.0f} cm, worst {errs[-1] * 100:.0f} cm")
if dxf_contours:                                                # exact elevations: every line goes in, none inferred
    extra, used, unsure = [], len(dxf_contours), 0
    for z, line in dxf_contours:
        last = None
        for q in (from_dxf(*p) for p in line):
            if last is None or math.dist(q, last) >= 1.5:
                extra.append((q[0], q[1], z)); last = q
spots += extra
tin_pts, tin = triangulate(spots)
print(f"terrain: + {used} contour lines ({len(extra)} vertices; {unsure} lines left out as ambiguous) -> {len(tin_pts)} points, {len(tin)} triangles")

crowns = [(mean([complex(*from_survey(p)) for p in g]), g) for g in clusters([centre(pts) for pts, w, c, lay in sstrokes if lay == "ARBOLES"], 3.0) if len(g) > 150]
for t in trees:
    t.append(0)                                                 # crown radius; 0 = not drawn, viewer picks a size
sized = []
for c, g in crowns:                                             # surveyed "arbol": crown as drawn by the surveyor
    radius = (max(p[0] for p in g) - min(p[0] for p in g) + max(p[1] for p in g) - min(p[1] for p in g)) / 4 * SCALE
    under = [t for t in trees if t[2] == 0 and abs(c - complex(t[0], t[1])) < radius + 1.0]
    for t in under:                                             # touching crowns are drawn as one blob: share it
        t[3] = round(radius / len(under) ** 0.5, 2)
        sized.append(t[3])
print(f"north on the sheet: ({north[0]:+.3f}, {north[1]:+.3f}) [x right, y down] | tree crowns drawn: {len(crowns)}, radii given to surveyed trees: {sorted(sized)}")

# Floor level. The sheet gives no absolute level, only the ground below the floor on its sections:
#   corte a-a (through comedor/quincho): ground ~ at floor on the west side, 1.19 m below at the east edge;
#   corte b-b: 1.87 / 1.48 m below at the carport end, ~ at floor at the bedroom end.
# Against the survey, a-a fits (both sides agree within ~0.3 m) but b-b does not: the surveyed ground
# RISES 4.6 m from the bedroom end to the carport end, the opposite of what b-b draws.
# ponytail: floor is set from corte a-a alone; replace FLOOR_FROM_AA with the surveyor's level when known.
xs_w = [r[0] for r in walls] + [r[0] + r[2] for r in walls]; ys_w = [r[1] for r in walls] + [r[1] + r[3] for r in walls]
bbox = [min(xs_w), min(ys_w), max(xs_w), max(ys_w)]
AA_Y = quincho[1] + quincho[3] * 0.4                            # cut a-a crosses the estar/quincho PV1
aa_east = max(r[0] + r[2] for r in roof if r[1] <= AA_Y <= r[1] + r[3])
FLOOR_FROM_AA = ground(aa_east, AA_Y) + 1.19
floor = FLOOR_FROM_AA
cut_x = quincho[0] + 2.5
print(f"floor level {floor:.2f} from corte a-a | ground vs floor: W of estar {ground(bbox[0], AA_Y) - floor:+.2f} (sheet ~0), "
      f"E of quincho {ground(aa_east, AA_Y) - floor:+.2f} (sheet -1.19), bedroom end {ground(cut_x, bbox[1]) - floor:+.2f}, "
      f"carport end {ground(cut_x, bbox[3]) - floor:+.2f} (sheet -1.87)")
assert abs(ground(bbox[0], AA_Y) - floor) < 0.8, "corte a-a no longer fits the survey: check the cut position"

def pad_distance(x, y):
    """Distance (m) from a point to the roofed footprint (+ front planter); 0 inside."""
    pads = roof + [[8.28, 29.00, 3.77, 1.01, 0, 0]]
    return min(math.hypot(max(r[0] - x, 0, x - r[0] - r[2]), max(r[1] - y, 0, y - r[1] - r[3])) for r in pads)

STEP, MARGIN, PAD, CUT_GRADE = 1.0, 60.0, -0.15, 2.5  # margin: surroundings shown around the lot; cut-only excavation (NO artificial fill)
gx0 = min(p[0] for p in lot) - MARGIN; gy0 = min(p[1] for p in lot) - MARGIN
gnx = int((max(p[0] for p in lot) + MARGIN - gx0) / STEP) + 2
gny = int((max(p[1] for p in lot) + MARGIN - gy0) / STEP) + 2
grid = [[None] * gnx for _ in range(gny)]
for t in tin:                                                   # rasterise each survey triangle onto the grid
    xs_t = [tin_pts[i][0] for i in t]; ys_t = [tin_pts[i][1] for i in t]
    for j in range(max(0, math.ceil((min(ys_t) - gy0) / STEP)), min(gny - 1, math.floor((max(ys_t) - gy0) / STEP)) + 1):
        for i in range(max(0, math.ceil((min(xs_t) - gx0) / STEP)), min(gnx - 1, math.floor((max(xs_t) - gx0) / STEP)) + 1):
            w = bary(t, gx0 + i * STEP, gy0 + j * STEP)
            if w:
                grid[j][i] = sum(wi * tin_pts[k][2] for wi, k in zip(w, t)) - floor
outside = [[v is None for v in row] for row in grid]            # beyond the surveyed area: no data,
grid = [[idw(gx0 + i * STEP, gy0 + j * STEP) - floor if v is None else v for i, v in enumerate(row)] for j, row in enumerate(grid)]
for _ in range(10):                                             # so just a smooth continuation of its edge
    grid = [[sum(grid[jj][ii] for jj in (max(j - 1, 0), j, min(j + 1, gny - 1)) for ii in (max(i - 1, 0), i, min(i + 1, gnx - 1))) / 9
             if outside[j][i] else grid[j][i] for i in range(gnx)] for j in range(gny)]
for j in range(gny):                                            # cut-only where natural slope rises above floor (uphill south side);
    for i in range(gnx):                                        # downhill sides keep 100% untouched DXF terrain (house sits on concrete basamento)
        if grid[j][i] > PAD:
            t = min(max((pad_distance(gx0 + i * STEP, gy0 + j * STEP) - 0.8) / CUT_GRADE, 0), 1)
            t = t * t * (3 - 2 * t)
            grid[j][i] = min(grid[j][i], PAD * (1 - t) + grid[j][i] * t)
gone = (sum(1 for t in trees if under_roof(t[0], t[1], 1.5)), sum(1 for r in rocks if under_roof(r[0], r[1], 1.0)))
print(f"cleared for the building: {gone[0]} surveyed trees, {gone[1]} rocks")
trees = [t for t in trees if not under_roof(t[0], t[1], 1.5)]
rocks = [r for r in rocks if not under_roof(r[0], r[1], 1.0)]

for ax, ay, bx, by, nx, ny in streets:                          # street trees: "Cazuela 60x60 para arbol especie Arce", every 5.00
    length = math.dist((ax, ay), (bx, by))
    for i in range(int(length // 5)):
        f = (2.5 + 5 * i) / length
        trees.append([ax + (bx - ax) * f + nx * 1.0, ay + (by - ay) * f + ny * 1.0, 2, 0])

# ---- floor drawing: every stroke / text that touches the region -------------
strokes = []
for pts, w, curved, layer in strokes_pt:
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    if max(xs) < X0 or min(xs) > X1 or max(ys) < Y0 or min(ys) > Y1:
        continue
    strokes.append([round(w / U, 4), [round(v, 3) for p in pts for v in to_m(*p)]])
texts = [[s, *(round(v, 3) for v in to_m(x, y)), round(math.atan2(-d[1], d[0]), 4), round(sz / U, 3)]
         for s, x, y, d, sz in texts_pt if inside(x, y, REGION) and s.strip()]

gx, gy, gw, gd = FITTINGS["grill"]                              # the flue: the circle drawn inside the grill
rings = [(min(p[0::2]), max(p[0::2]), min(p[1::2]), max(p[1::2])) for w, p in strokes if len(p) >= 60]
rings = [r for r in rings if gx < r[0] and r[1] < gx + gw and gy - 0.02 < r[2] and r[3] < gy + gd and abs((r[1] - r[0]) - (r[3] - r[2])) < 0.04]
assert rings, "no flue circle inside the grill rectangle: FITTINGS no longer match the sheet"
ring = max(rings, key=lambda r: r[1] - r[0])
FITTINGS["flue"] = [round((ring[0] + ring[1]) / 2, 3), round((ring[2] + ring[3]) / 2, 3), round((ring[1] - ring[0]) / 2, 3)]

# ---- report + self-check -----------------------------------------------------
rnd = lambda rows, n=3: [[round(v, n) if isinstance(v, float) else v for v in r] for r in rows]
thick = collections.Counter(round(min(r[2], r[3]), 2) for r in walls)
print("wall rects:", len(walls), "| bbox size:", round(bbox[2] - bbox[0], 2), "x", round(bbox[3] - bbox[1], 2),
      "| thickness:", thick.most_common(3), "| strokes:", len(strokes), "| texts:", len(texts))
assert 10 < bbox[2] - bbox[0] < 20 and 22 < bbox[3] - bbox[1] < 35, "walls bbox off: scale/region wrong?"
assert sum(1 for o in openings if o[7]) == sum(t["qty"] for t in TYPES.values()), "not every scheduled opening was placed"

json.dump({"sheet": [round((X1 - X0) / U, 3), round((Y1 - Y0) / U, 3)], "bbox": [round(v, 3) for v in bbox], "height": HEIGHT,
           "walls": rnd(walls), "openings": rnd(openings), "types": TYPES, "roof": rnd(roof),
           "strokes": strokes, "texts": texts, "fittings": FITTINGS,
           "site": {"lot": rnd(lot), "area": LOT_AREA, "streets": rnd(streets, 4), "sidewalk": SIDEWALK, "roadway": ROADWAY,
                    "grid": {"x0": round(gx0, 3), "y0": round(gy0, 3), "step": STEP, "nx": gnx, "ny": gny,
                             "h": [round(v, 2) for row in grid for v in row]},
                    "trees": rnd(trees, 2), "rocks": rnd(rocks, 2), "poles": rnd(poles, 2), "survey": survey,
                    "north": [round(v, 4) for v in north], "datum": DATUM, "floor": round(floor, 2)}},
          open(dst, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=True)
print("wrote", dst)
