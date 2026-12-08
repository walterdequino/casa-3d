"""Minimal single-page PDF vector reader (stdlib only). Coordinates are raw page points, y up."""
import base64, re, zlib

TOK = re.compile(rb"<[0-9A-Fa-f\s]*>|/[^\s/<>\[\]()]+|[-+]?(?:\d+\.?\d*|\.\d+)|[A-Za-z*'\"]+|\((?:\\.|[^\\)])*\)|[\[\]]")
ID = (1.0, 0.0, 0.0, 1.0, 0.0, 0.0)


def mul(m, c):
    return (m[0] * c[0] + m[1] * c[2], m[0] * c[1] + m[1] * c[3],
            m[2] * c[0] + m[3] * c[2], m[2] * c[1] + m[3] * c[3],
            m[4] * c[0] + m[5] * c[2] + c[4], m[4] * c[1] + m[5] * c[3] + c[5])


def ap(c, x, y):
    return c[0] * x + c[2] * y + c[4], c[1] * x + c[3] * y + c[5]


def load(path):
    data = open(path, "rb").read()
    objs = {int(m.group(1)): m.group(3) for m in re.finditer(rb"(\d+) (\d+) obj(.*?)endobj", data, re.S)}
    for num in [n for n, b in objs.items() if re.search(rb"/Type\s*/ObjStm", b[:b.find(b"stream")] if b"stream" in b else b"")]:
        head, raw = stream(objs, num)                # PDF 1.5 object streams: "num offset" pairs, then the objects
        n, first = int(re.search(rb"/N (\d+)", head).group(1)), int(re.search(rb"/First (\d+)", head).group(1))
        index = [int(v) for v in raw[:first].split()]
        for i in range(n):
            end = index[2 * i + 3] if i + 1 < n else len(raw) - first
            objs.setdefault(index[2 * i], b"\n" + raw[first + index[2 * i + 1]:first + end] + b"\n")
    return objs


def stream(objs, num):
    """(dictionary bytes, decoded stream bytes). Handles FlateDecode and ASCII85Decode."""
    body = objs[num]
    s = body.find(b"stream")
    head = body[:s]
    raw = body[s + 6:]
    raw = raw[2:] if raw[:2] == b"\r\n" else raw[1:]
    m = re.search(rb"/Length (\d+)(?!\d| \d+ R)", head)       # not an indirect "/Length 12 0 R" (nor its first digit)
    raw = raw[:int(m.group(1))] if m else raw[:raw.rfind(b"endstream")]
    f = re.search(rb"/Filter\s*(\[[^\]]*\]|/\w+)", head)
    for name in re.findall(rb"/(\w+)", f.group(1)) if f else []:
        if name == b"FlateDecode":
            raw = zlib.decompress(raw)
        elif name == b"ASCII85Decode":
            raw = base64.a85decode(b"<~" + raw.strip().removesuffix(b"~>") + b"~>", adobe=True)
        else:
            break                                   # e.g. DCTDecode: leave the image data encoded
    return head, raw


def page(objs):
    """(page dictionary, concatenated content bytes). Content streams may split mid-token: join with nothing."""
    pg = next(b for b in objs.values() if re.search(rb"/Type\s*/Page\b(?!s)", b))
    c = re.search(rb"/Contents\s*(?:\[(.*?)\]|(\d+) 0 R)", pg, re.S)
    nums = [int(n) for n in re.findall(rb"(\d+) 0 R", c.group(1))] if c.group(1) is not None else [int(c.group(2))]
    for key in (rb"Resources", rb"Font", rb"Properties", rb"XObject"):      # resources kept in separate objects
        m = re.search(rb"/" + key + rb"\s+(\d+) 0 R", pg)
        if m:
            pg += b"\n/" + key + b" " + objs[int(m.group(1))]
    return pg, b"".join(stream(objs, n)[1] for n in nums)


def refs(pg, pattern):
    return {k.decode(): int(v) for k, v in re.findall(rb"/(" + pattern + rb") (\d+) 0 R", pg)}


def cmap(objs, font_num):
    m = re.search(rb"/ToUnicode (\d+) 0 R", objs[font_num])
    out = {}
    if not m:
        return out
    txt = stream(objs, int(m.group(1)))[1]
    for blk in re.findall(rb"beginbfchar(.*?)endbfchar", txt, re.S):
        for a, b in re.findall(rb"<(\w+)>\s*<(\w+)>", blk):
            out[int(a, 16)] = bytes.fromhex(b.decode()).decode("utf-16-be")
    for blk in re.findall(rb"beginbfrange(.*?)endbfrange", txt, re.S):
        for a, b, c in re.findall(rb"<(\w+)>\s*<(\w+)>\s*<(\w+)>", blk):
            for i in range(int(a, 16), int(b, 16) + 1):
                out[i] = chr(int(c, 16) + i - int(a, 16))
    return out


def parse(objs, pg, data):
    """One pass over the content. Returns
    strokes [(points, width, curved, layer name)], texts [(string, x, y, (dx, dy), size)], images [(xobject name, ctm)]."""
    named = {k: v for k, v in refs(pg, rb"[A-Za-z][\w.+-]*").items() if v in objs}
    cmaps = {k: cmap(objs, v) for k, v in named.items() if re.search(rb"/Type\s*/Font\b", objs[v])}
    names = {k: re.search(rb"/Name\s*\((.*?)\)", objs[v]).group(1).decode("latin1") for k, v in named.items()
             if re.search(rb"/Type\s*/OCG\b", objs[v]) and re.search(rb"/Name\s*\(", objs[v])}
    wide = {k for k, v in named.items() if b"/Type0" in objs[v]}       # composite fonts: 2-byte codes
    layer = None

    def decode(tok):                                 # one string operand -> text
        cm = cmaps.get(font) or {}
        if tok[:1] == b"<":
            h = re.sub(rb"\s", b"", tok[1:-1]).decode()
            step = 4 if font in wide else 2
            return "".join(cm.get(int(h[i:i + step], 16), "?" if cm else chr(int(h[i:i + step], 16))) for i in range(0, len(h) - step + 1, step))
        raw = re.sub(rb"\\([nrtbf()\\])", lambda m: {b"n": b"\n", b"r": b"\r", b"t": b"\t", b"b": b"\b", b"f": b"\f"}.get(m.group(1), m.group(1)), tok[1:-1])
        return "".join(cm.get(b, chr(b)) for b in raw)
    strokes, texts, images = [], [], []
    gs = {"ctm": ID, "w": 1.0}
    stack, ops, sub, cur, start, curved = [], [], [], None, None, set()
    font, size, tm, tlm = None, 1.0, ID, ID
    for t in TOK.findall(data):
        c = t[:1]
        if c in b"0123456789+-.":
            ops.append(float(t)); continue
        if c in b"/<([":
            ops.append(t); continue
        if c == b"]":
            continue
        op = t.decode()
        if op == "q":
            stack.append(dict(gs))
        elif op == "Q" and stack:
            gs = stack.pop()
        elif op == "cm":
            gs["ctm"] = mul(tuple(ops[-6:]), gs["ctm"])
        elif op == "w":
            gs["w"] = ops[-1]
        elif op == "m":
            cur = [ap(gs["ctm"], *ops[-2:])]; sub.append(cur); start = ops[-2:]
        elif op == "l" and cur is not None:
            cur.append(ap(gs["ctm"], *ops[-2:])); start = ops[-2:]
        elif op == "re":
            x, y, w, h = ops[-4:]
            cur = [ap(gs["ctm"], *p) for p in ((x, y), (x + w, y), (x + w, y + h), (x, y + h), (x, y))]
            sub.append(cur)
        elif op in ("c", "v", "y") and cur is not None:
            x0, y0 = start
            if op == "c":
                x1, y1, x2, y2, x3, y3 = ops[-6:]
            elif op == "v":
                x1, y1 = x0, y0; x2, y2, x3, y3 = ops[-4:]
            else:
                x1, y1, x3, y3 = ops[-4:]; x2, y2 = x3, y3
            curved.add(id(cur))
            for i in range(1, 9):
                s = i / 8; r = 1 - s
                cur.append(ap(gs["ctm"], r**3 * x0 + 3 * r * r * s * x1 + 3 * r * s * s * x2 + s**3 * x3,
                              r**3 * y0 + 3 * r * r * s * y1 + 3 * r * s * s * y2 + s**3 * y3))
            start = [x3, y3]
        elif op == "h" and cur:
            cur.append(cur[0])
        elif op in ("S", "s", "b", "f", "B", "f*", "B*", "b*"):
            k = abs(gs["ctm"][0] * gs["ctm"][3] - gs["ctm"][1] * gs["ctm"][2]) ** 0.5
            strokes += [(p, gs["w"] * k, id(p) in curved, layer) for p in sub if len(p) > 1]
            sub, cur = [], None
        elif op == "n":
            sub, cur = [], None
        elif op == "BDC":
            layer = names.get(ops[-1][1:].decode("latin1"), layer) if ops and ops[-1][:1] == b"/" else layer
        elif op == "EMC":
            layer = None
        elif op == "BT":
            tm = tlm = ID
        elif op == "Tf":
            font, size = ops[-2][1:].decode(), ops[-1]
        elif op == "Tm":
            tm = tlm = tuple(ops[-6:])
        elif op in ("Td", "TD"):
            tm = tlm = mul((1, 0, 0, 1, ops[-2], ops[-1]), tlm)
        elif op in ("Tj", "TJ", "'") and ops:
            s = "".join(decode(o) for o in ops if isinstance(o, bytes) and o[:1] in b"<(")
            m = mul(tm, gs["ctm"])
            texts.append((s, m[4], m[5], (m[0], m[1]), size * (m[0] ** 2 + m[1] ** 2) ** 0.5))
        elif op == "Do":
            images.append((ops[-1][1:].decode(), gs["ctm"]))
        ops = []
    return strokes, texts, images


def annots(objs):
    """AutoCAD SHX-text annotations: [(text, (x0, y0, x1, y1))] in page points."""
    out = []
    for b in objs.values():
        if b"AutoCAD SHX Text" not in b:
            continue
        m = re.search(rb"/Contents\s*\(((?:\\.|[^\\)])*)\)", b, re.S)
        r = re.search(rb"/Rect\s*\[([^\]]+)\]", b)
        if m and r:
            v = [float(x) for x in r.group(1).split()]
            out.append((re.sub(rb"\\(.)", rb"\1", m.group(1)).decode("latin1"),
                        (min(v[0], v[2]), min(v[1], v[3]), max(v[0], v[2]), max(v[1], v[3]))))
    return out
