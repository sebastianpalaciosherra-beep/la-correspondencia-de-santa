# GEMINI.md — Reglas Maestras del Proyecto

> **Documentos fuente:** Consulta siempre [SPEC.md](./SPEC.md), [DESIGN.md](./DESIGN.md), [specs/implementation-plan.md](./specs/implementation-plan.md) y las skills en `.agents/skills/` antes de implementar cambios.

## Prioridad Visual Absoluta
- **`DESIGN.md` tiene prioridad absoluta** sobre cualquier regla genérica, estilo oscuro o estética SaaS que provenga de skills externas. La estética obligatoria es **"Mundo Pop 3D / Pixar Navideño"** (luminosa, saturada, táctil y fiel a `docs/referencia-ui.jpeg`).

## Stack y Arquitectura Next.js
- **Framework:** Next.js App Router + TypeScript estricto + Tailwind CSS v4 (`output: 'standalone'` para Cloud Run en puerto `8080`).
- **3D y Animaciones:** `three`, `@react-three/fiber`, `@react-three/drei` (Draco), `gsap`, `canvas-confetti`, `lucide-react`, `zod`.
- **Server vs Client Components:**
  - Mantén páginas raíz, layouts y API routes como **Server Components / Server Handlers** por defecto.
  - Usa `'use client'` **únicamente** en los componentes de Canvas 3D (`src/components/3d/*`) y en la interfaz interactiva (`src/components/ui/*`).
  - Nunca importes código del servidor o secretos en componentes cliente.

## Contrato del Backend (`src/app/api/carta/route.ts` + `src/lib/santa.ts`)
- Valida todas las entradas con **Zod** (`nombre`, `ciudad`, `carta` máx. 500 caracteres, más campos creativos opcionales).
- Expone `POST /api/carta` (crea la carta, genera respuesta y la almacena) y `GET /api/carta` (devuelve cartas recientes y contador).
- Aísla la lógica de respuesta en `generarRespuesta(input)` dentro de `src/lib/santa.ts`. En esta etapa usa plantillas cálidas en español y almacenamiento en memoria del servidor (sin API keys), lista para reemplazar solo `generarRespuesta` por `@google/genai` y el store por Firestore en el Día 8 sin tocar el frontend.

## Asignación de Personajes 3D y Extensibilidad
- Los 4 modelos optimizados viven en `public/models/` y se indexan en `public/models/manifest.json` y `src/lib/models.ts`:
  - **`duende.glb`:** Junto al Buzón de Santa en el Hero (`Tu Carta`).
  - **`oso-polar.glb`:** En `Muro Navideño / Cartas recientes`.
  - **`santa.glb`:** Al revelar la **Postal de Santa** y en `Mis Respuestas`.
  - **`reno.glb`:** En `Radar de Santa`.
  - **`Taller de Duendes`:** Selector 2x2 con los 4 personajes (12 animaciones).
- Todos los personajes conservan sus **3 clips de animación** (`idle`, `interact`, `celebrate`) con transición suave (`crossfade`) y normalización de suelo con `Box3`.

## Presupuesto de Rendimiento y Verificación
- **Objetivo:** **60 FPS** fluidos en desktop y móvil.
- Configura `<Canvas dpr={[1, 2]}>` (nunca `dpr` ilimitado), compresión Draco, texturas <= 1024px y partículas de nieve ligeras respetando `prefers-reduced-motion`.
- Diseño **mobile-first** legible y táctil (sin texto recortado ni controles inaccesibles en 390px).
- Ejecuta `npm run build` sin errores y valida visualmente desktop y móvil antes de cerrar cada hito.
