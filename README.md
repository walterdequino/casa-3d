# Casa 3D — Visor interactivo

Visor 3D interactivo de planta baja, aberturas, terreno real con curvas de nivel, entorno y propuesta exterior (día y noche) en un único archivo HTML autocontenido (Three.js embebido, sin dependencias externas).

## Demo pública

`https://walterdequino.github.io/casa-3d/`

## Controles

- **Modo realista:** terreno con relieve topográfico real, basamento, vegetación, entorno aéreo, asador, isla, deck y cantero frontal.
- **Modo noche:** iluminación arquitectónica exterior (apliques bidireccionales, spots embutidos, uplights, bolardos en rampa y tira LED en deck) + cielo nocturno.
- **Techo / Medidas de aberturas:** visibilidad independiente de cubiertas y etiquetas de carpinterías.
- **Perspectiva / Planta / Peatón / Reset:** vistas predefinidas; la cámara y las casillas se guardan automáticamente en `localStorage`.
- **Barra inferior (un plano por vez):** Renders · ❄️ Aires AC (simulación térmica con los 4 splits, la losa radiante de invierno y el ventilador del quincho) · ⚡ Eléctrico (tableros TP y TS, circuitos y bocas de energía) · 📶 Red / Wi-Fi (bajada de fibra, rack y router en la Oficina Walter, Cat6A, cámaras y cobertura Wi-Fi estimada) · 💧 Sanitaria (agua fría y caliente, cloaca, pluvial y losa radiante) · ☀️ Solar (paneles, inversor y balance anual) · 🚶 1ª Persona. En el celular la barra se desliza de costado.
- **Paneles flotantes:** se arrastran desde el encabezado o la manija ⠿ (doble clic o `Inicio` los devuelve a su lugar) y se minimizan con `–`. Las etiquetas nunca se tapan entre sí: si dos chocan en pantalla se oculta la de menor prioridad hasta que la cámara cambia.

## Estructura

- `index.html`: visor 3D compilado y autocontenido (listo para GitHub Pages).
- `render-*.jpg`: renders de la galería; se publican junto a `index.html` y se cargan desde la web al abrir la galería (sin conexión, la galería lo avisa).
- `tools/`: scripts de generación (`model.py`, `entorno.py`, `build.py`), fuentes del visor (`tools/src/`: `shell.html`, `styles.css` y `js/NN-*.js`, que `build.py` concatena en orden numérico dentro de un único ámbito) y dependencias locales de Three.js (`tools/lib/`).
- Compilar: `python -I tools/build.py tools/out/exp_data.json tools/lib/three.bundle.js index.html`.
- Demo anónima para `servicio.html`: `python -I tools/demo.py` genera `demo.html` (el mismo visor sin nombres, expediente, número de casa, patente, proveedores ni precios; la lista de reemplazos está en el script y falla si queda algún dato personal).

## Chequeo automático

`python -I tools/check.py` compila una copia de prueba del visor, la abre en Edge sin ventana y recorre vistas fijas (plano, realista de día y de noche, HD, cocina, aires, eléctrico, red, sanitaria, sin techo, solar y calidad baja). Por cada vista compara la captura con `tools/ref/<vista>.png`, controla que no supere su presupuesto de draw calls y que la consola no tenga errores.

- `python -I tools/check.py --update`: regenera todas las referencias después de un cambio visual intencional.
- `--only plan,hvac` limita las vistas; `--tol 2` cambia la tolerancia (% de píxeles distintos, por defecto 1).
- Las capturas nuevas y los mapas de diferencias quedan en `tools/out/check/`; con la variable `CHECK_OUT=<carpeta>` van a otra (para correr dos chequeos a la vez).

La calidad gráfica se elige sola según el dispositivo (celular, tablet o PC); para probar otra agregá `?q=low`, `?q=medium` o `?q=high` a la dirección.

Video promocional: `python -I tools/tour.py` graba el recorrido automático de `demo.html#tour` (regenerala antes con `python -I tools/demo.py`) en `tools/out/video/tour-horizontal.mp4` (1920×1080, ~75 s) y `tour-vertical.mp4` (1080×1920, ~40 s), con un `.srt` de los textos; `--format horizontal|vertical`, `--fps 30`, `--page demo.html`. Requiere ffmpeg (`winget install Gyan.FFmpeg`, o la variable `FFMPEG` con la ruta). Abierto en el navegador, `demo.html#tour` (o `#tour=vertical`) se reproduce solo para grabarlo con OBS; textos, tiempos, marca y WhatsApp están en `TOUR`, al principio de `tools/src/js/35-tour.js`.
