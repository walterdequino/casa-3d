# Casa 3D — Visor interactivo

Visor 3D interactivo de planta baja, aberturas, terreno real con curvas de nivel, entorno y propuesta exterior (día y noche) en un único archivo HTML autocontenido (Three.js embebido, sin dependencias externas).

## Demo pública

`https://walterdequino.github.io/casa-3d/`

## Controles

- **Modo realista:** terreno con relieve topográfico real, basamento, vegetación, entorno aéreo, asador, isla, deck y cantero frontal.
- **Modo noche:** iluminación arquitectónica exterior (apliques bidireccionales, spots embutidos, uplights, bolardos en rampa y tira LED en deck) + cielo nocturno.
- **Techo / Medidas de aberturas:** visibilidad independiente de cubiertas y etiquetas de carpinterías.
- **Perspectiva / Planta / Peatón / Reset:** vistas predefinidas; la cámara y las casillas se guardan automáticamente en `localStorage`.

## Estructura

- `index.html`: visor 3D compilado y autocontenido (listo para GitHub Pages).
- `render-*.jpg`: renders de la galería; se publican junto a `index.html` y se cargan desde la web al abrir la galería (sin conexión, la galería lo avisa).
- `tools/`: scripts de generación (`model.py`, `entorno.py`, `build.py`), fuentes del visor (`tools/src/`: `shell.html`, `styles.css` y `js/NN-*.js`, que `build.py` concatena en orden numérico dentro de un único ámbito) y dependencias locales de Three.js (`tools/lib/`).
- Compilar: `python -I tools/build.py tools/out/exp_data.json tools/lib/three.bundle.js index.html`.

## Chequeo automático

`python -I tools/check.py` compila una copia de prueba del visor, la abre en Edge sin ventana y recorre vistas fijas (plano, realista de día y de noche, HD, cocina, aires, eléctrico, sin techo y calidad baja). Por cada vista compara la captura con `tools/ref/<vista>.png`, controla que no supere su presupuesto de draw calls y que la consola no tenga errores.

- `python -I tools/check.py --update`: regenera todas las referencias después de un cambio visual intencional.
- `--only plan,hvac` limita las vistas; `--tol 2` cambia la tolerancia (% de píxeles distintos, por defecto 1).
- Las capturas nuevas y los mapas de diferencias quedan en `tools/out/check/`.

La calidad gráfica se elige sola según el dispositivo (celular, tablet o PC); para probar otra agregá `?q=low`, `?q=medium` o `?q=high` a la dirección.
