---
name: threejs-r3f-characters
description: Reglas y patrones de arquitectura WebGL / Three.js / React Three Fiber para cargar los personajes 3D optimizados (Draco), normalizar su escala y suelo con Box3, animar sus 3 clips con crossfade, reaccionar sutilmente al cursor y limpiar recursos GPU.
---

# Three.js & React Three Fiber — Personajes 3D del Polo Norte

Usa esta skill siempre que trabajes en `src/components/3d/` o `src/app/test-3d/`.

## 1. Carga Draco y precarga
- Todos los modelos optimizados viven en `public/models/` y se registran en `src/lib/models.ts` (basado en `public/models/manifest.json`).
- Usa `useGLTF(url, '/draco/')` o la configuración global `useGLTF.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/')` (o copia local en `public/draco/` para funcionar 100% offline/Cloud Run sin depender de CDN).
- **Preferencia de producción:** Copia los decodificadores Draco de `three/examples/jsm/libs/draco/gltf/` a `public/draco/` y pásalos a `useGLTF(url, '/draco/')` y `useGLTF.preload(url, '/draco/')` para garantizar carga instantánea y sin fallos de red.

## 2. Normalización de escala y alineación al suelo (`Box3`)
- Los archivos exportados de Hyper3D (Rodin) pueden traer alturas, pivotes u offsets distintos.
- Antes de mostrar el personaje, clona o envuelve la escena en un `<group>` y calcula su `THREE.Box3().setFromObject(root)`:
  1. Escala uniformemente para que la altura final coincida con la altura objetivo (`targetHeight`, por defecto `1.8` unidades para personajes bípedos y `1.5` para el reno).
  2. Recalcula la caja y desplaza en `Y` por `-box.min.y` para que **los pies queden exactamente en `y = 0`**, sin flotar ni enterrarse en la nieve.
  3. Centra en `X` y `Z` usando `-(box.min.x + box.max.x) / 2` y `-(box.min.z + box.max.z) / 2`.
- Configura `castShadow` y `receiveShadow` en cada `Mesh` hijo sin mutar materiales compartidos innecesariamente.

## 3. Control de las 3 animaciones con `crossfade`
- Cada personaje tiene exactamente **3 clips** mapeados en `src/lib/models.ts` a los roles:
  - `idle`: respiración, postura amigable en reposo.
  - `interact`: saludo, gesto atento o movimiento al escribir / hacer hover.
  - `celebrate`: salto, festejo o reacción alegre al sellar / recibir la postal.
- Usa `useAnimations(animations, groupRef)` de `@react-three/drei`:
  ```ts
  const next = actions[clipName];
  if (!next) return;
  if (prevAction && prevAction !== next) {
    prevAction.fadeOut(0.35);
  }
  next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(0.35).play();
  ```
- Nunca reproduzcas dos animaciones al 100% de peso al mismo tiempo; respeta siempre `fadeOut(0.35)` + `fadeIn(0.35)`.

## 4. Seguimiento sutil del cursor y rendimiento (60 FPS)
- Usa `useFrame((state, delta) => ...)` con `THREE.MathUtils.damp` para rotar suavemente el grupo raíz hacia el puntero (`state.pointer.x * 0.25`) solo en desktop y con movimiento sutil que no pelee con los clips de animación.
- Configura el `<Canvas>` con:
  - `dpr={[1, 2]}`
  - `shadows="percentage"` o `shadows` suave (`PCFSoftShadowMap`)
  - `gl={{ antialias: true, powerPreference: 'high-performance' }}`
- En desmontaje o cambio de vista, detén las acciones (`mixer.stopAllAction()`).
- Mantén la arquitectura extensible: añadir `duende.glb` debe requerir únicamente agregar una entrada al diccionario en `src/lib/models.ts`.
