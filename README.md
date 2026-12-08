# Casa 3D — Visor interactivo

Visor 3D interactivo de planta baja, aberturas, terreno real con curvas de nivel, entorno y propuesta exterior (día y noche) en un único archivo HTML autocontenido (Three.js embebido, sin dependencias externas).

## Dónde se publica cada cosa

- Este repo publica solo la casa real (`index.html`, `renders/`, `textures/`): `https://walterdequino.github.io/casa-3d/`
- La demo anónima (`demo.html`), la página de venta (`servicio.html`) y `promo/` viven en otro repo, clonado al lado de este en `../casa-3d-demo` (o donde apunte la variable `CASA3D_SITE`). `tools/demo.py`, `tools/tour.py`, `tools/renders.py` y `tools/check.py` escriben y leen ahí; en este repo ya no hay `demo.html`, `servicio.html` ni `promo/`.

## Controles

- **Plano / Realista / HD:** Plano muestra el plano aprobado con los muros encima; Realista suma terreno con relieve topográfico real, basamento, vegetación, entorno aéreo, asador, isla, deck y cantero frontal; HD agrega texturas PBR y cielo HDRI.
- **Noche (botón ☀️ / 🌙):** iluminación arquitectónica exterior (apliques bidireccionales, spots embutidos, uplights, bolardos en rampa y tira LED en deck) + cielo nocturno.
- **Techo visible / Etiquetas de aberturas / Etiquetas de ambientes:** visibilidad independiente de cubiertas y etiquetas.
- **Perspectiva / Planta / Peatón / Volver al inicio:** vistas predefinidas; la cámara y las opciones se guardan automáticamente en `localStorage`. **Compartir vista** copia un link a la vista actual.
- **Barra inferior (un plano por vez):** 🖼️ Imágenes · ❄️ Aires AC (simulación térmica con los 4 splits, la losa radiante de invierno y el ventilador del quincho) · ⚡ Eléctrico (tableros TP y TS, circuitos y bocas de energía) · 📶 Red y Wi-Fi (bajada de fibra, rack y router en la Oficina Walter, Cat6A, cámaras y cobertura Wi-Fi estimada) · 💧 Sanitaria (agua fría y caliente, cloaca, pluvial y losa radiante) · ☀️ Solar (paneles, inversor y balance anual) · 🛡️ Seguridad (cámaras con lo que ve cada una, alarma, detectores y sus zonas) · 💡 Recomendaciones (qué conviene revisar, calculado con los números de los otros paneles) · 🚶 1ª Persona · 📏 Medir (punto a punto). En el celular la barra se desliza de costado.
- **🥽 Visor de realidad virtual (pestaña Vista):** el botón aparece solo en el navegador de un visor que lo admite. Recorrés la casa a escala real: la palanca izquierda camina hacia donde mirás, la derecha gira de a 30°, muros y ventanas frenan y las puertas dejan pasar; el gatillo o el pellizco (visores sin palancas) salta al ambiente siguiente.
- **Paneles flotantes:** se arrastran desde el encabezado o la manija ⠿ (doble clic o `Inicio` los devuelve a su lugar) y se minimizan con `–`. Las etiquetas nunca se tapan entre sí: si dos chocan en pantalla se oculta la de menor prioridad hasta que la cámara cambia.

## Estructura

- `index.html`: visor 3D compilado y autocontenido (listo para GitHub Pages).
- `renders/`: renders de la galería (`render-*.jpg`, los originales) y sus copias WebP de 900 y 1200 px, que son las que carga la galería con `srcset`; se publican junto a `index.html` y se piden recién al abrir la galería (sin conexión, la galería lo avisa). `python -I tools/renders.py` genera los WebP que falten (al cambiar un JPG, borrá antes sus dos WebP) y las copias chicas de las capturas de `promo/` que usa la página de venta (600 px; 480 la del recuadro del hero).
- `tools/`: scripts de generación (`model.py`, `entorno.py`, `build.py`), fuentes del visor (`tools/src/`: `shell.html`, `styles.css` y `js/NN-*.js`, que `build.py` concatena en orden numérico dentro de un único ámbito) y dependencias locales de Three.js (`tools/lib/`).
- Requisitos: Python 3.10+ y `pip install -r requirements.txt` (Pillow); Edge o Chrome para el chequeo y el video; ffmpeg para el video.
- Todo de una vez: `python -I tools/build_all.py` corre, en orden, modelo y entorno (solo si están las fuentes en `fuentes/`), renders WebP, `index.html`, `demo.html` y el chequeo; `--skip check` (o `model,renders,build,demo,check`) saltea pasos.
- Compilar solo el visor: `python -I tools/build.py tools/out/exp_data.json tools/lib/three.bundle.js index.html`.
- Demo anónima para `servicio.html`: `python -I tools/demo.py` genera `demo.html` (el mismo visor sin nombres, expediente, número de casa, patente, proveedores ni ciudad, con las coordenadas del sol redondeadas a 1 decimal y sin el entorno: quita la foto aérea, las casas vecinas y sus árboles, y el visor pinta una ladera genérica con dos calles rectas; la lista de reemplazos está en el script y falla si queda algún dato personal o falta algún archivo de `renders/`). También pone el `<title>` de la demo y pasa los metas de configuración de la página a `casa-id` "demo", `casa-demo` "1" y `casa-start` "real". La demo conserva `noindex`: la página que se indexa es `servicio.html`.
- `servicio.html`: página de venta, escrita a mano y sin números de la casa de ejemplo (ningún script la modifica); usa `renders/` (los WebP de la galería de imágenes, solo los que también publica la demo) y `promo/` (imágenes, `og.jpg` para la vista previa del link, `favicon.png`, y `tour.mp4` + `tour-poster.jpg`, que escribe `tools/tour.py`). Falta definir el dominio para agregar `og:url` y dejar `og:image` con la dirección completa.

## Chequeo automático

`python -I tools/check.py` compila una copia de prueba del visor, la abre en Edge sin ventana y recorre vistas fijas (plano, realista de día y de noche, HD, cocina, aires, eléctrico, red, sanitaria, sin techo, solar, calidad baja, la demo anónima y una pantalla de celular de 390×844). Por cada vista compara la captura con `tools/ref/<vista>.png`, controla que no supere su presupuesto de draw calls y que la consola no tenga errores.

- `python -I tools/check.py --update`: regenera todas las referencias después de un cambio visual intencional.
- `--only plan,hvac` limita las vistas; `--tol 2` cambia la tolerancia (% de píxeles distintos, por defecto 1).
- Antes de las vistas revisa que cada panel tenga su aviso propio (`data-aviso` en `shell.html`) y la página de venta: textos y marcas prohibidos, precios, contacto (solo el link del servicio), cantidades de la casa, tres planes, que venda cada botón del visor (`PARITY`), que cada `demo.html?view=` abra una capa y que los archivos existan con sus mayúsculas exactas. `--servicio <ruta>` revisa otra página de venta (por defecto `servicio.html` del repo).
- Números: si el visor expone `window.__casaSummary()`, la vista `plan` compara cada número con `tools/ref/summary.json` (tolerancia relativa del 1 %, `SUMMARY_TOL` en el script) y deja los medidos en `tools/out/check/summary.json`; `--update` reescribe la referencia.
- Las capturas nuevas y los mapas de diferencias quedan en `tools/out/check/`; con la variable `CHECK_OUT=<carpeta>` van a otra (para correr dos chequeos a la vez) y con `CHECK_REF=<carpeta>` se usan otras referencias.

La calidad gráfica se elige sola según el dispositivo (celular, tablet o PC); para probar otra agregá `?q=low`, `?q=medium` o `?q=high` a la dirección.

Video promocional: `python -I tools/tour.py` graba el recorrido automático de `demo.html#tour` (regenerala antes con `python -I tools/demo.py`) en `tools/out/video/`. `--promo` captura desde la demo las imágenes técnicas de `promo/` (plano, eléctrica, red, sanitaria, seguridad, clima y solar) y sus copias chicas. Requiere ffmpeg (`winget install Gyan.FFmpeg`, o la variable `FFMPEG` con la ruta).

- Formatos (`--format`): `horizontal` (1920×1080, ~75 s), `vertical` (1080×1920, ~40 s, textos al 55–65 % de la altura, fuera de la interfaz de Reels y TikTok), `feed` (4:5, 1080×1350, ~40 s), `both` (los dos primeros, por defecto) o `all`.
- Por cada formato salen siempre: `tour-<formato>.mp4` (master, sin audio) y su `.srt`, `tour-<formato>-redes.mp4` (redes y WhatsApp, menos de 16 MB para los Estados), `tour-<formato>-web.mp4` (menos de 5 MB) y 3 portadas `tour-<formato>-portada-N.jpg` (1280×720 en horizontal, 1080×1920 en vertical, 1080×1350 en feed). El web vertical se copia a `promo/tour.mp4` con su portada `promo/tour-poster.jpg`, que es el video de `servicio.html`.
- `--solo-redes` rehace las copias y portadas desde los masters ya grabados, sin volver a grabar.
- `--audio pista.mp3` agrega música (se repite si es corta, con fundido de entrada y salida) y `--voz locucion.mp3` la locución; con las dos, la música baja sola debajo de la voz. El audio va en las copias redes y web. Guardá la licencia de cada pista junto al archivo.
- Otras opciones: `--fps 30`, `--page demo.html`, `--version short|long`, `--out <carpeta>` (no toca `promo/`).
- Abierto en el navegador, `demo.html#tour` (o `#tour=vertical`, `#tour=feed`) se reproduce solo para grabarlo con OBS; textos, tiempos y fotos están en `TOUR`, al principio de `tools/src/js/35-tour.js`, y el guion en `promo/video-guion.md`.
