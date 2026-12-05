"""Todo el pipeline en orden: modelo y entorno (si están las fuentes) -> renders WebP -> index.html -> demo.html -> chequeo
-> números de servicio.html.

Uso:
  python -I tools/build_all.py                     todo
  python -I tools/build_all.py --skip check        sin algún paso: model, renders, build, demo, check, servicio (separados por coma)
model.py y entorno.py solo corren si en fuentes/ (privada, fuera del repo) están el plano municipal (exp*.pdf), el plano
general (*PLANO GENERAL*.pdf), el relevamiento (*FD.pdf) y entorno.json; el DXF 3D del agrimensor (*.dxf) es opcional.
Sin esos archivos se usa el tools/out/exp_data.json que ya exista.
El último paso copia a servicio.html los números que midió el chequeo (tools/out/check/summary.json, que sale de
window.__casaSummary() del visor): cada <data data-n="clave"> de la página recibe el valor de esa clave.
Se detiene en el primer paso que falla; si lo único que falla es el chequeo, termina igual y sale con código 1.
"""
import glob, json, os, re, subprocess, sys

TOOLS = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(TOOLS)
DATA = os.path.join(TOOLS, "out", "exp_data.json")
THREE = os.path.join(TOOLS, "lib", "three.bundle.js")
STEPS = ["model", "renders", "build", "demo", "check", "servicio"]


def py(script, *args):
    print("\n== %s %s" % (script, " ".join(os.path.relpath(a, ROOT) if os.path.isabs(a) else a for a in args)), flush=True)
    return subprocess.run([sys.executable, "-I", os.path.join(TOOLS, script), *args]).returncode


def sources():
    """model.py / entorno.py arguments from fuentes/, or None when something is missing."""
    one = lambda pat: (glob.glob(os.path.join(ROOT, "fuentes", pat)) + [None])[0]
    exp, general, survey, around = one("exp*.pdf"), one("*PLANO GENERAL*.pdf"), one("*FD.pdf"), one("entorno.json")
    if not all((exp, general, survey, around)):
        return None
    return [exp, DATA, general, survey] + [f for f in [one("*.dxf")] if f], [DATA, around]


def servicio(summary_path=os.path.join(os.environ.get("CHECK_OUT") or os.path.join(TOOLS, "out", "check"), "summary.json"), page=os.path.join(ROOT, "servicio.html")):
    """<data data-n="key" ...>old</data> in servicio.html <- summary[key]. Returns the number of problems."""
    if not os.path.isfile(summary_path):
        print("servicio: no hay %s (el visor no expone __casaSummary o no corrió el chequeo): números sin tocar" % summary_path)
        return 0
    nums, missing = json.load(open(summary_path, encoding="utf-8")), []
    html = open(page, encoding="utf-8", newline="").read()

    def put(m):
        v = nums.get(m.group(1))
        if not isinstance(v, (int, float)) or isinstance(v, bool):
            missing.append(m.group(1))
            return m.group(0)
        text = ("%g" % v).replace(".", ",")
        return '<data data-n="%s" value="%g">%s</data>' % (m.group(1), v, text)

    new, n = re.subn(r'<data data-n="([^"]+)"[^>]*>[^<]*</data>', put, html)
    if new != html:
        open(page, "w", encoding="utf-8", newline="").write(new)
    print("servicio: %d números revisados, %s" % (n, "todos al día" if new == html else "página actualizada"))
    for k in missing:
        print("  ERROR: la clave %r no está en el resumen" % k)
    return len(missing)


def main(argv):
    sys.stdout.reconfigure(encoding="utf-8")
    if "-h" in argv or "--help" in argv:
        print(__doc__)
        return 0
    skip = argv[argv.index("--skip") + 1].split(",") if "--skip" in argv else []
    assert set(skip) <= set(STEPS), "pasos desconocidos en --skip: %s (hay: %s)" % (skip, ", ".join(STEPS))
    src = sources()
    if "model" not in skip:
        if not src:
            print("== model/entorno: faltan fuentes en fuentes/, sigo con el exp_data.json existente")
        elif py("model.py", *src[0]) or py("entorno.py", *src[1]):
            return 2
    if not os.path.isfile(DATA):
        print("ERROR: falta tools/out/exp_data.json y no hay fuentes para generarlo")
        return 2
    if "renders" not in skip and py("renders.py"):
        return 2
    if "build" not in skip and py("build.py", DATA, THREE, os.path.join(ROOT, "index.html")):
        return 2
    if "demo" not in skip and py("demo.py"):
        return 2
    bad = 0 if "check" in skip else py("check.py")
    if bad > 1:
        return 2
    if "servicio" not in skip:
        bad += servicio()
    print("\nListo%s" % (", con problemas en el chequeo o en los números (ver arriba)" if bad else ": todo OK"))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
