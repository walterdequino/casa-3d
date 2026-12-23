"""Prueba de «Guardar», «Restaurar original» y «Volver a lo guardado» (src/js/01a-nube.js y 34b-guardado.js), como los usa una persona.

Uso: python -I tools/guardado_test.py [casa|demo]
Compila la página en una carpeta temporal y la maneja en Edge/Chrome sin ventana. La planilla de Google es de mentira: vive en el
localStorage de la prueba, así no hace falta internet ni se escribe nada en la de verdad. «Otra PC» = el mismo navegador sin nada guardado.
Sale con 0 si todo está bien; si algo falla, corta ahí y dice qué.
"""
import json, os, subprocess, sys, tempfile

TOOLS = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, TOOLS)                        # -I leaves the script's folder out of sys.path
import check                                     # noqa: E402

# Every request to docs.google.com lands here; __caida: no connection. A fetch of the demo to Google would leave a row too.
SHEET = """(() => {
  const real = window.fetch;
  window.fetch = async (u, o = {}) => {
    if (!String(u).startsWith('https://docs.google.com')) return real(u, o);
    if (localStorage.__caida) throw new TypeError('sin internet (prueba)');
    const rows = JSON.parse(localStorage.__hoja || '[]');
    if (o.method === 'POST') { rows.unshift([...o.body.values()][0]); localStorage.__hoja = JSON.stringify(rows); return new Response(''); }
    return new Response('/*O_o*/\\ngoogle.visualization.Query.setResponse(' + JSON.stringify({ table: { rows: rows.slice(0, 20).map(v => ({ c: [{ v }] })) } }) + ');');
  };
})()"""
STATE = """(() => ({
  aires: [...document.querySelectorAll('.hv-unit')].map(u => [u.querySelector('.hv-fg').value, u.querySelector('.hv-stepper span').textContent, u.querySelector('input').checked,
    [...u.querySelectorAll('.hv-fan button')].findIndex(b => b.classList.contains('on')), u.querySelector('.hv-vane').textContent]),
  consumo: hvacPower.textContent, puertas: [...document.querySelectorAll('#hvacDoors input')].map(c => c.checked), todas: btnDoorsAll.textContent,
  piso: finPiso.value, frentes: finFrente.value, banda: document.querySelector('#redBand [aria-pressed=true]').dataset.band,
  paneles: pvShow.checked, estacion: document.querySelector('.seasons button.on').dataset.s }))()"""
CHANGE = """(() => {
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
  const u = document.querySelectorAll('.hv-unit');
  document.querySelector('.seasons button[data-s=summer]').click();
  set(u[1].querySelector('.hv-fg'), '9000');
  u[0].querySelectorAll('.hv-stepper button')[1].click();
  u[2].querySelectorAll('.hv-fan button')[3].click();
  u[2].querySelector('.hv-vane').click();
  u[3].querySelector('input').click();
  document.querySelector('#hvacDoors input').click();
  set(finPiso, 'arena'); set(finFrente, 'fresno');
  document.querySelector('#redBand [data-band="2.4"]').click();
  pvShow.click();
})()"""


def main(page):
    sys.stdout.reconfigure(encoding="utf-8")
    with tempfile.TemporaryDirectory() as tmp:
        out = os.path.join(tmp, "check.html")
        data, three = os.path.join(TOOLS, "out", "exp_data.json"), os.path.join(TOOLS, "lib", "three.bundle.js")
        subprocess.run([sys.executable, "-I", os.path.join(TOOLS, "demo.py" if page == "demo" else "build.py"), data, three, out], check=True, stdout=subprocess.DEVNULL)
        url = check.serve({"/check.html": out}) + "/check.html"
        b = check.Browser(check.find_browser(), flags=("--use-angle=d3d11",), probe=SHEET)
        try:
            run(b, url, page == "demo")
        finally:
            b.close()


def run(b, url, demo):
    state = lambda: b.eval(STATE)
    rows = lambda: b.eval("JSON.parse(localStorage.__hoja || '[]')")
    said = lambda t: b.wait("!casaNotice.hidden && casaNoticeTxt.textContent.includes(%s)" % json.dumps(t), 15)

    def ok(cond, what, got=None):
        print(("ok    " if cond else "MAL   ") + what, flush=True)
        if not cond:
            print("      ", json.dumps(got, ensure_ascii=False), "\n       aviso:", b.eval("casaNoticeTxt.textContent"), "\n       consola:", b.errors())
            sys.exit(1)

    def ready():
        ok(b.wait("document.readyState === 'complete' && !window.__vieja && document.getElementById('loadingOverlay').hidden", 60), "la página abre")

    def reload(before=""):                       # before: what to change in this browser's storage
        b.eval("window.__vieja = 1; " + before)
        b.call("Page.reload")
        ready()

    def same(want, what):
        b.eval("hvacHud.hidden && btnHvacSim.click()")      # its cards only fill in with the panel open
        b.wait("JSON.stringify(%s) === %s" % (STATE, json.dumps(json.dumps(want, ensure_ascii=False, separators=(",", ":")))), 6)
        got = state()
        ok(got == want, what, {k: [want[k], got[k]] for k in want if got[k] != want[k]})

    b.call("Page.navigate", url=url)
    ready()
    b.eval("btnHvacSim.click()")
    project = state()
    b.eval(CHANGE)
    mine = state()
    ok(all(mine[k] != project[k] for k in project if k != "todas"), "los cambios se ven", [project, mine])

    b.eval("btnSave.click()")
    ok(said("Guardado en"), "Guardar avisa que guardó")
    ok(len(rows()) == (0 if demo else 1), "la demo no le manda nada a Google" if demo else "hay una fila en la planilla")
    if not demo:
        one = json.loads(rows()[0])
        ok(not {"pos", "target", "navMode", "layer"} & set(one["set"]["view"]), "la cámara no se guarda", one["set"]["view"])
        # Rows that are not a save of this house, newer than the good one
        b.eval("""localStorage.__hoja = JSON.stringify(['x'.repeat(50), '{"casa3d":1,"prueba":"x"}', '[]', JSON.stringify({ ...%s, casa: 'otra' }), ...JSON.parse(localStorage.__hoja)])""" % json.dumps(one))
        reload("for (const k of Object.keys(localStorage)) if (k !== '__hoja') localStorage.removeItem(k)")
        same(mine, "otra PC abre lo guardado")
        ok(said("Se abrió la configuración guardada"), "y lo dice")

    b.eval("window.__vieja = 1; btnOriginal.click()")
    ok(said("valores del proyecto"), "Restaurar original pregunta antes")
    b.eval("casaNoticeBtn.click()")
    ready()
    same(project, "vuelve todo a lo del proyecto")
    reload()
    same(project, "y sigue así al volver a abrir")
    ok(not b.eval("saveInfo.hidden"), "sigue ofreciendo volver a lo guardado")
    b.eval("window.__vieja = 1; btnOpenSaved.click()")
    ready()
    same(mine, "Volver a lo guardado")
    if demo:
        ok(not rows() and not [e for e in b.errors()], "sin errores ni pedidos a Google")
        return

    # Saved from another PC while this one has a change of its own that was never saved
    newer = json.loads(rows()[-1])
    newer.update(at="2099-01-01T00:00:00.000Z")
    newer["set"]["view"]["keep"]["finPiso"] = "grafito"
    add = "localStorage.__hoja = JSON.stringify([%s, ...JSON.parse(localStorage.__hoja)]); " % json.dumps(json.dumps(newer))
    b.eval("(s => { s.value = '2250'; s.dispatchEvent(new Event('change', { bubbles: true })); })(document.querySelectorAll('.hv-fg')[2])")
    b.eval(add)
    n = len(rows())
    b.eval("btnSave.click()")
    ok(said("desde otra PC") and len(rows()) == n, "Guardar avisa si otra PC guardó después, sin pisarlo")
    reload()
    same(dict(mine, piso="grafito"), "al abrir se toma lo más nuevo")
    ok(b.eval("Object.keys(JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.includes('layout-saves'))) || '{}')).some(k => k.startsWith('Sin guardar'))"),
       "lo que no estaba guardado queda entre las versiones")

    b.errors()
    reload("localStorage.__caida = 1")
    same(dict(mine, piso="grafito"), "sin internet sigue con lo de este navegador")
    b.eval("btnSave.click()")
    ok(said("No se pudo hablar con Google"), "y Guardar dice que no pudo")
    b.eval("delete localStorage.__caida; casaNoticeBtn.click()")
    ok(said("Guardado en"), "Reintentar guarda")
    ok(not b.errors(), "sin errores de consola")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "casa")
    print("Todo OK")
