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
