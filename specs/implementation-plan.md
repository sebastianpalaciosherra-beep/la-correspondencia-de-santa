# Plan de Implementación — La Correspondencia de Santa (Fase 2 y Cloud Run)

Este plan parte de la **Fase 1 completada** (modelos 3D optimizados con 9 animaciones, stack instalado, visor `/test-3d`, documentación maestra y configuración Docker/Cloud Run).

## Hito 1: Backend desacoplado y contrato de datos
- **Objetivo:** Implementar `src/lib/santa.ts` y `src/app/api/carta/route.ts` según `.agents/skills/santa-api-cloudrun/SKILL.md`.
- **Entregables:**
  - Esquema Zod (`nombre`, `ciudad`, `carta` <= 500 chars, y opcionales `edadCategoria`, `comportamiento`, `estampilla`, `stickers`, `selloLacre`).
  - Almacén en memoria del servidor con semilla inicial de cartas navideñas realistas en español.
  - Función pura/aislada `generarRespuesta(input)` con plantillas cálidas que citen `nombre`, `ciudad` y elementos navideños (elfos, Rodolfo, trineo, taller).
  - Endpoints `POST /api/carta` (201 con carta + respuesta + código de seguimiento) y `GET /api/carta` (listado reciente + total del día).
- **Verificación:** Peticiones `GET` y `POST` válidas e inválidas (400 en Zod) verificadas en local y `npm run build` sin errores.

## Hito 2: Sistema visual base, tipografías y layout responsive
- **Objetivo:** Configurar `globals.css`, `layout.tsx`, fuentes (`Fredoka`, `Plus Jakarta Sans`, `Caveat`) y el lienzo atmosférico "Mundo Pop 3D / Pixar Navideño" fiel a `DESIGN.md` y `docs/referencia-ui.jpeg`.
- **Entregables:**
  - Tokens CSS de paleta Ártico / Rojo Caramelo / Papel Crema / Oro Mágico.
  - Navbar superior en píldora blanca translúcida (`Tu Carta`, `Radar de Santa`, `Muro Navideño`, `Taller de Duendes`, `Mis Respuestas`, badge de notificación, `Música`, `ES / EN`).
  - Luces navideñas superiores, fondo degradado ártico, nubes suaves y sistema ligero de nieve respetando `prefers-reduced-motion`.
- **Verificación:** Inspección visual en 1440px (desktop) y 390px (móvil) sin desbordamientos horizontales ni pérdida de contraste.

## Hito 3: Escena 3D interactiva y personajes animados
- **Objetivo:** Construir los componentes en `src/components/3d/` respetando `.agents/skills/threejs-r3f-characters/SKILL.md`.
- **Entregables:**
  - Wrapper genérico `Personaje3D` alimentado por `src/lib/models.ts` (listo para añadir `duende.glb` en 1 línea).
  - Escena principal con `oso-polar.glb` junto al `BUZÓN DE SANTA` 3D, regalos y letrero `POLO NORTE · KM 0`.
  - Instancias dedicadas para `santa.glb` (entrega de Postal de Santa y `Mis Respuestas`) y `reno.glb` (`Radar de Santa`), usando sus 3 clips (`idle`, `interact`, `celebrate`) con `crossfade`.
  - `<Canvas dpr={[1, 2]}>` optimizado para 60 FPS en desktop y móvil.
- **Verificación:** Cambio fluido de animaciones al interactuar/enviar, pies alineados al suelo y cero fugas WebGL al cambiar de vista.

## Hito 4: Formulario de Carta, Coreografía GSAP y Postal de Santa
- **Objetivo:** Implementar la experiencia principal de envío y respuesta siguiendo `.agents/skills/gsap-magical-ux/SKILL.md`.
- **Entregables:**
  - Tarjeta `Mi Carta para Santa` con marco de correo aéreo, matasellos `POLO NORTE - OFICINA CENTRAL`, chips de sugerencias rápidas, hoja rayada (500 chars), slider estrella `Travieso -> ¡Súper Bueno!`, estampillas, stickers y 3 sellos de lacre.
  - Coreografía GSAP: sellado con lacre, estado `"Los elfos están entregando tu carta..."`, vuelo del sobre al buzón y confeti al completar.
  - Vista de **Postal de Santa** con borde postal, tipografía manuscrita y firma `"Santa Claus, Polo Norte"` junto a `santa.glb` celebrando.
- **Verificación:** Flujo completo de envío -> animación -> Postal de Santa -> actualización en tiempo real de `Cartas recientes` y badge de `Mis Respuestas`.

## Hito 5: Vistas secundarias, audio, i18n ES/EN y verificación final
- **Objetivo:** Completar `Radar de Santa`, `Muro Navideño`, `Taller de Duendes`, `Mis Respuestas`, música ambiental opcional y selector `ES / EN`.
- **Entregables:**
  - Todas las pestañas del navbar funcionales y conectadas al estado real y `GET /api/carta`.
  - Validación completa en desktop (1440px) y móvil (390px) usando `/browser`.
  - Ejecución limpia de `npm run build` y prueba de contenedor Docker en puerto `8080`.
- **Verificación Cloud Run:**
  ```bash
  gcloud run deploy correspondencia-santa --source . --region us-central1 --allow-unauthenticated
  ```
  Verificar URL pública en `us-central1`, carga de `/models/*.glb` y envío real de una carta en producción.
