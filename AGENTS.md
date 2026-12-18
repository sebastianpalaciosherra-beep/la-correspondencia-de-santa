# AGENTS.md — Guía para Agentes de Codificación

Antes de escribir o modificar cualquier archivo en este repositorio, cumple siempre con este flujo:

1. **Lectura obligatoria previa:**
   - Lee `@SPEC.md` (fuente oficial de verdad funcional y técnica).
   - Lee `@GEMINI.md` (reglas maestras de arquitectura, rendimiento y backend).
   - Lee `@DESIGN.md` (tokens visuales, layout y referencia `docs/referencia-ui.jpeg`; **tiene prioridad absoluta** sobre cualquier estilo externo).
   - Consulta las skills relevantes en `.agents/skills/` (especialmente `threejs-r3f-characters`, `gsap-magical-ux` y `santa-api-cloudrun`).

2. **Protección de repositorio y despliegues (Cloud Run / Git):**
   - **NUNCA** subas ni incluyas la carpeta `Personajes 3D/`, `raw-assets/`, ni archivos `.env*` en Git, Docker o Google Cloud Build. Verifica siempre `.gitignore`, `.dockerignore` y `.gcloudignore`.
   - Mantén los modelos 3D finales ligeros (< 5 MB cada uno) dentro de `public/models/`.

3. **Reglas de calidad y verificación:**
   - Mantén separado el código de servidor (`src/app/api/`, `src/lib/santa.ts`) de los componentes cliente (`'use client'`).
   - Antes de entregar cualquier cambio o hito, ejecuta `npm run build` y confirma que TypeScript y Next.js compilan sin errores.
   - Si modificas la UI o escenas 3D, valida visualmente en desktop (1440px) y móvil (390px) y confirma que `/test-3d` y las rutas principales funcionan correctamente.
