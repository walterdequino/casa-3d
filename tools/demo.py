"""Build the anonymous demo viewer (demo.html) for the service page: the same viewer as index.html minus personal data.

Usage: python -I tools/demo.py [data.json] [three.bundle.js] [out.html]
Defaults: tools/out/exp_data.json, tools/lib/three.bundle.js, demo.html at the repo root.
Runs build.py into a temp file, applies SANITIZE to the page (app code, styles and the embedded plan data; the three.js
bundle never matches), drops the surroundings from the plan data (site.around: the aerial photo and the neighbours' houses
and trees traced on it; without it the viewer paints a plain hillside and two straight streets, so the neighbourhood
cannot be recognised), fails if anything in FORBIDDEN survives and, only when it writes the repo's demo.html, makes the
missing WebP (renders.py) and copies the office renders under neutral names.
When a new personal string shows up (names, plan or lot numbers, suppliers, the town), add it to both lists.
build.py already drops the // comments of the viewer's JS, so the rules only need to cover code, texts and data.
The demo also names no province, utility, local rule, altitude, household routine or product brand: those go through the
tolerant ("re?") rules, written to catch strings added later, and anything they miss fails the FORBIDDEN check.
The owner's purchase status and work-in-progress notes go too ("presupuesto", "nada comprado todavía", "pendientes de
recalcular": the demo says "equipo previsto"), and so does the recommendation about the stale solar tables.
Plan data: no absolute altitude (site.datum dropped, site.floor = 0: heights stay relative to the floor) and, of the survey
points, only the street-axis one the sanitary check reads (street_point).
The gallery descriptions are cut to one line (short_desc) and the menu subtitle says "Casa de ejemplo".
The page says it is the demo through the config metas of shell.html: casa-id "demo", casa-demo "1", casa-start "real".
renders/render-cochera-demo.jpg / render-cochera-2-demo.jpg are committed copies of the garage renders with the house
number painted out (made once by hand; regenerate them if those renders change).
"""
import filecmp, glob, json, math, os, re, shutil, subprocess, sys, tempfile

TOOLS = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(TOOLS)
RENDERS = os.path.join(ROOT, "renders")
sys.path.insert(0, TOOLS)                        # -I leaves the script's folder out of sys.path
import renders                                   # noqa: E402  WebP copies of the gallery JPGs

# (old, new) plain replacements, in order (longer strings first); ('re', pattern, new) for regexes;
# ('re?', pattern, new) for tolerant regexes that may match nothing today (the engineering panels change often)
meta = lambda name, value: ("re", r'(<meta\b(?=[^>]*\bname="%s")[^>]*\bcontent=")[^"]*"' % name, r'\g<1>%s"' % value)   # either attribute order
SANITIZE = [
    # config contract of shell.html <head>
    meta("casa-id", "demo"), meta("casa-demo", "1"), meta("casa-start", "real"),
    ("<title>Casa 3D</title>", "<title>Demo · Visor 3D de tu casa</title>"),   # what a link preview reads (01-core.js sets the same at run time)
    # approved plan / file numbers and the lot
    ("Exp. 721 aprobado · Villa Carlos Paz", "Casa de ejemplo · plano municipal aprobado"),
    ("(Exp. 721 aprobado y Plano 92)", "(plano municipal aprobado)"),
    ("Exp. 721 y Plano 92", "Plano aprobado"),
    ("(Exp. 721)", "(plano aprobado)"),
    ("Exp. 721", "Plano aprobado"),
    ("(Plano 92)", "(plano de obra)"),
    ("Plano 92", "plano de obra"),
    ("según expediente municipal aprobado", "según plano municipal aprobado"),
    ("Lote 1.949,11 m² con relieve", "Lote con relieve"),
    (" y mosaico satelital calzado", ""),                    # the demo has no aerial photo (AROUND below)
    ('"area":1949.11', '"area":null'),                       # plan data: site.area (unused by the viewer)
    # where it is: no town, sun coordinates to 1 decimal (plenty for the sun, ~10 km on the map)
    ("Sol · Villa Carlos Paz", "Sol"),
    ("Recorrido Solar · Córdoba", "Recorrido Solar"),
    ("Código de Edificación de Villa Carlos Paz", "Código de Edificación municipal"),
    (" · aviso a infoagua@villacarlospaz.gov.ar", " · aviso previo al municipio"),
    ("LAT = -31.424 *", "LAT = -31.4 *"),
    ("LON = -64.498,", "LON = -64.5,"),
    # people: the two offices
    ("Oficina Daniela (Of. 1)", "Oficina 1"),
    ("Oficina 1 (Daniela)", "Oficina 1"),
    ("OFICINA 1 (DANIELA)", "OFICINA 1"),
    ("Escritorio Daniela", "Escritorio Oficina 1"),
    ("Oficina Daniela", "Oficina 1"),
    ("Of. Daniela", "Of. 1"),
    ("Escritorio Walter", "Escritorio Oficina 2"),
    ("Oficina Walter", "Oficina 2"),
    ("Of. Walter", "Of. 2"),
    ("render-oficina-walter", "render-oficina-2"),           # files copied below
    # house number, parcel, car plate
    ("fillText('283'", "fillText(''"),
    ("fillText('PARC. 003'", "fillText(''"),
    ("fillText('AF 308 OB'", "fillText(''"),
    ('placa dirección LED "283".', "placa de numeración LED."),
    ('+ Peugeot 3008 Ocean Blue + placa "283"', "+ SUV compacto + placa de numeración"),
    ("Peugeot 3008 (Ocean Blue)", "SUV compacto (azul)"),
    ("+ Peugeot 3008 Ocean Blue", "+ SUV compacto"),
    ("re?", r"\boceanBlue\b", "carPaint"),                     # the paint's variable name in 24-barrio-car.js
    # the car's card: no exact sizes of the model (they name it), rounded ones
    ("re?", r"'Largo: [^']*', 'Altura total con barras: [^']*', ", ""),
    ("re?", r"w: 1\.841, h: 1\.624, d: 4\.447, y0: 0, y1: 1\.624", "w: 1.8, h: 1.6, d: 4.4, y0: 0, y1: 1.6"),
    ("re?", r" \(exact [\d.]+ x [\d.]+ x [\d.]+ m, WB [\d.]+ m\)", ""),
    ("'render-cochera.jpg'", "'render-cochera-demo.jpg'"),
    ("'render-cochera-2.jpg'", "'render-cochera-2-demo.jpg'"),
    # builder and supplier
    ("(coordinar con Abest)", "(coordinar con el proveedor de aberturas)"),
    # province, utility and local rules (specific wordings first, then whatever else names them)
    ("re?", r"registro Ley\s*N?°?\s*10[.,]?281", "registro según la normativa eléctrica local"),
    ("re?", r"(?i)\bley\s*n?°?\s*10[.,]?281(?: de C[oó]rdoba)?", "la normativa eléctrica local"),
    ("re?", r"Ley 27\.424 / Ley\s*10[.,]?604", "Ley 27.424 y la adhesión provincial"),
    ("re?", r"(?i)\bley\s*n?°?\s*10[.,]?604", "la adhesión provincial"),
    ("re?", r"Código de Edificación VCP", "Código de Edificación municipal"),
    ("re?", r"Código de VCP", "Código municipal"),
    ("re?", r"\bVCP\b", "municipal"),
    ("re?", r"Pilar de Luz EPEC", "Pilar de Luz"),
    ("re?", r"(trámite|medidor) EPEC", r"\1 de la distribuidora"),
    ("re?", r"\bEPEC\b", "la distribuidora"),
    ("re?", r"(?i)\bobras privadas\b", "el municipio"),
    ("re?", r"\s*\(prestador cloacal desde \d\d/\d{4}\)", ""),
    ("re?", r"\b05/2025\b", "hace poco"),
    ("re?", r"(?:de )?Córdoba Aero", "de la estación meteorológica más cercana"),
    ("re?", r" de las sierras de Córdoba", ""),
    ("re?", r"(?i)\bsierras de c[oó]rdoba", "sierras"),
    ("re?", r"lluvia de diseño de Córdoba", "lluvia de diseño local"),
    ("re?", r" (?:de|en) Córdoba\b", ""),
    ("re?", r"(?i)\bc[oó]rdob(?:a|es[ae]s?)\b ?", ""),             # the rest: adjectives in code comments
    # altitude: no absolute levels (heights stay relative to the floor)
    ("re?", r"\s*\(\$\{abs\((?:[^()]|\([^()]*\))*\)\} m s\.n\.m\.\)", ""),
    ("re?", r" · NPT = ' \+ abs\(0\) \+ ' m s\.n\.m\. \(estimado del corte a-a\)'", "'"),
    ("re?", r"(?<![\w.,+/])661 ?m\b", "the site's altitude"),
    ("re?", r"~650 m\b", "the site's altitude"),                   # 33c-solar.js: clear-sky gain
    # household routine
    ("re?", r"\d+ personas con teletrabajo", "perfil de uso de ejemplo"),
    ("re?", r"quincho abierto s[áa]bados y domingos[^;·.']*", "quincho con un perfil de uso de ejemplo"),
    ("re?", r"(?i)\bteletrabajo\b", "uso de ejemplo"),
    # brands and models: the generic name of each thing
    ("re?", r" · Deye S[UE][\w.~-]*(?: Pro)?", ""),
    ("re?", r" \((?:ej\. )?(?:Deye|Jinko)[^()]*\)", ""),
    ("re?", r"manual Deye(?: S[UEG][\w.~-]*)?", "manual del fabricante"),
    ("re?", r"the Deye manual", "the inverter manual"),
    ("re?", r"este Deye\b", "este inversor"),
    ("re?", r"Inversor híbrido Deye\b", "Inversor híbrido"),
    ("re?", r"(?i)\bdeye\b(?: S[UEG][\w.~-]*)?", "inversor híbrido"),
    ("re?", r"(?i)\bjinko(?:solar)?\b(?: JKM[\w-]*)?", "panel"),
    ("re?", r"(?i)(?:https?://)?(?:www\.)?(?:ariston\.com|flowing\.com\.ar)[\w./-]*", "web del fabricante"),
    ("re?", r"(?i)\bariston velis pro (\d+)", r"de \1 L"),   # the names follow "termotanque (eléctrico)" / "caldera (eléctrica)"
    ("re?", r"(?i)[\w-]*\bvelis\b(?:[ -]pro)?[\w-]*", "termotanque eléctrico"),
    ("re?", r"(?i)\bariston\b", "termotanque eléctrico"),
    ("re?", r"Flowing Advance (\d+ kW)", r"de \1"),
    ("re?", r'Flowing "Manual de instalación ADVANCE SC / DS"', "the boiler's installation manual"),
    ("re?", r"(?i)\bflowing\b(?: advance)?", "caldera eléctrica"),
    ("re?", r"(?i)\bpedrollo\b(?: PKm ?\d+)?", "bomba periférica típica"),
    ("re?", r"(?i)\basua\b", "central de zonas"),
    ("re?", r"(?i)\bdimar\b", "termostato"),
    ("re?", r"Grundfos UPS 15-60 pump", "circulator pump"),
    ("re?", r" \(Awaduct o similar\)", ""),
    ("re?", r"(?:https?://)?(?:www\.)?luzdesing\.com\.ar[\w./-]*(?: \(LDV34400-N\))?", "web del vendedor"),
    ("re?", r"Luz Desing LDV34400-N [«\"]Alisio[»\"] negro", "Ventilador DC negro"),
    ("re?", r"respuesta de Luz Desing en su tienda", "respuesta del vendedor"),
    ("re?", r"(?i)\bluz desing\b", "el vendedor"),
    ("re?", r" \(LG C4\)", ""),
    ("re?", r" ?\bLG C4\b ?", ""),
    ("re?", r"\bApple TV\b", "reproductor multimedia"),
    ("re?", r"(?i)\bplaystation 5 \(PS5\)", "Consola de videojuegos"),
    ("re?", r"Consola PlayStation 5", "Consola de videojuegos"),
    ("re?", r"(?i)\bplaystation 5\b|\bPS5\b", "consola"),
    ("re?", r" ?\bDualSense\b", ""),
    ("re?", r"EN 673: Saint-Gobain Climalit, VASA", "EN 673, manufacturer data"),
    ("re?", r"\(4/12/4, Climalit\) / 0\.70 \(6/12/6, VASA\)", "(4/12/4) / 0.70 (6/12/6)"),
    ("re?", r"REHAU Euro-Design Slide; Tecnoperfiles Jumbo, ", "typical sliding PVC profiles; "),
    ("re?", r"ESTIMATED \(REHAU\)", "ESTIMATED"),
    ("re?", r"\(Isover(\s*//\s*)Rolac Plata, EPD S-P-\d+\)", r"(manufacturer\1EPD)"),
    ("re?", r"(?i)\s*\b(?:tipo )?rotoplas\b", ""),             # plan text painted on the floor: "Tanque de Agua Tipo …"
    ("re?", r"(?i)\bacqua system\b", "manufacturer"),
    ("re?", r"(?i)\bpresscontrol\b", "control de presión"),
    ("re?", r" \(tipo Rowa Tango\)", ""),
    ("re?", r"(?i)\browa\b(?: tango)?", "presurizadora"),
    ("re?", r" \(tipo CHIKO\)", ""),
    ("re?", r" ?\bCHNT/Eastron\b", ""),
    ("re?", r"(?i)\b(?:chnt|chint|eastron)\b", "medidor"),
    ("re?", r" Dolby Atmos\b", ""),
    ("re?", r"(?i)\bdolby\b(?: atmos)?", ""),
    ("re?", r"\b(w?)[Pp]s5(G|Unit|BlueLed|CoreMat|WhiteMat)\b", r"\1Game\2"),   # variable names of the games console
    ("re?", r"its brochure FOLLETO-CALDERA-ELECTRICA-ADVANCE\.pdf", "its brochure"),
    ("re?", r"Detroit/Los Angeles ", ""),                          # the car's wheel and badge names
    ("re?", r"(?i)\blion\b ?", ""),
    ("re?", r"Dominguez, Kleissl & Luvall 2011, Solar Energy 85: 2244-2255", "a published field study"),
    ("re?", r" por CiDi\b", ""),                                   # the province's online service
    ("re?", r"en el área AySA", "en algunas áreas de servicio"),     # a utility
    ("re?", r" \(Reglamento de Comercialización[^()]*\)", " (según su reglamento de suministro)"),
    ("re?", r"(?i)\breglamento de comercialización\b(?: §[\d.]+)?", "reglamento de la distribuidora"),
    # the owner's purchase status and internal to-do notes: the demo shows "equipo previsto" and plain assumptions
    ("re", r"\s*if \(SO\.stale\) add\([^;]*;", ""),               # 33g-recs.js: no recommendation about the stale solar tables
    ("re?", r"calculadas con el supuesto anterior \(([^()]*)\), pendientes de recalcular", r"calculadas con otro equipo (\1)"),
    ("re?", r"Supuesto anterior \(el de las tablas\)", "Supuesto de las tablas"),
    ("re?", r"\(en las tablas, supuesto anterior\)", "(en las tablas)"),
    ("re?", r"(?i)\bel supuesto anterior\b", "otro equipo"),
    ("re?", r"(?i)\bsupuesto anterior\b", "otro supuesto"),
    ("re?", r"(?i),? pendientes? de recalcular", ""),
    ("re?", r"el termotanque nuevo\b", "el termotanque previsto"),
    ("re?", r'QUOTED by the installer \(nothing bought yet: "[^"]*"\)', "planned"),
    ("re?", r"(?i)\s*\(?nothing bought yet\)?", ""),
    ("re?", r"presupuestad[oa]s?, nada comprado todavía", "equipo previsto"),
    ("re?", r"(?i)\bnada comprado todavía[,;]? ?", ""),
    ("re?", r"El presupuesto dice «s/cal\.»: se\b", "Se"),
    ("re?", r"(?i)\bel presupuesto dice «s/cal\.»: ", ""),
    ("re?", r"Control del presupuesto:", "Control previsto:"),
    ("re?", r"Equipos del presupuesto(?: del instalador)?", "Equipos previstos"),
    ("re?", r"\blos del presupuesto(?: del instalador)?", "los equipos previstos"),
    ("re?", r"Hoy el presupuesto\b", "El equipo previsto"),
    ("re?", r"\bPresupuestad[oa]s?(?=, a confirmar)", "Equipo previsto"),   # a card that starts with it
    ("re?", r"\bpresupuestad[oa]s?(?=, a confirmar)", "equipo previsto"),
    ("re?", r"(?i)\bpresupuestad([oa]s?)\b", r"previst\1"),
    ("re?", r"\b(El|el|del) presupuesto(?: del instalador)?\b", r"\1 equipo previsto"),
    ("re?", r"(?i)\bpresupuestos?\b", "equipo previsto"),
    # plan data: no absolute altitude (33b-agua.js adds site.floor to its levels; those texts are cut above)
    ("re", r',"datum":-?[\d.]+', ""),
    ("re", r'("floor":)-?\d[\d.]*', r"\g<1>0"),
]
# Case-insensitive; numbers only when standalone (not inside a coordinate like 12.283 or a decimal like 283,5; a full stop
# or comma right after still counts)
FORBIDDEN = [r"walter", r"daniela", r"\bdani\b", r"dequino", r"marcsuar", r"abest", r"af ?308", r"1[.,]?949[.,]11",
             r"expediente", r"exp\. ?\d", r"plano 92", r"(?<![\w.,])(?:721|283|003)(?!\w|[.,]\d)", r"kit elegido",
             r"S-1157", r"render-oficina-walter", r"'render-cochera(?:-2)?\.jpg'",
             r"peugeot", r"ocean ?blue", r"muchtek", r"sketchframer", r"14/11/20\d\d", r"growatt",
             r"carlos ?paz", r"infoagua", r"(?<![\d.])31[.,]424", r"(?<![\d.])64[.,]498", r"-31\.42, -64\.50",
             # province, utility, local rules, altitude, household routine, brands (\b: the page embeds base64 textures)
             r"\bVCP\b", r"\bV\.\s?C\.\s?P\b", r"\bcba\.", r"c[oó]rdob", r"\bEPEC\b", r"(?<![\d.,-])10[.,]281(?!\d)", r"(?<![\d.,-])10[.,]604(?!\d)", r"obras privadas",
             r"(?<![\w.,+/])661 ?m\b", r"(?<![\w.,+/])6[5-9]\d ?m\b", r"s\.\s?n\.\s?m", r"\bmsnm\b", r"05/2025", r"teletrabajo", r"s[áa]bados y domingos",
             r"\bdeye\b", r"SG0\dLP", r"\bjinko", r"JKM\d", r"\bariston\b", r"\bvelis\b", r"\bflowing\b", r"\bpedrollo\b",
             r"\bPKm\b", r"\basua\b", r"\bdimar\b", r"grundfos", r"awaduct", r"luz ?desing", r"LDV\d", r"\balisio\b",
             r"\bLG C4\b", r"\bapple\b", r"playstation", r"\bPS5\b", r"dualsense",
             r"\bclimalit\b", r"\bvasa\b", r"\brehau\b", r"\btecnoperfiles\b", r"\bisover\b", r"saint-gobain", r"rotoplas", r"\bacqua\b",
             r"presscontrol", r"\browa\b", r"\bchiko\b", r"\bchnt\b", r"\bchint\b", r"eastron", r"\bdolby\b", r"folleto-caldera",
             r"\bdetroit\b", r"los angeles", r"\blion\b", r"kleissl", r"luvall", r"\bcidi\b", r"\baysa\b",
             # internal notes, purchase status, the utility's rulebook, absolute altitude in the plan data
             r"presupuest", r"nada comprad", r"nothing bought", r"de recalcular", r"supuesto anterior", r"\.stale\b",
             r"reglamento de comercializaci", r'"datum"', r'"floor":\s*-?[1-9]', r"(?<![\d.,])6[78]\d[.,]\d+ ?m\b"]
SURVEY = r'"survey":\s*(\{[^{}]*\})'                     # site.survey in the plan data (flat: lists of points by label)
AROUND = r',\s*"around":\s*\{[^{}]*\}'                   # site.around in the plan data (flat: lists only, no nested objects)
DESC = r"(desc: ')([^']*)'"                              # gallery entries of 31-gallery.js (the only desc: '…' in the page)
RENDER_FILES = r"renders/(render-[\w-]+\.(?:webp|jpg))"   # fixed names in the page (the no-WebGL notice), besides the gallery list


def short_desc(m):
    """One line under the picture: the room's size and the first thing of the finish; the option is already in the tab."""
    text = re.sub(r"(\([^()·]*) · [^()]*\)", r"\1)", m.group(2), count=1)   # "(19,6 m² · h = 2,60 m)" -> "(19,6 m²)"
    size, _, rest = text.partition(" · ")
    what = re.split(r" \+ |, | y | con | · | \(", rest.partition(": ")[2])[0] if ": " in rest else ""
    return "%s%s'" % (m.group(1), size + (" · " + what if what else ""))


def street_point(m):
    """Of the surveyor's points only the one the viewer reads: the street-axis point closest to the front (33b-agua.js,
    summaryRows: fx0, fz0), so the sanitary check gives the same result without the street's curve or the other marks."""
    front = [p for p in json.loads(m.group(1)).get("eje calle", []) if p[1] > 0]
    near = min(front, key=lambda p: math.hypot(p[0] - 8.31, p[1] - 29.0), default=None)
    return '"survey":' + json.dumps({"eje calle": [near]} if near else {}, separators=(",", ":"))


def main(argv):
    data = argv[0] if len(argv) > 0 else os.path.join(TOOLS, "out", "exp_data.json")
    three = argv[1] if len(argv) > 1 else os.path.join(TOOLS, "lib", "three.bundle.js")
    site_demo = os.path.join(renders.SITE, "demo.html")
    out = argv[2] if len(argv) > 2 else site_demo
    with tempfile.TemporaryDirectory() as tmp:
        raw = os.path.join(tmp, "raw.html")
        subprocess.run([sys.executable, "-I", os.path.join(TOOLS, "build.py"), data, three, raw], check=True, stdout=subprocess.DEVNULL)
        html = open(raw, encoding="utf-8").read()
    lib = open(three, encoding="utf-8").read()
    assert lib in html, "three.js bundle not found verbatim in the page"
    head, tail = html.split(lib)                               # the third-party bundle is never touched
    for rule in SANITIZE:
        if rule[0] in ("re", "re?"):
            (head, a), (tail, b) = re.subn(rule[1], rule[2], head), re.subn(rule[1], rule[2], tail)
            n = a + b
        else:
            n = head.count(rule[0]) + tail.count(rule[0])
            head, tail = head.replace(rule[0], rule[1]), tail.replace(rule[0], rule[1])
        assert n or rule[0] == "re?", "SANITIZE rule matches nothing (the source changed?): %r" % (rule[1] if rule[0] == "re" else rule[0])
    tail, n = re.subn(DESC, short_desc, tail)
    assert n > 20, "gallery descriptions not found (31-gallery.js changed?): %d" % n
    html = head + lib + tail
    # The privacy checks are explicit, not asserts: `python -O` must not skip them
    html, n = re.subn(AROUND, "", html)
    if n != 1 or "data:image/" in html:                     # the aerial photo is the page's only embedded image
        sys.exit("expected exactly one site.around with the aerial photo, found %d" % n)
    html, n = re.subn(SURVEY, street_point, html)
    assert n == 1, "expected exactly one site.survey in the plan data, found %d" % n
    page = html.replace(lib, "")                             # check everything except the third-party bundle
    left = [(p, m.group(0), page[max(0, m.start() - 40):m.end() + 40]) for p in FORBIDDEN for m in re.finditer(p, page, re.I)]
    if left:
        sys.exit("%d forbidden strings left in the demo:\n" % len(left) + "\n".join("%s -> %r in ...%s..." % x for x in left))
    # renders/ is only touched for the repo's own demo.html (check.py builds its copy elsewhere): missing WebP, and the
    # office renders under neutral names when absent or different
    own = os.path.normcase(os.path.abspath(out)) == os.path.normcase(os.path.abspath(site_demo))
    if own:
        renders.main()
        for f in glob.glob(os.path.join(RENDERS, "render-oficina-walter*")):
            dst = f.replace("render-oficina-walter", "render-oficina-2")
            if not os.path.isfile(dst) or not filecmp.cmp(f, dst, shallow=False):
                shutil.copy2(f, dst)
    gallery = [n for f in re.findall(r"'(render-[\w-]+)\.jpg'", html) for n in [f + ".jpg"] + ["%s-%d.webp" % (f, w) for w in renders.WIDTHS]]
    for name in gallery + re.findall(RENDER_FILES, html):
        assert os.path.exists(os.path.join(RENDERS, name)), "file missing in renders/: " + name
    if own:                                         # the demo site serves its own copy of the images the demo shows
        os.makedirs(os.path.join(renders.SITE, "renders"), exist_ok=True)
        for name in {n for n in gallery if n.endswith(".webp")} | set(re.findall(RENDER_FILES, html)):
            dst = os.path.join(renders.SITE, "renders", name)
            if not os.path.isfile(dst) or not filecmp.cmp(os.path.join(RENDERS, name), dst, shallow=False):
                shutil.copy2(os.path.join(RENDERS, name), dst)
    open(out, "w", encoding="utf-8", newline="\n").write(html)
    print("wrote", out, len(html.encode("utf-8")), "bytes,", len(SANITIZE), "rules, 0 personal strings left")


if __name__ == "__main__":
    main(sys.argv[1:])
