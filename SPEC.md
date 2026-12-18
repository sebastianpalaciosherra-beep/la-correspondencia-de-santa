# SPEC.md — La Correspondencia de Santa - Polo Norte 3D

## Objetivo

Construir **La Correspondencia de Santa - Polo Norte 3D** (*Correo de Santa*), una experiencia web interactiva estilo "Mundo Pop 3D / Pixar Navideño" de nivel Awwwards donde las personas escriben su carta al Polo Norte, la personalizan con estampillas, stickers y sello de lacre, la envían con coreografía animada hacia un buzón 3D acompañado de personajes animados en Three.js, y reciben en segundos una **Postal de Santa** personalizada, además de poder explorar el Radar de Santa, el Muro Navideño (cartas recientes), el Taller de Duendes y Mis Respuestas.

En esta etapa (Días 1 al 9), la aplicación funciona de punta a punta en Google Cloud Run (`correspondencia-santa` en `us-central1`, proyecto `gdp-event-4msvfd`) conectando el cerebro de Santa con **Gemini Enterprise Agent Platform (Vertex AI)** mediante `@google/genai` y autenticación IAM/ADC sin API keys, manteniendo un respaldo elegante por plantillas y dejando lista la arquitectura para conectar Firestore en los Días 10–11.

## Stack técnico

- **Framework:** Next.js (App Router) con TypeScript estricto y `output: 'standalone'`.
- **Estilos:** Tailwind CSS v4 (`@tailwindcss/postcss`) + `clsx` + `tailwind-merge`.
- **3D / WebGL:** `three`, `@types/three`, `@react-three/fiber`, `@react-three/drei` (con soporte Draco y normalización por `Box3`).
- **Animaciones y microinteracciones:** `gsap` + `canvas-confetti` (`@types/canvas-confetti`) + partículas de nieve respetando `prefers-reduced-motion`.
- **Iconografía:** `lucide-react`.
- **Validación:** `zod`.
- **IA Generativa:** `@google/genai` configurado con `vertexai: true` (Vertex AI / Gemini Enterprise Agent Platform), `GOOGLE_CLOUD_LOCATION=global`, `GEMINI_MODEL=gemini-3.8-flash` (con respaldo automático a `gemini-2.5-flash` / plantillas), límite `maxOutputTokens: 1200` y personalidad `SANTA_SYSTEM_PROMPT` (Día 8 + Día 9).
- **Despliegue:** Docker multi-etapa (puerto `8080`, `0.0.0.0`) para Google Cloud Run (`gdp-event-4msvfd`, región `us-central1`, servicio `correspondencia-santa`).

## Funcionalidades

0. **Tarjeta de Presentación Interactiva (`WelcomeInvitationCard.tsx`):**
   - Invitación postal física artesanal de colección al abrir la app (persistida en `sessionStorage` para no bloquear recargas en la misma pestaña, y reabrible en cualquier momento al hacer clic en el logo `Correo de Santa` del navbar).
   - Incluye pliegue superior sutil de sobre postal con marco aéreo, textura de papel algodón (`CottonPaperTexture.tsx`), membrete tipográfico (`CORREO OFICIAL DEL POLO NORTE · 2026`), selector compacto `ES / EN`, matasellos circular inclinado con la fecha actual, estampilla decorativa vectorial, toggle `Entrar con música navideña`, botón protagonista de sello de lacre 3D `Romper Sello y Entrar` (sin emojis ni chispas internas) con coreografía GSAP + inicio suave de la pista acústica, y acceso limpio `Entrar sin presentación`.
1. **Formulario de carta (`Tu Carta`):**
   - **3 campos obligatorios:** `nombre` (`De:`), `ciudad` (`Ciudad:`) y `carta` (máximo **500 caracteres** con contador visible).
   - **Chips de sugerencias rápidas** para inspirar la redacción de la carta con un clic.
   - **Extras creativos opcionales:** `edad / categoría` (selector), slider de comportamiento (`Travieso` -> `¡Súper Bueno!` con estrella sonriente), **Estampillas Navideñas** (4 opciones ilustradas con valor postal en una línea + 5ª estampilla secreta **`Trineo de Oro`** desbloqueable en el minijuego), **Stickers para Decorar** (bastón, pino, copo, regalo) y **3 Sellos de Lacre** (`Rojo Santa`, `Oro Mágico`, `Verde Duende`).
   - Tarjetas de papelería crema (`WelcomeInvitationCard`, `LetterFormCard` y `PostcardView`) con textura sutil de papel algodón (`opacity: 0.035`).
2. **Estado de carga y envío animado:**
   - Al enviar (`¡Sellar y Enviar a Santa!`), se muestra el estado explícito **`"Los elfos están entregando tu carta..."`** acompañado de la animación GSAP del sello de lacre, el sobre sellado volando hacia el buzón 3D y un tracker elegante de **4 pasos** (`Sellando con lacre` -> `Verificando en el Taller` -> `Entregando a Santa` -> `Respuesta lista`).
3. **Postal de Santa y Certificado Oficial:**
   - Respuesta cálida y personalizada con conmutador interno de 2 pestañas: **`Postal de Santa`** (borde aéreo, matasellos del Polo Norte, folio `PN-2026-XXXX`, tipografía manuscrita y firma `"Santa Claus, Polo Norte"`) y **`Certificado Oficial`** (diploma dorado con medalla `Lista Dorada` / `Gran Corazón` / `Espíritu Travieso`), revelada junto a `santa.glb` animado.
   - Botones **`Descargar Postal (PNG)`** y **`Descargar Certificado (PNG)`** generados en Canvas 2D con stickers y sellos vectoriales (cero emojis nativos), más guardado automático en `localStorage` para `Mis Respuestas`.
4. **Cartas recientes, música y vistas del Navbar:**
   - Sección y muro alimentados desde `GET /api/carta`, con búsqueda en vivo por nombre/ciudad y botón `Enviar destello` conectado a `PATCH /api/carta` (con actualización optimista y límite de 1 destello por carta por sesión).
   - Navegación superior en píldora blanca translúcida con **6 pestañas concisas** (`Carta`, `Radar`, `Muro`, `Taller`, `Trineo`, `Postales` / `Letter`, `Radar`, `Wall`, `Studio`, `Game`, `Postcards`) en una sola fila sin scrollbar en escritorio (y desplazamiento táctil oculto `scrollbar-none` en móvil), más guirnalda interactiva SVG (`HolidayGarland.tsx`) con focos vintage sensibles al cursor/clic y nieve ambiental ligera (`AmbientSnow.tsx`):
     - `Carta` (vista principal con Buzón Rojo 3D animado + `duende.glb`, y cambio a `santa.glb` al revelar la Postal de Santa).
     - `Radar` (globo terráqueo 3D con 6 destinos clicables, distancia al Polo Norte, hora local, botón `Enviar destello a Rodolfo` con onda dorada, aurora boreal, cuenta regresiva a Navidad y `reno.glb` con sus 3 poses).
     - `Muro` / Cartas recientes (buscador, destellos en vivo, scrollbars estilizados `.santa-scroll` y `oso-polar.glb`).
     - `Taller` (estudio 3D con cuadrícula 2x2 de los 4 personajes, sus **11 animaciones** limpias, 3 ambientes de iluminación `Día Ártico` / `Atardecer Dorado` / `Aurora Nocturna`, selector de intensidad de nieve y captura PNG con marco postal opcional).
     - `Trineo` — Minijuego Arcade **`Trineo Express 2.0`** (`src/components/game/SleighExpressGame.tsx`, `sleigh-types.ts`, `sleigh-renderer.ts`): Canvas 2D a 60 FPS (`devicePixelRatio`) con cielo ártico parallax de 2 capas, controlable con mouse, teclado (`←`/`→`, `A`/`D`), toque móvil y pausa (`P`/`Esc`); selector de **4 personajes jugables** persistido en `localStorage` (`Santa Claus`, `Duende`, `Rodolfo` y `Oso Bimbo`) con diseño vectorial propio y habilidad única; selector de **2 modos** (**Supervivencia** con dificultad progresiva/galletas y **Contrarreloj** con `+5s` por estrella y `+3s` cada 10 rachas); **3 power-ups tácticos** (*Imán Mágico*, *Campana de Hielo* y *Multiplicador 2X*), modo *Fiebre Navideña* (`x10+`), avisos anticipados de carbón, **sistema de 3 misiones activas + rangos postales** (`correoSanta:sleighMissions:v1`), récords por modo y desbloqueo no intrusivo de la **Estampilla Secreta `"Trineo de Oro"`** al superar **150 puntos**.
     - `Postales` / Mis Respuestas (barra horizontal deslizable con `.santa-scroll`, estado vacío estilo álbum postal de colección con dos espacios punteados, `santa.glb`, Postal + Certificado Oficial).
   - Controles globales en navbar: botón `Música` con panel flotante compacto para 2 pistas reales (`navidad-suave.mp3` y `navidad-festiva.mp3`), reproducción continua con fade-in/out de 300ms, slider de volumen (`0%–100%`), presets (`Bajo` 25%, `Medio` 60%, `Alto` 100%), `Mute`, y switches independientes persistidos en `localStorage`: **`Efectos de botones (SFX)`** (`src/lib/sfx.ts`), **`Luces navideñas`** y **`Nieve ambiental`**, más selector de idioma `ES / EN`.
5. **Entorno 3D interactivo y extensible:**
   - Escena 3D optimizada a 60 FPS con los 4 personajes optimizados (`duende.glb` con 2 clips limpios `human_000073` + `human_000066` tras eliminar `human_000010`; `santa.glb`, `oso-polar.glb` y `reno.glb` con 3 clips cada uno — **11 animaciones en total**), transición `crossfade`, hitbox de baja geometría y `OrbitControls` con damping.
   - Registro centralizado de personajes en `public/models/manifest.json` y `src/lib/models.ts`, más precarga Draco en segundo plano.
   - Visor de diagnóstico `/test-3d` para verificar iluminación, alineación al suelo (`Box3`) y las 11 animaciones.

## Estructura de archivos

```text
.
├── .agents/
│   └── skills/
│       ├── threejs-r3f-characters/SKILL.md
│       ├── gsap-magical-ux/SKILL.md
│       ├── santa-api-cloudrun/SKILL.md
│       └── ... (skills verificadas de skills.sh)
├── docs/
│   └── referencia-ui.jpeg
├── public/
│   ├── audio/
│   │   ├── navidad-suave.mp3         # Pista acústica suave
│   │   └── navidad-festiva.mp3       # Pista guitarra festiva
│   ├── draco/                        # Decodificadores Draco locales
│   └── models/
│       ├── manifest.json
│       ├── duende.glb
│       ├── santa.glb
│       ├── oso-polar.glb
│       └── reno.glb
├── scripts/
├── specs/
│   └── implementation-plan.md
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── audio-status/route.ts # Detecta pistas disponibles en public/audio/
│   │   │   └── carta/route.ts        # POST, GET y PATCH /api/carta
│   │   ├── test-3d/
│   │   │   └── page.tsx              # Visor de verificación de modelos y 11 animaciones
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx                  # Aplicación principal (Server Component)
│   ├── components/
│   │   ├── 3d/                       # Dioramas 3D por vista (Hero, Delivery, Radar, Taller, Muro)
│   │   ├── game/                     # SleighExpressGame, sleigh-types, sleigh-renderer (Canvas 2D a 60 FPS)
│   │   └── ui/                       # WelcomeInvitationCard, HolidayGarland, AmbientSnow, CottonPaperTexture, Navbar, formulario, postal, vistas
│   └── lib/
│       ├── audio.ts                  # Reproductor HTML5 de 2 pistas con fade y volumen
│       ├── certificate-canvas.ts     # Generador de Certificado Oficial PNG en Canvas 2D
│       ├── i18n.ts                   # Diccionario ES / EN, destinos Radar y catálogos
│       ├── models.ts                 # Registro tipado de los 4 personajes (11 animaciones)
│       ├── postcard-canvas.ts        # Generador de Postal PNG en Canvas 2D (vectorial)
│       ├── santa.ts                  # Validación Zod, store en memoria, destellos y generarRespuesta()
│       ├── sfx.ts                    # Motor procedural Web Audio para SFX táctiles de botones
│       └── workshop-frame-canvas.ts  # Compositor de marco postal para fotos del Taller 3D
├── AGENTS.md
├── DESIGN.md
├── Dockerfile
├── GEMINI.md
├── SPEC.md
├── .dockerignore
├── .gcloudignore
├── .gitignore
├── next.config.ts
└── package.json
```

## Cómo correr en local

```bash
npm install
npm run dev
```

Luego abre `http://localhost:3000` (y `http://localhost:3000/test-3d` para inspeccionar los modelos 3D).

Para validar producción en local:

```bash
npm run build
npm run start
```

## Cómo desplegar en Cloud Run

Asegúrate de tener seleccionado el proyecto `gdp-event-4msvfd` en `gcloud` y ejecuta desde la raíz del repositorio (protegida por `.gcloudignore` para no subir `Personajes 3D/` ni `raw-assets/`):

```bash
gcloud config set project gdp-event-4msvfd
gcloud run deploy correspondencia-santa --source . --region us-central1 --allow-unauthenticated --update-env-vars GOOGLE_CLOUD_PROJECT=gdp-event-4msvfd,GOOGLE_CLOUD_LOCATION=global,GEMINI_MODEL=gemini-3.8-flash
```

## Decisiones tomadas

- **Cerebro IA de Santa sin API Keys (`src/lib/santa.ts`):** `generarRespuesta({ nombre, ciudad, carta, ... })` utiliza `@google/genai` con `vertexai: true`, leyendo `GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION` (`global`) y `GEMINI_MODEL` (`gemini-3.8-flash`), autenticado con ADC en local y la cuenta de servicio (`roles/aiplatform.user`) en Cloud Run. El `SANTA_SYSTEM_PROMPT` (Día 9) garantiza respuestas cálidas, ingeniosas y bilingües (ES/EN) en máximo 2 párrafos cortos (`maxOutputTokens: 1200` para cubrir razonamiento interno y salida completa), con fallback automático a plantillas cálidas si falta ADC o hay error de cuota.
- **Compatibilidad del endpoint `/api/carta`:** `POST /api/carta` devuelve `{ carta, totalHoy, respuesta }` para mantener 100% compatible el frontend *Boutique Postal* y cualquier prueba directa que lea `respuesta`.
- **Almacenamiento temporal en servidor:** Las cartas y sus respuestas se guardan en un almacén en memoria en el servidor (con un conjunto inicial de cartas de muestra) para habilitar `GET /api/carta` y el Muro Navideño hasta la integración de Firestore (Día 10–11).
- **Optimización 3D conservando 11 clips:** Los `.glb` originales de Hyper3D (Rodin) se optimizan conservando sus animaciones limpias por personaje, materiales PBR y compresión Draco + texturas WebP <= 1024px.

## Pendientes (Días 10–12)

- **Persistencia permanente (Días 10–11):** Reemplazar el almacén en memoria por Google Cloud Firestore (`@google-cloud/firestore`) manteniendo la misma interfaz del repositorio de cartas.
