---
name: santa-api-cloudrun
description: Contrato del backend de cartas (/api/carta), lógica desacoplada de respuesta en src/lib/santa.ts y checklist de empaquetado standalone para Google Cloud Run (gdp-event-4msvfd, us-central1).
---

# Santa API & Cloud Run Deploy

Usa esta skill siempre que trabajes en `src/app/api/carta/route.ts`, `src/lib/santa.ts`, `Dockerfile`, `.gcloudignore` o `next.config.ts`.

## 1. Contrato de `src/lib/santa.ts`
- **Validación Zod (`cartaSchema`):**
  - `nombre`: `z.string().trim().min(1).max(60)`
  - `ciudad`: `z.string().trim().min(1).max(80)`
  - `carta`: `z.string().trim().min(5).max(500)`
  - Opcionales con valores por defecto seguros:
    - `edadCategoria`: `z.string().trim().max(40).optional()`
    - `comportamiento`: `z.number().min(0).max(100).default(85)`
    - `estampilla`: `z.enum(['santa', 'reno', 'arbol', 'estrella']).default('santa')`
    - `stickers`: `z.array(z.string().max(32)).max(6).default([])`
    - `selloLacre`: `z.enum(['rojo-santa', 'oro-magico', 'verde-duende']).default('rojo-santa')`
- **Función aislada `generarRespuesta(input)`:**
  - Firma estable y asíncrona (`Promise<RespuestaSanta>`) para poder sustituir su implementación interna por `@google/genai` en el Día 8 **sin modificar el endpoint ni el frontend**.
  - En esta fase genera respuestas cálidas en español que mencionan `nombre`, `ciudad` y referencias a los elfos, Rodolfo o el trineo, con firma `"Santa Claus, Polo Norte"`.
- **Almacenamiento en memoria del servidor:**
  - Mantén un `globalThis.__santaLettersStore` (para sobrevivir HMR en desarrollo) inicializado con 4-6 cartas navideñas de muestra y un contador base (`142850` + nuevas cartas) para alimentar `GET /api/carta`.

## 2. Contrato de `src/app/api/carta/route.ts`
- `POST /api/carta`:
  - Parsea JSON de forma segura (`try/catch`), valida con `cartaSchema`.
  - Si falla validación -> `400` con `{ error: 'Datos inválidos', details: ... }`.
  - Ejecuta `await generarRespuesta(parsed)`, guarda la carta + respuesta con ID único y timestamp ISO, y responde `201`.
- `GET /api/carta`:
  - Devuelve `{ cartas: [...], totalHoy: number }` ordenado de la más reciente a la más antigua (límite configurable, ej. últimas 20).
- **Cero secretos requeridos:** No exigir `GEMINI_API_KEY` ni credenciales GCP en esta etapa.

## 3. Checklist Google Cloud Run (`gdp-event-4msvfd` / `us-central1`)
- `next.config.ts` debe tener `output: 'standalone'`.
- `Dockerfile` multi-etapa (`deps` -> `builder` -> `runner`) ejecutando `node server.js` en `HOSTNAME=0.0.0.0` y `PORT=8080`.
- `.gcloudignore` y `.dockerignore` **deben excluir obligatoriamente**:
  - `node_modules`
  - `.next`
  - `.git`
  - `.env*`
  - `Personajes 3D/`
  - `raw-assets/`
- Comando oficial de despliegue:
  ```bash
  gcloud run deploy correspondencia-santa --source . --region us-central1 --allow-unauthenticated
  ```
