# DESIGN.md — Correo de Santa (Mundo Pop 3D / Pixar Navideño)

> Referencia visual principal: [docs/referencia-ui.jpeg](./docs/referencia-ui.jpeg). Este sistema de diseño descarta cualquier tema oscuro editorial y establece una estética luminosa, táctil, cálida y alegre de nivel Awwwards.

## Concepto Visual
**Mundo Pop 3D / Boutique Postal del Polo Norte:** Un cielo ártico brillante sobre nieve suave y mullida, con un buzón rojo artesanal, adornos brillantes, guirnaldas de luces cálidas y tarjetas de papelería aérea con bordes translúcidos (`border-white/60`), `backdrop-blur-md`, acentos en oro champagne (`#D99B26` / `#F5B731`) y sistema 100% vectorial de íconos (cero emojis nativos del sistema operativo). Debe sentirse mágico, refinado y pulido tanto en escritorio como en teléfono móvil.

## Paleta de Color (Tokens)
- **Cielo Ártico (degradado principal):** `#1E88E5` -> `#64B5F6` -> `#E1F5FE`
- **Rojo Buzón / Caramelo:** `#E53935` (sombra/hover `#D32F2F`)
- **Papel Carta Crema:** `#FFFBF2` (hoja secundaria `#F6ECDA`, borde `#E8DCC6`)
- **Oro Mágico:** `#FFB300` -> `#FFD54F`
- **Verde Pino:** `#2E7D32` (acento claro `#43A047`)
- **Tinta Oscura (texto sobre papel):** `#2D1B18` (texto secundario `#6D544E`)
- **Blanco Nieve (superficies y navbar):** `#FFFFFF` / `rgba(255, 255, 255, 0.88)`

## Tipografía (Google Fonts)
- **Display / Títulos:** `Fredoka` y `Baloo 2` (600, 700 — bordes redondeados y amigables con sombra suave sobre el cielo).
- **Interfaz y Controles:** `Plus Jakarta Sans` (400, 500, 600, 700).
- **Manuscrita (Carta y Postal de Santa):** `Caveat` o `Kalam` (500, 600, 700).

## Layout y Componentes Clave (fiel a `docs/referencia-ui.jpeg`)

### 1. Navbar Superior, Guirnalda Interactiva y Nieve Ambiental
- **Guirnalda vectorial SVG (`HolidayGarland.tsx`):** Cable oscuro curvo continuo en el borde superior del viewport y de la tarjeta de bienvenida, con casquillos metálicos y focos vintage cálidos (`#FFF3C4`, `#F5B731`, `#E03A2F`, `#1E7F4B`) de parpadeo lento tipo vela y destello + campanilla cristalina al pasar el cursor o hacer clic.
- **Nieve ambiental (`AmbientSnow.tsx`):** Copos finos y lentos en Canvas 2D ligero sobre el cielo azul respetando `prefers-reduced-motion`, activables desde el popover de `Música`.
- **Izquierda:** Logo insignia **"Correo de Santa"** con gorro navideño, campanas doradas y subtítulo en una sola línea (`OFICINA POSTAL · POLO NORTE`).
- **Centro:** Píldora blanca translúcida (`backdrop-blur-md`, sombra suave) con **6 vistas concisas** en una fila sin barra de desplazamiento en escritorio (`scrollbar-none` en móvil):
  1. `Carta` (activa en píldora roja `#E53935` con estrellita dorada)
  2. `Radar`
  3. `Muro`
  4. `Taller`
  5. `Trineo` (minijuego arcade *Trineo Express*)
  6. `Postales`
- **Derecha:** Campana de notificaciones con badge rojo sin recortes, botón dorado brillante `Música` (con switches para `SFX`, `Luces navideñas` y `Nieve ambiental`) y botón circular `ES / EN`.
- **Textura y Scrollbars:** Grano artesanal de papel algodón (`opacity: 0.035`) en todas las tarjetas de papelería crema (`WelcomeInvitationCard`, `LetterFormCard` y `PostcardView`), más scrollbars delgados y translúcidos (`.santa-scroll`) en listas y tiras horizontales.

### 2. Hero de 2 Columnas (Escena 3D + Tarjeta de Carta)
Fondo de escena invernal 3D con nieve sutil que respete `prefers-reduced-motion` y nunca comprometa los 60 FPS ni la legibilidad:
- **Columna Izquierda (Escena Ártica y Buzón 3D):**
  - Título gigante blanco con sombra suave: **`¡Envía tu carta al Polo Norte!`**
  - Subtítulo claro: `Escribe tus deseos, séllala con lacre y recibe la respuesta de Santa en segundos.`
  - Píldora contadora en vivo: `142,850 cartas recibidas hoy` (actualizada dinámicamente con `GET /api/carta`).
  - **Escenario 3D interactivo:** Buzón rojo 3D **`BUZÓN DE SANTA`** con detalles dorados, nieve en la parte superior, regalos envueltos, bastones de caramelo, sobres alados volando hacia el cielo, letrero `POLO NORTE · KM 0` / `Taller de Santa` y nuestro personaje **`duende.glb`** animado reaccionando al usuario.
- **Columna Derecha (Tarjeta `Mi Carta para Santa`):**
  - Tarjeta con **marco de correo aéreo** (franjas diagonales rojas y azules) sobre una hoja inclinada sutil detrás.
  - Matasellos circular superior derecho: **`POLO NORTE · OFICINA CENTRAL`**.
  - Fila superior de datos: `De:` (con ícono lápiz), `Ciudad:` (con pin rojo) y `Edad / Categoría:` (selector).
  - **Chips de sugerencias rápidas** para inspirar la carta con un clic.
  - **Hoja rayada** en `#FFFBF2` con tipografía manuscrita (`Caveat`/`Kalam`) y contador de caracteres (`0 / 500`).
  - **Slider de comportamiento:** `¿Cómo te portaste este año?` con barra degradada cálida (`Travieso` -> `¡Súper Bueno!`) y pulgar en forma de estrella sonriente.
  - **Personalización en dos columnas:**
    - `Estampillas Navideñas` (4 sellos vectoriales ilustrados seleccionables).
    - `Stickers para Decorar` (4 ilustraciones vectoriales propias: `baston`, `pino`, `copo`, `regalo` en paleta editorial).
  - **Sellos de Lacre:** 3 botones táctiles (`Rojo Santa`, `Oro Mágico`, `Verde Duende`).
  - **Botón CTA 3D:** Píldora roja brillante con borde dorado y estela de avión de papel: **`¡Sellar y Enviar a Santa!`**.

### 3. Estados de Envío, Postal de Santa, Certificado y Vistas Interactivas
- **Estado de carga y tracker:** Mensaje explícito **`"Los elfos están entregando tu carta..."`** con barra de progreso y tracker de 4 pasos mientras el sello cae y el sobre animado vuela hacia el buzón 3D.
- **Postal de Santa y Certificado Oficial:** Acceso directo / pestaña con conmutador interno (`Postal de Santa` + `Certificado Oficial` con medalla y descarga PNG en Canvas 2D), matasellos, folio monoespaciado `PN-2026-XXXX`, insignia discreta `Escrita con Gemini · Polo Norte` cuando la respuesta proviene de Vertex AI y firma **`"Santa Claus, Polo Norte"`** acompañada de **`santa.glb`** en animación de celebración.
- **Cartas recientes y Muro Navideño:** Buscador por nombre/ciudad y botón `Enviar destello` con contador en vivo (`PATCH /api/carta`), acompañado de **`oso-polar.glb`**.
- **Minijuego `Trineo Express` (`SleighExpressGame.tsx`):** Vista arcade nocturna coherente con la estética Boutique Postal (Canvas 2D a 60 FPS con `devicePixelRatio`), donde se atrapan sobres, regalos y estrellas polares durante 35 segundos para desbloquear la 5ª estampilla dorada secreta **`Trineo de Oro`** al superar los 150 puntos.
- **Prohibido:** Fondos oscuros tristes o nocturnos que contradigan la referencia luminosa, texto de bajo contraste sobre degradados claros, colores neón puros o uso de emojis nativos del sistema operativo.
