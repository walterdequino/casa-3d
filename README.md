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
- `tools/`: scripts de generación (`model.py`, `entorno.py`, `build.py`), plantilla (`viewer.html`) y dependencias locales de Three.js (`tools/lib/`).
