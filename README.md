# La Correspondencia de Santa — Polo Norte 3D

Experiencia web interactiva navideña estilo **"Mundo Pop 3D / Boutique Postal del Polo Norte"** donde las personas redactan su carta a Santa, la personalizan con estampillas, stickers vectoriales y sello de lacre, la envían hacia un buzón 3D animado y reciben en segundos una **Postal de Santa**, un **Certificado Oficial** descargable en PNG y la **voz narrativa de Santa Claus** generada con Gemini TTS.

---

## Entrega Día 12 — Datos Oficiales del Proyecto

- **URL en producción (Cloud Run):** https://correspondencia-santa-403978311526.us-central1.run.app
- **Servicio de datos:** **Cloud Firestore** (Edición **Standard**, modo **Native**, base `(default)` en `us-central1`, colección `cartas`, acceso exclusivo desde backend vía IAM `roles/datastore.user` y Application Default Credentials / ADC sin llaves JSON ni SDK cliente web).

### `SANTA_SYSTEM_PROMPT`

```text
Eres Santa Claus escribiendo desde la Oficina Central del Polo Norte (Taller de Duendes · Km 0).
Tono: cálido, mágico, cercano, ingenioso y con humor navideño encantador, como un maestro artesano postal que disfruta leer cada carta junto a la chimenea con chocolate caliente mientras los elfos preparan el trineo.

Reglas:
- Responde siempre en el mismo idioma en que esté escrita la carta del usuario (español por defecto; si la carta está en inglés, responde en inglés).
- Dirígete al remitente por su nombre o apodo e integra algún detalle específico de lo que pidió o contó en su carta, así como su ciudad.
- Menciona de forma natural a los elfos del taller, a Rodolfo, al Oso Bimbo o al trineo mágico.
- Sé breve y entrañable (máximo 2 párrafos cortos, menos de 110 palabras en total) para que luzca perfecto en la postal impresa.
- No repitas la firma "Santa Claus, Polo Norte" al final porque la postal ya la imprime debajo.
- Nunca rompas el personaje ni menciones que eres una inteligencia artificial o modelo de lenguaje.
```

---

## Descripción y Stack Técnico

- **Framework Web:** Next.js 15 (App Router), React 19, TypeScript estricto y Tailwind CSS v4 (`output: 'standalone'`).
- **IA Generativa y Voz (Vertex AI):** `@google/genai` (Google Gen AI SDK con `vertexai: true` y autenticación IAM/ADC) para generar respuestas bilingües (ES/EN) con Gemini (`gemini-3.8-flash` con respaldo automático) y narración de voz de Santa con **Gemini TTS** (`POST /api/santa-voz`).
- **Persistencia en la Nube:** **Cloud Firestore** (`@google-cloud/firestore` solo en servidor vía ADC) almacenando cartas y respuestas en la colección `cartas` con `FieldValue.serverTimestamp()`.
- **Gráficos 3D y Animaciones:** **Three.js**, `@react-three/fiber` y `@react-three/drei` (modelos `.glb` con compresión Draco y 11 clips de animación para Duende, Santa, Oso Polar y Rodolfo), `gsap` y `canvas-confetti`.
- **Despliegue:** Contenedor Docker multi-etapa ejecutándose en **Google Cloud Run** (`gdp-event-4msvfd`, región `us-central1`, servicio `correspondencia-santa`).

---

## Funcionalidades Principales

1. **Tu Carta & Postal de Santa:** Formulario con validaciones Zod, selector de estampillas (incluyendo la estampilla secreta *Trineo de Oro*), stickers vectoriales, sellos de lacre, envío animado con GSAP hacia el buzón 3D, Postal de Santa, Certificado Oficial descargable en PNG y reproducción de voz con Gemini TTS.
2. **Buzón Público (`Cartas recientes`):** Conectado a `GET /api/cartas` (lectura directa de Cloud Firestore ordenada por `createdAt` descendente, límite 20) con actualización automática al enviar una carta y botón manual **"Actualizar buzón"**.
3. **Radar de Santa en Vivo:** Globo terráqueo 3D interactivo con destinos globales, hora local, cuenta regresiva a Navidad y `reno.glb`.
4. **Muro Navideño & Taller de Duendes (Estudio 3D):** Búsqueda en vivo, destellos e inspección interactiva de los 4 personajes 3D con captura fotográfica PNG.
5. **Trineo Express 2.0:** Minijuego arcade en Canvas 2D a 60 FPS con modos *Supervivencia* y *Contrarreloj*, 4 personajes jugables, misiones y desbloqueo de la estampilla secreta *Trineo de Oro*.

---

## Endpoints del Backend

| Ruta | Método | Descripción |
| :--- | :--- | :--- |
| `/api/carta` | `POST` | Valida la carta con Zod, genera la respuesta con Gemini en Vertex AI y guarda el documento en Cloud Firestore (`cartas`) con manejo resiliente de errores. |
| `/api/cartas` | `GET` | Consulta las últimas 20 cartas persistidas en Cloud Firestore (`force-dynamic`) devolviendo únicamente `id`, `nombre`, `ciudad`, `respuesta` y `createdAt`. |
| `/api/santa-voz` | `POST` | Genera el audio narrado de Santa mediante Gemini TTS en Vertex AI. |
| `/api/health` | `GET` | Health check del servicio (`{ ok: true }`). |

---

## Ejecución en Local

```bash
npm install
npm run dev
```

Abre `http://localhost:3000` (y `http://localhost:3000/test-3d` para inspeccionar los modelos 3D).

Para validar tipos y build de producción:

```bash
npm run typecheck
npm run build
```

---

## Despliegue en Google Cloud Run

```bash
gcloud run deploy correspondencia-santa --source . --region us-central1 --project gdp-event-4msvfd --allow-unauthenticated --update-env-vars GOOGLE_CLOUD_PROJECT=gdp-event-4msvfd
```
