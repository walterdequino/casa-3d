# Guía de Comandos y Controles · Casa 3D

Referencia rápida para navegar, inspeccionar medidas, controlar iluminación/sol y compilar o publicar el visor [casa-3d.html](casa-3d.html).

---

## 1. Navegación con Mouse

| Acción | Qué hace |
|---|---|
| **Arrastrar (clic izquierdo)** | Rota la cámara alrededor del punto de mira actual. |
| **Rueda del mouse** | Acerca o aleja (zoom) respecto al punto de mira (hasta `0,40 m` para entrar en ambientes chicos). |
| **`Ctrl` + arrastrar (clic izquierdo)** | **Movimiento libre horizontal** por toda la planta y el terreno (desplaza cámara y punto de mira juntos). Aparece el cursor de mover y un aviso abajo. |
| **`Ctrl` + rueda** | **Avanzar / retroceder libremente** en la dirección hacia donde estás mirando. Permite atravesar puertas y entrar a cualquier ambiente sin trabarse en un punto fijo (y evita el zoom accidental del navegador). |
| **Clic derecho + arrastrar** | Desplazamiento horizontal libre (equivalente a `Ctrl` + arrastrar). |
| **`Shift` + arrastrar (clic izquierdo)** | **Desplazamiento vertical y lateral** (subir o bajar la altura de la cámara). |
| **Doble clic** en cualquier lugar | Centra suavemente el punto de giro sobre ese punto o ambiente (ideal para orbitar alrededor de un dormitorio, baño o quincho). |

### En celular / pantalla táctil
- **1 dedo:** rotar.
- **2 dedos (pellizcar / mover):** zoom y desplazamiento libre.

---

## 2. Navegación con Teclado

| Tecla | Qué hace |
|---|---|
| **`W` / `S`** | Avanzar / retroceder horizontalmente hacia donde mirás. |
| **`A` / `D`** | Desplazarse lateralmente a izquierda / derecha. |
| **`E` / `Q`** | Subir / bajar altura de la cámara. |
| **`Shift` + `WASD`/`QE`** | Acelerar movimiento (**×2,2**). |
| **`Alt` + `WASD`/`QE`** | Movimiento lento de alta precisión (**×0,35**, ideal dentro de baños o para encuadres finos). |
| **`Flechas` (`↑ ↓ ← →`)** | Desplazar la vista horizontalmente paso a paso. |
| **`Esc`** | Cerrar la ficha de medidas y quitar la selección celeste. |

> **Nota:** Cuando el foco está en un control deslizante (como la hora del sol), hacé clic en el modelo para volver a usar el teclado.

---

## 3. Inspección de Medidas y Ficha Técnica

- **Clic izquierdo** sobre cualquier elemento (muro, abertura, cama, TV, espejo, isla, deck, cantero, luminaria, auto, etc.):
  - Resalta el objeto con un recuadro celeste.
  - Abre la ficha abajo a la derecha con **Ancho**, **Alto**, **Profundidad** (en `m` y `cm`), **Nivel NPT** (cotas respecto al piso interior `+0,00 m`), **Superficie frontal** y notas técnicas.
- **Cerrar ficha:** hacé clic en el mismo elemento, en el cielo/fondo, en la `×` o presioná **`Esc`**.
- Al mantener `Ctrl` o `Shift` no se activa la selección para no interrumpir el desplazamiento.

---

## 4. Panel Lateral y Funciones del Visor

- **Modo realista:** activa terreno con pendiente real, pasto, árboles, revestimientos, mobiliario y luminarias.
- **Calidad alta (PBR / HDR):** activa texturas reales PBR, cielo físico y post-procesado HDR con bloom.
- **Modo noche:** pasa a horario nocturno (`21:30`) y enciende el sistema de iluminación arquitectónica.
- **💡 Luces por espacio:**
  - **Prender todas / Apagar todas:** control maestro de iluminación.
  - **Cálido (3000 K) / Frío (5000 K):** cambia temperatura de color de las luces interiores y de fachada.
  - **Checkboxes por ambiente:** enciende/apaga cada espacio individualmente y muestra potencia LED instalada (`W`) y consumo mensual estimado (`kWh/mes`).
- **Sol y Estación (Villa Carlos Paz):**
  - **Deslizador de hora (`00:00` – `24:00`):** simula recorrido solar real y sombras.
  - **Verano / Equinoccio / Invierno:** ajusta inclinación solar según época del año.
  - **Brújula (arriba a la derecha):** rota en tiempo real con la cámara y marca el **Norte (`N`)** y la posición del sol (punto naranja).
- **Techo:** muestra u oculta la cubierta para inspeccionar el interior desde arriba.
- **Medidas de aberturas:** muestra u oculta etiquetas de aberturas (`P1`, `P2`, `V1`, `V4`, etc.).
- **Botones de vista rápida:**
  - **Perspectiva:** vista aérea general en 3/4.
  - **Planta:** vista cenital desde arriba.
  - **Peatón:** vista a altura de ojos (`1,65 m`) desde la calle frente a la cochera.
  - **Reset:** vuelve la cámara y opciones al estado inicial (útil si te alejás demasiado).
- **Guardado automático:** el navegador guarda tu última posición de cámara, modo, hora y luces automáticamente al recargar.

---

## 5. Recetas Rápidas de Uso

- **Entrar cómodo a un ambiente (ej. Dormitorio o Baño Principal):**
  1. Desactivá **Techo**.
  2. Hacé **doble clic** dentro del ambiente para fijar ahí el punto de giro.
  3. Acercate con la **rueda** o **`Ctrl` + rueda**, y girá con clic izquierdo.
- **Recorrer la casa caminando a altura de persona:**
  1. Tocá **Peatón** (o bajá la cámara con **`Q`** / **`Shift` + arrastrar**).
  2. Movete con **`W A S D`** y mirá alrededor arrastrando con el mouse.
  3. Mantené **`Alt`** si querés avanzar despacio dentro de ambientes chicos.
- **¿Te perdiste o te fuiste muy lejos?**
  - Tocá **Perspectiva** o **Reset** en el panel izquierdo.

---

## 6. Comandos de Proyecto (Compilar y Publicar)

Desde PowerShell en la carpeta `C:\Users\poly_\OneDrive\Local\sr-wd\CASA`:

- **Recompilar `casa-3d.html`** después de editar `tools\viewer.html`:
  ```powershell
  python -I tools/build.py tools/viewer.html tools/out/exp_data.json tools/lib/three.min.js tools/lib/OrbitControls.js casa-3d.html
  ```
- **Publicar cambios en GitHub Pages:**
  ```powershell
  .\tools\publish.ps1 "Descripción breve del cambio"
  ```
