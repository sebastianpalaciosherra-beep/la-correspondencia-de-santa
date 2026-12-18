---
name: gsap-magical-ux
description: Patrones de animación con GSAP a 60 FPS para la experiencia Mundo Pop 3D: sellado con lacre, vuelo del sobre hacia el buzón, reacciones elásticas de botones, confeti y soporte obligatorio para prefers-reduced-motion.
---

# GSAP Magical UX — Correo de Santa

Usa esta skill siempre que implementes animaciones de interfaz, transiciones de envío o microinteracciones en `src/components/ui/`.

## 1. Principios de rendimiento (60 FPS, GPU-friendly)
- Anima **exclusivamente** propiedades compuestas por GPU: `transform` (`x`, `y`, `scale`, `rotation`), `opacity` y `clip-path` puntual.
- **Evita** animar `width`, `height`, `top`, `left`, `margin` o `box-shadow` pesado cuadro a cuadro en mobile.
- Usa siempre `gsap.context(() => { ... }, containerRef)` dentro de `useEffect` / `useLayoutEffect` (o `useGSAP`) y devuelve `() => ctx.revert()` para limpieza perfecta en React StrictMode.

## 2. Soporte obligatorio de `prefers-reduced-motion`
- Usa `gsap.matchMedia()`:
  ```ts
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: reduce)', () => {
    // Transiciones instantáneas o fades suaves <= 0.15s sin vuelos ni sacudidas
  });
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // Coreografía completa de sellado y vuelo del sobre
  });
  ```
- Si `prefers-reduced-motion` está activo, también desactiva o reduce las ráfagas de `canvas-confetti` y la caída de nieve.

## 3. Coreografía de envío ("¡Sellar y Enviar a Santa!")
1. **Sellado con lacre (0.0s - 0.45s):**
   - El sello elegido (`Rojo Santa`, `Oro Mágico` o `Verde Duende`) aparece escalando desde `scale: 1.6, opacity: 0` hasta `scale: 1, opacity: 1` con `ease: 'back.out(1.7)'` y un destello dorado sutil.
2. **Estado explícito de entrega (0.45s+):**
   - Muestra el mensaje `"Los elfos están entregando tu carta..."`.
3. **Vuelo del sobre hacia el buzón (0.45s - 1.35s):**
   - Un sobre ligero con alas/sello viaja en trayectoria curva (`x`, `y`, `rotation`, `scale: 0.35`, `opacity: 0`) hacia el buzón 3D mientras `oso-polar.glb` cambia a `interact`/`celebrate`.
4. **Revelación de la Postal de Santa:**
   - Al responder `POST /api/carta`, dispara una ráfaga moderada de `canvas-confetti` en colores navideños (`#E53935`, `#FFB300`, `#2E7D32`, `#FFFFFF`) y revela la postal con entrada elástica suave (`y: 24 -> 0, opacity: 0 -> 1, ease: 'power3.out'`).

## 4. Microinteracciones táctiles ("Mundo Pop 3D")
- Chips de sugerencias, estampillas, stickers y sellos de lacre: `scale: 0.95` en `onPointerDown` y rebote sutil `ease: 'back.out(2)'` al seleccionar.
- Botón principal `¡Sellar y Enviar a Santa!`: efecto de presión física (`translateY(2px)`) sin bloquear accesibilidad por teclado (`focus-visible`).
