"""Build the anonymous demo viewer (demo.html) for the service page: the same viewer as index.html minus personal data.

Usage: python -I tools/demo.py [data.json] [three.bundle.js] [out.html]
Defaults: tools/out/exp_data.json, tools/lib/three.bundle.js, demo.html at the repo root.
Runs build.py into a temp file, applies SANITIZE to the page (app code, styles and the embedded plan data; the three.js
bundle never matches), blurs the aerial photo embedded in the plan data until the neighbourhood cannot be recognised,
copies the office renders under neutral names and fails if anything in FORBIDDEN survives.
When a new personal string shows up (names, plan or lot numbers, suppliers, prices, the town), add it to both lists.
The page says it is the demo through the config metas of shell.html: casa-id "demo", casa-demo "1", casa-start "real".
renders/render-cochera-demo.jpg / render-cochera-2-demo.jpg are committed copies of the garage renders with the house
number painted out (made once by hand; regenerate them if those renders change).
"""
import base64, glob, io, os, re, shutil, subprocess, sys, tempfile

TOOLS = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(TOOLS)
RENDERS = os.path.join(ROOT, "renders")
sys.path.insert(0, TOOLS)                        # -I leaves the script's folder out of sys.path
import renders                                   # noqa: E402  WebP copies of the gallery JPGs

# (old, new) plain replacements, in order (longer strings first); ('re', pattern, new) for regexes
meta = lambda name, value: ("re", r'(<meta\b(?=[^>]*\bname="%s")[^>]*\bcontent=")[^"]*"' % name, r'\g<1>%s"' % value)   # either attribute order
SANITIZE = [
    # config contract of shell.html <head>
    meta("casa-id", "demo"), meta("casa-demo", "1"), meta("casa-start", "real"),
    # approved plan / file numbers and the lot
    ("Exp. 721 aprobado · Villa Carlos Paz", "Plano municipal aprobado"),
    ("(Exp. 721 aprobado y Plano 92)", "(plano municipal aprobado)"),
    ("Exp. 721 y Plano 92", "Plano aprobado"),
    ("Exp. 721 approved municipal sheet & Plano 92", "the approved municipal plan"),
    ("from Exp. 721 & Plano 92", "from the approved plan"),
    ("según plano aprobado (Exp. 721)", "según plano aprobado"),
    ("(Exp. 721)", "(plano aprobado)"),
    ("Exp. 721", "Plano aprobado"),
    ("(Plano 92)", "(plano de obra)"),
    ("Plano 92", "plano de obra"),
    ("según expediente municipal aprobado", "según plano municipal aprobado"),
    ("Lote 1.949,11 m² con relieve", "Lote con relieve"),
    ('"area":1949.11', '"area":null'),                       # plan data: site.area (unused by the viewer)
    # where it is: no town, sun coordinates to 1 decimal (plenty for the sun, ~10 km on the map)
    ("Sol · Villa Carlos Paz", "Sol · Córdoba"),
    ("Código de Edificación de Villa Carlos Paz", "Código de Edificación municipal"),
    ("(Villa Carlos Paz, Córdoba: 31.424° S, 64.498° W, UTC-3)", "(Córdoba, UTC-3)"),
    ("Villa Carlos Paz", "the town"),                          # the rest are code comments
    ("LAT = -31.424 *", "LAT = -31.4 *"),
    ("LON = -64.498,", "LON = -64.5,"),
    ("(-31.42, -64.50)", "(-31.4, -64.5)"),
    # people: the two offices
    ("Oficina Daniela (Of. 1)", "Oficina 1"),
    ("Oficina Daniela (Oficina 1)", "Oficina 1"),
    ("Oficina 1 (Daniela)", "Oficina 1"),
    ("OFICINA 1 (DANIELA)", "OFICINA 1"),
    ("OFICINA DANIELA / OFICINA 1", "OFICINA 1"),
    ("Escritorio Daniela", "Escritorio Oficina 1"),
    ("Oficina Daniela", "Oficina 1"),
    ("Of. Daniela", "Of. 1"),
    ("OFICINA WALTER (OFICINA 2)", "OFICINA 2"),
    ("OFICINA WALTER (ex Oficina 2 · ", "OFICINA 2 ("),
    ("Escritorio Walter", "Escritorio Oficina 2"),
    ("Oficina Walter", "Oficina 2"),
    ("Of. Walter", "Of. 2"),
    ("model WALTER.skp", "model"),
    ("render-oficina-walter", "render-oficina-2"),           # files copied below
    # house number, parcel, car plate
    ("fillText('283'", "fillText(''"),
    ("fillText('PARC. 003'", "fillText(''"),
    ("fillText('AF 308 OB'", "fillText(''"),
    ('placa dirección LED "283".', "placa de numeración LED."),
    ('+ Peugeot 3008 Ocean Blue + placa "283"', "+ SUV compacto + placa de numeración"),
    ("Peugeot 3008 (Ocean Blue)", "SUV compacto (azul)"),
    ("+ Peugeot 3008 Ocean Blue", "+ SUV compacto"),
    ("re", r"Peugeot 3008(?: SUV)?", "SUV"),                  # the rest are code comments
    ("re", r"\bOcean Blue\b", "blue"),
    ("'render-cochera.jpg'", "'render-cochera-demo.jpg'"),
    ("'render-cochera-2.jpg'", "'render-cochera-2-demo.jpg'"),
    # builder and supplier
    ('(Marcsuar steel frame "obra gris"; Abest quote S-1157)', '(steel frame "obra gris" and window quote)'),
    ("// Abest windows by plan label", "// Windows by plan label"),
    ("(coordinar con Abest)", "(coordinar con el proveedor de aberturas)"),
    # solar: equipment prices
    ("re", r"// Equipment \(seen [^\n]*\n[^\n]*\n(\s*)const COST_B9 = [^;]*;",
     r"// Equipment prices are left out of the demo\n\1const COST_B9 = 0, COST_PANEL = 0, COST_INST = 0;"),
    ("re", r"\n\s*`💲 \$\{money\(Y\.cost - COST_INST\)\}[^`]*`,", ""),
    (", ['Repago', `${fmt(Y.cost / Y.save, 1)} años`]", ""),
    ("re", r"\n\s*'Precios vistos el [^']*',", ""),
]
# Case-insensitive; numbers only when standalone (not inside a coordinate like 12.283)
FORBIDDEN = [r"walter", r"daniela", r"\bdani\b", r"dequino", r"marcsuar", r"abest", r"af ?308", r"1[.,]?949[.,]11",
             r"expediente", r"exp\. ?\d", r"plano 92", r"(?<![\w.,])(?:721|283|003)(?![\w.,])", r"kit elegido",
             r"precios vistos", r"S-1157", r"render-oficina-walter", r"'render-cochera(?:-2)?\.jpg'",
             r"peugeot", r"ocean blue", r"muchtek", r"sketchframer", r"14/11/20\d\d", r"growatt",
             r"carlos paz", r"(?<![\d.])31\.424", r"(?<![\d.])64\.498", r"-31\.42, -64\.50"]
PHOTO = r"data:image/(?:jpeg|png);base64,([A-Za-z0-9+/=]{50000,})"     # the aerial photo in the plan data (site.around.src)


def blur_photo(html):
    """Aerial photo -> colour blobs: 1/40 size, blurred, back to 1/4 size (the viewer stretches it over the same ground)."""
    from PIL import Image, ImageFilter
    hits = re.findall(PHOTO, html)
    assert len(hits) == 1, "expected exactly one embedded aerial photo, found %d" % len(hits)
    im = Image.open(io.BytesIO(base64.b64decode(hits[0]))).convert("RGB")
    w, h = im.size
    small = im.resize((max(1, w // 40), max(1, h // 40)), Image.BOX).filter(ImageFilter.GaussianBlur(1.5))
    buf = io.BytesIO()
    small.resize((w // 4, h // 4), Image.BICUBIC).save(buf, "JPEG", quality=70)
    return html.replace(re.search(PHOTO, html).group(0), "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode())



def main(argv):
    data = argv[0] if len(argv) > 0 else os.path.join(TOOLS, "out", "exp_data.json")
    three = argv[1] if len(argv) > 1 else os.path.join(TOOLS, "lib", "three.bundle.js")
    out = argv[2] if len(argv) > 2 else os.path.join(ROOT, "demo.html")
    with tempfile.TemporaryDirectory() as tmp:
        raw = os.path.join(tmp, "raw.html")
        subprocess.run([sys.executable, "-I", os.path.join(TOOLS, "build.py"), data, three, raw], check=True, stdout=subprocess.DEVNULL)
        html = open(raw, encoding="utf-8").read()
    for rule in SANITIZE:
        if rule[0] == "re":
            html, n = re.subn(rule[1], rule[2], html)
        else:
            n = html.count(rule[0])
            html = html.replace(rule[0], rule[1])
        assert n, "SANITIZE rule matches nothing (the source changed?): %r" % (rule[1] if rule[0] == "re" else rule[0])
    html = blur_photo(html)
    lib = open(three, encoding="utf-8").read()
    assert lib in html, "three.js bundle not found verbatim in the page"
    page = html.replace(lib, "")                               # check everything except the third-party bundle
    left = [(p, m.group(0), page[max(0, m.start() - 40):m.end() + 40]) for p in FORBIDDEN for m in re.finditer(p, page, re.I)]
    assert not left, "personal data left in the demo:\n" + "\n".join("%s -> %r in ...%s..." % x for x in left[:20])
    renders.main()
    for f in glob.glob(os.path.join(RENDERS, "render-oficina-walter*")):
        shutil.copy2(f, f.replace("render-oficina-walter", "render-oficina-2"))   # keeps the date: renders.py compares them
    for f in re.findall(r"'(render-[\w-]+)\.jpg'", html):
        for name in [f + ".jpg"] + ["%s-%d.webp" % (f, w) for w in renders.WIDTHS]:
            assert os.path.exists(os.path.join(RENDERS, name)), "gallery file missing in renders/: " + name
    open(out, "w", encoding="utf-8", newline="\n").write(html)
    print("wrote", out, len(html.encode("utf-8")), "bytes,", len(SANITIZE), "rules, 0 personal strings left")


if __name__ == "__main__":
    main(sys.argv[1:])
