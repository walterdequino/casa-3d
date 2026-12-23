# Video demo: guion, locución, música y posteos

Video mudo grabado del visor con `python -I tools/tour.py --format all` (modo tour sobre `demo.html`).
Textos, tiempos y fotos: objeto `TOUR` al principio de `tools/src/js/35-tour.js`. El video no lleva marca ni datos de
contacto: cierra con "Tu casa, antes de construirla" y "Probá la demo". Las imágenes realistas (renders de la galería)
ocupan más de un tercio del video y lo abren: el primer cuadro ya es una imagen realista, con el primer texto encima.

## 1. Captions (texto en pantalla, ~48 s: vertical 9:16 y feed 4:5)

En vertical y feed las imágenes van de a dos, una arriba de la otra; en horizontal, de a una a pantalla completa.

| Tramo | Toma | Texto |
|---|---|---|
| 0–2 s | Imágenes realistas: estar + comedor | Tu casa, antes de construirla |
| 2–8 s | Imágenes realistas: estar + comedor, cocina + dormitorio | Imágenes realistas de cada ambiente |
| 8–16 s | Imágenes realistas: quincho + comedor de noche, quincho + dormitorio de noche | De día y de noche |
| 16–21 s | Primera persona: entrada, living, cocina | Entrá y caminá cada ambiente |
| 21–25 s | Sol de la mañana a la noche | Un día de sol, con sus sombras |
| 25–30 s | Plano eléctrico y sanitario | Eléctrica, sanitaria y losa radiante |
| 30–33 s | Seguridad: cámaras y lo que ve cada una | Seguridad: qué ve cada cámara |
| 33–39,5 s | Mapa térmico + paneles solares con gráfico | Confort térmico y energía solar |
| 39,5–43,5 s | Recomendaciones (sin cifras) | Y qué conviene revisar antes de construir |
| 43,5–47,5 s | Placa final | Tu casa, antes de construirla · Probá la demo |

Sobre las capas técnicas (25–39,5 s) aparece además, en chico: "Estimación orientativa · no reemplaza a profesionales
matriculados".

Ganchos alternativos para testear (0–2 s):
1. "Mirá tu casa terminada antes de empezar" / voz: "¿Vas a construir? Mirala terminada antes."
2. "Caminá tu casa desde el celu" / voz: "Caminá tu casa antes de construirla."
3. "¿No entendés tus planos 2D?" / voz: "¿Te cuesta imaginarte tus planos?"

## 2. Locución (~48 s)

- 0–2 s: Tu casa, antes de construirla.
- 2–8 s: Mirá cada ambiente en imágenes realistas: estar, comedor, cocina, dormitorio.
- 8–16 s: De día y de noche, con la luz encendida.
- 16–21 s: Y recorrela en 3D, en primera persona, desde el navegador o el celular.
- 21–25 s: Ves un día de sol entero, con sus sombras.
- 25–30 s: Ves la propuesta eléctrica y sanitaria, con losa radiante.
- 30–33 s: Qué ve cada cámara de seguridad.
- 33–39,5 s: Y una estimación del confort térmico y de la energía solar.
- 39,5–43,5 s: Más una lista de lo que conviene revisar antes de construir.
- 43,5–47,5 s: Todo orientativo, para decidir mejor con tus profesionales. Probá la demo.

## 3. Subtítulos (.srt)

```srt
1
00:00:00,000 --> 00:00:02,200
Tu casa, antes de construirla.

2
00:00:02,300 --> 00:00:05,000
Mirá cada ambiente
en imágenes realistas:

3
00:00:05,000 --> 00:00:07,900
estar, comedor, cocina, dormitorio.

4
00:00:08,000 --> 00:00:15,800
De día y de noche,
con la luz encendida.

5
00:00:16,000 --> 00:00:20,800
Y recorrela en 3D, en primera persona,
desde el navegador o el celular.

6
00:00:21,000 --> 00:00:24,400
Probás el sol real
según fecha y hora.

7
00:00:24,500 --> 00:00:29,400
Ves la propuesta eléctrica y sanitaria,
con losa radiante.

8
00:00:29,500 --> 00:00:35,800
Y una estimación del confort térmico
y de la energía solar.

9
00:00:36,000 --> 00:00:39,800
Todo orientativo, para decidir mejor
con tus profesionales. Probá la demo.
```

## 4. Versión ~75 s (horizontal 16:9)

| Tramo | Toma | Texto |
|---|---|---|
| 0–3 s | Imágenes realistas: estar, comedor | Tu casa, antes de construirla |
| 3–12 s | Imágenes realistas: cocina, dormitorio, quincho | Imágenes realistas de cada ambiente |
| 12–24 s | Imágenes realistas, otra opción de estilo: estar, comedor, cocina; vestidor y baño | Compará estilos y materiales |
| 24–27,5 s | Plano 2D que se levanta a 3D | A partir de tus planos y tu terreno |
| 27,5–30,5 s | Llegada a la puerta | Desde el celu, sin instalar nada |
| 30,5–38 s | Primera persona: entrada, living, cocina | Recorrela en primera persona |
| 38–41,5 s | Sol de invierno | Cómo entra el sol todo el año |
| 41,5–45,5 s | Sol de verano hasta la noche | Día y noche, según fecha y hora |
| 45,5–49 s | Plano eléctrico | Eléctrica: bocas y circuitos |
| 49–52,5 s | Plano sanitario | Agua, cloaca, pluvial y losa radiante |
| 52,5–57 s | Mapa térmico invierno y verano | Confort térmico en invierno y verano |
| 57–59,5 s | Ventilador del quincho | Flujo de aire del ventilador de techo |
| 59,5–64 s | Paneles solares + gráfico | Paneles solares: generación y consumo |
| 64–71 s | Imágenes realistas de noche: comedor, quincho, cocina, dormitorio | Y de noche, con cada luz encendida |
| 71–75 s | Placa final | Tu casa, antes de construirla · Probá la demo |

Locución:
- 0–3 s: Tu casa, antes de construirla.
- 3–12 s: Mirá cada ambiente en imágenes realistas: estar, comedor, cocina, dormitorio, quincho.
- 12–24 s: Compará opciones de estilo y materiales antes de decidir.
- 24–30,5 s: Se arma a partir de tus planos y tu terreno, y se abre en el navegador o el celular, sin instalar nada.
- 30,5–38 s: La recorrés en primera persona: entrada, living, cocina.
- 38–45,5 s: Probás el sol real según fecha y hora, para ver cómo entra la luz todo el año.
- 45,5–52,5 s: Ves la propuesta eléctrica, con bocas y circuitos, y la sanitaria: agua, cloaca, pluvial y losa radiante.
- 52,5–64 s: Y estimaciones de confort térmico, con aires acondicionados y ventiladores, y de energía solar. Son orientativas: no reemplazan a tus profesionales.
- 64–75 s: De noche, con cada luz encendida. Tu casa, antes de construirla. Probá la demo.

## 5. Música

Estilos:
1. Indie acústico / folk instrumental cálido, 95–108 BPM: guitarra acústica arpegiada, piano suave, bajo redondo, shaker o escobillas.
2. Downtempo / ambient electrónico cálido, 90–102 BPM: pads suaves, pulso electrónico limpio, pluck o marimba discreta.
3. Lo-fi orgánico minimal, 84–94 BPM: Rhodes, guitarra limpia, base rítmica mínima; deja espacio a la voz.

Fuentes libres para uso comercial (revisar la licencia de cada pista): YouTube Audio Library, Pixabay Music, Mixkit.

Momentos: 0:00 arranca el instrumento principal (el video abre con las imágenes realistas); 0:16 entra la base rítmica suave (empieza la caminata); 0:36 sale la percusión y queda el acorde sobre la placa final.

## 6. Textos para publicar

Sin marca ni datos de contacto: agregá los tuyos al publicar.

### Instagram / TikTok
Antes de arrancar la obra, mirá tu casa como si ya estuviera terminada.

Imágenes realistas de cada ambiente, de día y de noche, y un visor 3D web interactivo que abrís desde el navegador o el celular, sin instalar nada.

Qué podés ver y probar antes de construir:
- Imágenes realistas de cada ambiente, con opciones de estilo y materiales
- Tu proyecto montado en el terreno
- Recorrido en primera persona por dentro
- Sol real día y noche según fecha y hora
- Propuesta eléctrica (bocas y circuitos) y sanitaria (agua, cloaca, pluvial y losa radiante)
- Estimación térmica por ambiente (invierno/verano, calefacción y aire) + flujo de aire del ventilador
- Paneles solares con generación y consumo por mes

Todo es una estimación orientativa para decidir mejor: no es un proyecto ni reemplaza a tus profesionales matriculados.

Probá la demo.

#ConstruccionEnSeco #SteelFrameArgentina #ConstruirMiCasa #ArquitecturaArgentina #CasaPropia #Visor3D #ConstruccionArgentina

### WhatsApp (Estados / difusión)
¿Estás por construir tu casa y querés verla bien antes de empezar la obra?

Imágenes realistas de cada ambiente y un visor 3D web interactivo hecho con tus planos y tu terreno. Se abre directo desde el celular o la compu, sin bajar programas.

Podés recorrer cada ambiente en primera persona, probar cómo entra el sol según fecha y hora, revisar la propuesta eléctrica y sanitaria (con losa radiante), ver la estimación térmica de invierno y verano y evaluar paneles solares.

Es orientativo: no reemplaza a tus profesionales matriculados. Probá la demo.

### Facebook Marketplace
**Imágenes realistas y visor 3D web interactivo de tu casa antes de construirla**

Para familias que están por construir en Argentina (ideal para steel frame y construcción en seco).

Incluye:
- Imágenes realistas de cada ambiente, de día y de noche
- Modelo 3D ubicado en tu terreno
- Recorrido en primera persona por el interior
- Sol real día/noche según fecha y hora
- Propuesta eléctrica (bocas y circuitos)
- Propuesta sanitaria (agua, cloaca, pluvial y losa radiante)
- Estimación térmica por ambiente en invierno y verano + flujo de aire del ventilador de techo
- Paneles solares con generación y consumo por mes

Todo es una estimación orientativa: no es un proyecto ni un cálculo certificado, y no reemplaza a profesionales matriculados ni las aprobaciones municipales.

Probá la demo.

#ConstruccionArgentina #SteelFrameArgentina #ConstruccionEnSeco #PlanosDeCasas #Visor3D #CasaPropia

## 7. Cápsulas de novedades (`--version`)

Videos cortos enfocados en las funciones interactivas. Se graban con `python -I tools/tour.py --format <formato> --version <nombre>` y salen como `novedad-<versión>-<formato>.mp4` (sin pisar `tour-*` ni `promo/`). Ningún texto lleva cifras propias de la casa, marcas ni datos de contacto; en las capas técnicas aparece el aviso chico orientativo.

### 7.1 `clima` (20 s · `vertical` 9:16 y `feed` 4:5)

| Tramo | Toma | Texto |
|---|---|---|
| 0–4,5 s | Mapa térmico en verano: puntero toma el split del estar en la pared Sur | Mové el aire a otra pared |
| 4,5–9,5 s | Arrastre del split a la pared Oeste: cambia el chorro 3D y el mapa térmico | El flujo y el mapa cambian |
| 9,5–16,5 s | Dormitorio: arrastre del split de pared Oeste a pared Sur | Probalo en cada ambiente |
| 16,5–20 s | Placa final | Tu casa, antes de construirla · Probá la demo |

Locución:
- 0–4,5 s: Antes de picar la pared, probá dónde conviene colgar cada aire acondicionado.
- 4,5–9,5 s: Lo arrastrás a otro muro y ves al instante cómo cambian el flujo de aire y el mapa térmico.
- 9,5–16,5 s: Podés probarlo en cada ambiente antes de definir cañerías y desagües con tu instalador.
- 16,5–20 s: Tu casa, antes de construirla. Probá la demo.

Texto para publicar:
¿Dudás en qué pared poner el aire acondicionado? En el visor 3D arrastrás el split a otro muro y ves en vivo cómo cambia el flujo de aire y el mapa térmico estimado. Orientativo, para decidir mejor con tu instalador antes de hacer la preinstalación. Probá la demo.

### 7.2 `wifi` (22 s · `vertical` 9:16 y `feed` 4:5)

| Tramo | Toma | Texto |
|---|---|---|
| 0–5,5 s | Plano de red en 5 GHz: puntero toma un punto de acceso del techo | Mové cada punto de acceso Wi-Fi |
| 5,5–11 s | Arrastre del AP del comedor al estar y al quincho: se recalcula la cobertura | Mirá cómo cambia la cobertura |
| 11–14,3 s | Vista general en 5 GHz (etiqueta 5 GHz) | Mapa estimado en 5 GHz |
| 14,3–18,5 s | Cambio a 2,4 GHz (etiqueta 2,4 GHz): la señal llega más lejos | Y comparalo en 2,4 GHz |
| 18,5–22 s | Placa final | Tu casa, antes de construirla · Probá la demo |

Locución:
- 0–5,5 s: ¿Dónde conviene dejar el cableado de los puntos de acceso Wi-Fi?
- 5,5–11 s: Los movés sobre el plano y ves al instante cómo cambia la cobertura en toda la casa.
- 11–14,3 s: Podés revisar el mapa estimado en 5 GHz, donde buscás más velocidad.
- 14,3–18,5 s: Y compararlo en 2,4 GHz, que atraviesa mejor los muros y llega más lejos.
- 18,5–22 s: Estimación orientativa para planificar el cableado antes de cerrar techos. Probá la demo.

Texto para publicar:
Antes de pasar los cables de red, probá dónde rinde mejor cada punto de acceso Wi-Fi. En el visor 3D movés los equipos por la casa y comparás la cobertura estimada en 5 GHz y 2,4 GHz. Todo orientativo, para planificar mejor antes de la obra. Probá la demo.

### 7.3 `seguridad` (25 s · `vertical` 9:16 y `feed` 4:5)

| Tramo | Toma | Texto |
|---|---|---|
| 0–4 s | Capa de seguridad: clic en fachada Sur para agregar una cámara exterior | Agregá cámaras donde necesites |
| 4–8,5 s | Arrastre del giro de la cámara: su cono de visión barre el frente | Giralas y mirá qué cubren |
| 8,5–15 s | Quitar cámara del porche (aparece tramo ciego) y mover cámara lateral | Quitá o mové cada cámara |
| 15–21,5 s | Dormitorio: agregar sensor de movimiento interior y girar su sector | Sumá y girá sensores interiores |
| 21,5–25 s | Placa final | Tu casa, antes de construirla · Probá la demo |

Locución:
- 0–4 s: En el plano de seguridad podés agregar cámaras en cualquier muro exterior.
- 4–8,5 s: Las girás y ves en vivo qué cubren y qué zonas quedan ciegas.
- 8,5–15 s: También podés quitar o correr una cámara y ver al momento cómo cambia el perímetro.
- 15–21,5 s: Y sumar o girar sensores interiores para armar tu esquema antes de cablear.
- 21,5–25 s: Propuesta orientativa para revisar con tu instalador. Probá la demo.

Texto para publicar:
Armá y probá el esquema de cámaras y sensores sobre el plano 3D de tu casa. Podés agregar, quitar, mover y girar cada equipo y ver qué cubre antes de pasar un solo cable. Orientativo, no reemplaza a un instalador habilitado. Probá la demo.

### 7.4 `pared` (22 s · `vertical` 9:16 y `horizontal` 16:9)

| Tramo | Toma | Texto |
|---|---|---|
| 0–6,5 s | 1ª Persona en cocina + lámina «Pared por pared» con cajas y caños | Cada pared vista de frente |
| 6,5–12,5 s | 1ª Persona en lavadero + lámina de su pared húmeda | Cajas, caños y bajadas juntos |
| 12,5–18,5 s | 1ª Persona en baño principal + lámina de pared del vanitory | Antes de cerrar la pared |
| 18,5–22 s | Placa final | Tu casa, antes de construirla · Probá la demo |

Locución:
- 0–6,5 s: Con «Pared por pared» ves cada muro de frente antes de cerrarlo.
- 6,5–12,5 s: Junta en una sola lámina las cajas eléctricas, los caños de agua, la red y la seguridad.
- 12,5–18,5 s: Sirve para coordinar gremios en obra y revisar cada pared antes de cerrarla.
- 18,5–22 s: Propuesta orientativa que confirma cada instalador. Probá la demo.

Texto para publicar:
Antes de cerrar las paredes, mirá todo lo que va en cada muro. «Pared por pared» muestra de frente las cajas eléctricas, los caños de agua, la red y la seguridad en una sola vista. Propuesta orientativa para coordinar con tus instaladores. Probá la demo.

### 7.5 `preguntas` (25 s · `vertical` 9:16 y `feed` 4:5)

| Tramo | Toma | Texto |
|---|---|---|
| 0–7,5 s | Plano Wi-Fi + tarjeta escribiendo «¿Llega bien el Wi-Fi a todos lados?» y respuesta | Preguntale directo a tu casa |
| 7,5–14,5 s | Mapa térmico verano + tarjeta «¿Cuál es el ambiente más caluroso en verano?» y respuesta | Responde con tu modelo 3D |
| 14,5–21,5 s | Vista en planta con barrido de puertas + tarjeta «¿Abren bien todas las puertas?» y respuesta | Sin perderte entre tantos planos |
| 21,5–25 s | Placa final | Tu casa, antes de construirla · Probá la demo |

Locución:
- 0–7,5 s: ¿No sabés qué plano abrir? Preguntale directo a la casa.
- 7,5–14,5 s: Cada respuesta sale de tu modelo 3D y te lleva derecho al panel que lo explica.
- 14,5–21,5 s: Wi-Fi, clima, barrido de puertas y más, en lenguaje claro y sin perderte entre planos.
- 21,5–25 s: Todo orientativo, para decidir mejor antes de construir. Probá la demo.

Texto para publicar:
¿Llega bien el Wi-Fi? ¿Qué ambiente junta más calor? ¿Abren bien todas las puertas? Con «Preguntale a la casa» elegís una pregunta cotidiana y el visor te responde con los datos orientativos de tu modelo 3D y te lleva directo a la vista correspondiente. Probá la demo.

### 7.6 `terminaciones` (20 s · `vertical` 9:16 y `feed` 4:5)

| Tramo | Toma | Texto |
|---|---|---|
| 0–3,2 s | Cocina en 1ª Persona con terminaciones originales (nogal, mármol claro y piso gris) | Compará terminaciones en vivo |
| 3,2–6,4 s | Cambio a frentes de fresno claro, mesada travertino y piso arena | Frentes de fresno y travertino |
| 6,4–9,5 s | Cambio a frentes en laca gris topo mate, mesada clara y piso grafito | Laca mate y piso grafito |
| 9,5–16,5 s | Estar en 1ª Persona: cambio del muro de TV y pisos gris, arena y grafito | Muro de TV y pisos |
| 16,5–20 s | Placa final | Tu casa, antes de construirla · Probá la demo |

Locución:
- 0–3,2 s: Antes de comprar revestimientos o muebles, compará terminaciones en vivo dentro del 3D.
- 3,2–6,4 s: Probá frentes de cocina en nogal, fresno claro y mesada travertino.
- 6,4–9,5 s: O pasá a laca mate con piso grafito en un toque.
- 9,5–16,5 s: También podés cambiar el muro de TV y el tono del porcelanato en todo el ambiente.
- 16,5–20 s: Tonos orientativos para decidir con más seguridad. Probá la demo.

Texto para publicar:
¿Nogal, fresno o laca mate? ¿Piso gris, arena o grafito? En el visor 3D cambiás las terminaciones de cocina, muro de TV y pisos en vivo para comparar cómo queda todo el ambiente antes de elegir materiales. Tonos orientativos. Probá la demo.

### 7.7 `novedades` (50 s · `horizontal` 16:9)

| Tramo | Toma | Texto |
|---|---|---|
| 0–3,5 s | Cocina en 1ª Persona con terminaciones originales | Probá cambios en tu casa |
| 3,5–7,5 s | Cambio en vivo de frentes, mesada y piso | Compará frentes, mesada y piso |
| 7,5–15,5 s | Mapa térmico: arrastre del aire acondicionado a otra pared | Arrastrá los aires a otra pared |
| 15,5–22,5 s | Plano de red: arrastre del punto de acceso Wi-Fi | Mové los puntos de acceso Wi-Fi |
| 22,5–26,5 s | Cambio de banda entre 5 GHz y 2,4 GHz | Mapa en 5 GHz y 2,4 GHz |
| 26,5–33,5 s | Seguridad: agregar cámara exterior y girar su ángulo | Agregá y girá cada cámara |
| 33,5–39,5 s | Cocina en 1ª Persona + lámina «Pared por pared» | Cada pared de frente, con caños |
| 39,5–46 s | Vista en planta con barrido de puertas + «Preguntale a la casa» escribiendo pregunta y respuesta | Preguntale directo a tu casa |
| 46–50 s | Placa final | Tu casa, antes de construirla · Probá la demo |

Locución:
- 0–7,5 s: Ahora podés probar cambios en vivo sobre tu casa en 3D: compará frentes de cocina, mesadas y pisos antes de comprar.
- 7,5–15,5 s: Arrastrá cada aire acondicionado a otra pared y mirá cómo cambian el flujo de aire y el mapa térmico.
- 15,5–22,5 s: Mové los puntos de acceso Wi-Fi para ver dónde conviene pasar el cableado.
- 22,5–26,5 s: Y compará la cobertura estimada en 5 GHz y 2,4 GHz.
- 26,5–33,5 s: En seguridad, agregá, quitá y girá cámaras y sensores para ver qué cubre cada uno.
- 33,5–39,5 s: Revisá cada pared de frente con sus cajas y caños juntos en «Pared por pared».
- 39,5–46 s: Y resolvé dudas rápidas en «Preguntale a la casa», todo orientativo para decidir mejor con tus profesionales.
- 46–50 s: Tu casa, antes de construirla. Probá la demo.

Texto para publicar:
Tu casa en 3D ahora es todavía más interactiva. Compará terminaciones en vivo, arrastrá aires acondicionados a otra pared, mové puntos de acceso Wi-Fi en 5 y 2,4 GHz, agregá y girá cámaras y sensores, mirá cada pared de frente con sus caños y cajas, y consultá dudas rápidas en «Preguntale a la casa». Todo orientativo, para decidir mejor con tus profesionales antes de empezar la obra. Probá la demo.
