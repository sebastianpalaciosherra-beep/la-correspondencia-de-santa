'use client';

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { Sparkles, Text } from '@react-three/drei';
import * as THREE from 'three';

const DRAG_THRESHOLD_MOUSE_PX = 7;
const DRAG_THRESHOLD_TOUCH_PX = 14;

export interface MobilePerfProfile {
  isMobile: boolean;
  dpr: [number, number];
  shadowMapSize: [number, number];
  contactShadowResolution: number;
  contactShadowFrames: number;
  antialias: boolean;
}

function detectMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  return coarse || window.innerWidth < 768;
}

export function useMobileProfile(): MobilePerfProfile {
  const [isMobile, setIsMobile] = useState<boolean>(() => detectMobileViewport());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mqWidth = window.matchMedia('(max-width: 767px)');
    const mqCoarse = window.matchMedia('(pointer: coarse)');
    const update = () => setIsMobile(mqCoarse.matches || mqWidth.matches);
    update();
    mqWidth.addEventListener('change', update);
    mqCoarse.addEventListener('change', update);
    return () => {
      mqWidth.removeEventListener('change', update);
      mqCoarse.removeEventListener('change', update);
    };
  }, []);

  return useMemo<MobilePerfProfile>(
    () => ({
      isMobile,
      dpr: isMobile ? [1, 1.5] : [1, 2],
      shadowMapSize: isMobile ? [512, 512] : [1024, 1024],
      contactShadowResolution: isMobile ? 256 : 512,
      contactShadowFrames: isMobile ? 1 : Infinity,
      antialias: !isMobile,
    }),
    [isMobile]
  );
}

/**
 * Pausa el loop WebGL (frameloop="demand") cuando el Canvas queda fuera del viewport
 * o cuando la pestaña del navegador está oculta.
 */
export function useViewportActive(containerRef: RefObject<HTMLDivElement | null>): boolean {
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(() =>
    typeof document !== 'undefined' ? !document.hidden : true
  );

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { rootMargin: '80px 0px', threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);

  return inView && tabVisible;
}

/**
 * Sobrescribe `touch-action: none` que Three.js OrbitControls aplica al <canvas>
 * para que el scroll vertical de la página funcione naturalmente en móvil.
 */
export function TouchPanYBridge({ enabled = true }: { enabled?: boolean }) {
  const { gl } = useThree();

  useEffect(() => {
    const dom = gl.domElement;
    const apply = () => {
      dom.style.touchAction = enabled ? 'pan-y' : 'none';
    };
    apply();
    const raf = window.requestAnimationFrame(apply);
    return () => window.cancelAnimationFrame(raf);
  }, [gl, enabled]);

  return null;
}

/**
 * Chispas pre-asignadas en GPU: se montan una sola vez para compilar shaders al inicio
 * y alternan visibilidad/escala sin provocar tirones al tocar personajes o props.
 */
export function PooledSparkles({
  active,
  position,
  count = 30,
  scale = [1.8, 1.7, 1.4],
  size = 4.2,
  speed = 1.2,
  color = '#F5B731',
  idleScale = 0.001,
}: {
  active: boolean;
  position: [number, number, number];
  count?: number;
  scale?: [number, number, number];
  size?: number;
  speed?: number;
  color?: string;
  idleScale?: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const warmupFramesRef = useRef(0);
  const currentScaleRef = useRef(active ? 1 : idleScale);

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;

    // Mantener visible en los primeros 2 frames para precompilar el shader durante la carga
    if (warmupFramesRef.current < 2) {
      warmupFramesRef.current += 1;
      g.visible = true;
      g.scale.setScalar(active ? 1 : 0.001);
      return;
    }

    const target = active ? 1 : idleScale;
    currentScaleRef.current = THREE.MathUtils.damp(
      currentScaleRef.current,
      target,
      10,
      delta
    );
    const s = currentScaleRef.current;
    g.scale.setScalar(Math.max(0.001, s));
    g.visible = s > 0.03;
  });

  return (
    <group ref={groupRef} position={position} raycast={() => null}>
      <Sparkles count={count} scale={scale} size={size} speed={speed} color={color} />
    </group>
  );
}

export function useReducedMotionPref(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return reduced;
}

function createSoftSnowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.45, 'rgba(240, 249, 255, 0.85)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createAuroraTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 512, 256);

  const bands = [
    { x: 110, r: 130, color: 'rgba(52, 211, 153, 0.52)' },
    { x: 245, r: 145, color: 'rgba(34, 211, 238, 0.45)' },
    { x: 375, r: 125, color: 'rgba(167, 139, 250, 0.42)' },
  ];

  for (const b of bands) {
    const g = ctx.createRadialGradient(b.x, 140, 12, b.x, 135, b.r);
    g.addColorStop(0, b.color);
    g.addColorStop(0.55, b.color.replace(/0\.\d+\)$/, '0.18)'));
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
  }

  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, 256);
  vMask.addColorStop(0, 'rgba(0,0,0,0)');
  vMask.addColorStop(0.3, 'rgba(0,0,0,1)');
  vMask.addColorStop(0.75, 'rgba(0,0,0,1)');
  vMask.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = vMask;
  ctx.fillRect(0, 0, 512, 256);

  ctx.globalCompositeOperation = 'destination-in';
  const hMask = ctx.createLinearGradient(0, 0, 512, 0);
  hMask.addColorStop(0, 'rgba(0,0,0,0)');
  hMask.addColorStop(0.18, 'rgba(0,0,0,1)');
  hMask.addColorStop(0.82, 'rgba(0,0,0,1)');
  hMask.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hMask;
  ctx.fillRect(0, 0, 512, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSunsetSkyTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#2B3E73');
  sky.addColorStop(0.32, '#5468A3');
  sky.addColorStop(0.54, '#B97C9B');
  sky.addColorStop(0.72, '#F09A7B');
  sky.addColorStop(0.88, '#FFB56B');
  sky.addColorStop(1, '#FFD59E');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 512);

  // Resplandor solar difuso bajo en el horizonte
  const sunGlow = ctx.createRadialGradient(256, 395, 10, 256, 395, 190);
  sunGlow.addColorStop(0, 'rgba(255, 244, 214, 0.78)');
  sunGlow.addColorStop(0.45, 'rgba(255, 196, 118, 0.35)');
  sunGlow.addColorStop(1, 'rgba(255, 181, 107, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function SunsetSkyDome() {
  const skyTex = useMemo(() => createSunsetSkyTexture(), []);

  useEffect(() => {
    return () => {
      skyTex?.dispose();
    };
  }, [skyTex]);

  return (
    <group raycast={() => null}>
      <mesh position={[0, 1, 0]}>
        <sphereGeometry args={[28, 32, 24]} />
        <meshBasicMaterial
          map={skyTex ?? undefined}
          color={skyTex ? '#FFFFFF' : '#FFB56B'}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>
      {/* Disco solar difuso en el horizonte */}
      <mesh position={[3.2, 2.2, -16]}>
        <circleGeometry args={[1.6, 32]} />
        <meshBasicMaterial color="#FFE0A3" transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

export function NightMountainHorizon() {
  const peaks = [
    { x: -10.5, z: -12.5, r: 4.8, h: 4.4 },
    { x: -5.2, z: -13.5, r: 5.2, h: 5.2 },
    { x: 0.4, z: -14.2, r: 5.6, h: 4.8 },
    { x: 6.2, z: -13.2, r: 5.0, h: 5.4 },
    { x: 11.4, z: -12.0, r: 4.6, h: 4.2 },
  ];

  return (
    <group raycast={() => null}>
      {peaks.map((p, i) => (
        <group key={i} position={[p.x, -0.3, p.z]}>
          <mesh position={[0, p.h / 2, 0]}>
            <coneGeometry args={[p.r, p.h, 8]} />
            <meshStandardMaterial color="#17315E" roughness={0.95} />
          </mesh>
          <mesh position={[0, p.h * 0.78, 0]}>
            <coneGeometry args={[p.r * 0.44, p.h * 0.44, 8]} />
            <meshStandardMaterial color="#CFE4FA" roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function SnowParticles({
  count = 160,
  area = [14, 8, 10],
}: {
  count?: number;
  area?: [number, number, number];
}) {
  const reducedMotion = useReducedMotionPref();
  const pointsRef = useRef<THREE.Points>(null);
  const snowTexture = useMemo(() => createSoftSnowTexture(), []);

  useEffect(() => {
    return () => {
      snowTexture?.dispose();
    };
  }, [snowTexture]);

  const { positions, speeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * area[0];
      pos[i * 3 + 1] = Math.random() * area[1];
      pos[i * 3 + 2] = (Math.random() - 0.5) * area[2];
      spd[i] = 0.45 + Math.random() * 0.72;
    }
    return { positions: pos, speeds: spd };
  }, [count, area]);

  useFrame((state, delta) => {
    if (reducedMotion || !pointsRef.current) return;
    const attr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 1] -= speeds[i] * delta;
      arr[i * 3] += Math.sin(t * 0.8 + i) * 0.0022;
      if (arr[i * 3 + 1] < 0) {
        arr[i * 3 + 1] = area[1];
        arr[i * 3] = (Math.random() - 0.5) * area[0];
      }
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#FFFFFF"
        map={snowTexture ?? undefined}
        size={0.14}
        sizeAttenuation
        transparent
        alphaTest={0.01}
        opacity={0.92}
        depthWrite={false}
      />
    </points>
  );
}

export function AuroraBorealis3D() {
  const reducedMotion = useReducedMotionPref();
  const groupRef = useRef<THREE.Group>(null);
  const auroraTex = useMemo(() => createAuroraTexture(), []);

  useEffect(() => {
    return () => {
      auroraTex?.dispose();
    };
  }, [auroraTex]);

  useFrame((state) => {
    if (reducedMotion || !groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.rotation.y = Math.sin(t * 0.18) * 0.12;
    groupRef.current.position.y = 2.9 + Math.sin(t * 0.4) * 0.12;
  });

  if (!auroraTex) return null;

  return (
    <group ref={groupRef} position={[0, 2.9, -2.5]} raycast={() => null}>
      <mesh rotation={[0.14, Math.PI * 0.72, 0]}>
        <cylinderGeometry
          args={[6.8, 7.6, 3.6, 48, 1, true, 0, Math.PI * 0.68]}
        />
        <meshBasicMaterial
          map={auroraTex}
          transparent
          opacity={0.82}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0.4, 0.55, -0.8]} rotation={[0.18, Math.PI * 0.66, 0]}>
        <cylinderGeometry
          args={[8.2, 9.0, 3.8, 48, 1, true, 0, Math.PI * 0.72]}
        />
        <meshBasicMaterial
          map={auroraTex}
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

export function SnowHillsFloor({ night = false }: { night?: boolean }) {
  const snowColor = night ? '#DCEEFF' : '#F4FAFF';
  const moundColor = night ? '#C3DCF7' : '#E8F4FE';

  return (
    <group raycast={() => null}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]} receiveShadow>
        <circleGeometry args={[20, 64]} />
        <meshStandardMaterial color={snowColor} roughness={0.86} metalness={0.02} />
      </mesh>

      <mesh position={[-4.5, -0.45, -5.2]} scale={[3.4, 1.0, 2.1]} receiveShadow>
        <sphereGeometry args={[1.5, 28, 18]} />
        <meshStandardMaterial color={moundColor} roughness={0.9} />
      </mesh>
      <mesh position={[4.5, -0.5, -5.4]} scale={[3.5, 0.95, 2.1]} receiveShadow>
        <sphereGeometry args={[1.55, 28, 18]} />
        <meshStandardMaterial color={moundColor} roughness={0.9} />
      </mesh>
      <mesh position={[0.1, -0.65, -6.8]} scale={[5.0, 1.05, 2.2]} receiveShadow>
        <sphereGeometry args={[1.6, 28, 18]} />
        <meshStandardMaterial color={snowColor} roughness={0.9} />
      </mesh>
    </group>
  );
}

export function PineTree3D({
  position,
  scale = 1,
  decorated = true,
}: {
  position: [number, number, number];
  scale?: number;
  decorated?: boolean;
}) {
  return (
    <group position={position} scale={scale} raycast={() => null}>
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.12, 0.16, 0.48, 16]} />
        <meshStandardMaterial color="#6D4C41" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.66, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.68, 0.68, 24]} />
        <meshStandardMaterial color="#256D29" roughness={0.62} />
      </mesh>
      <mesh position={[0, 1.02, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.56, 0.64, 24]} />
        <meshStandardMaterial color="#2E7D32" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.36, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.42, 0.56, 24]} />
        <meshStandardMaterial color="#388E3C" roughness={0.58} />
      </mesh>
      <mesh position={[0, 1.66, 0]} castShadow>
        <coneGeometry args={[0.26, 0.42, 24]} />
        <meshStandardMaterial color="#F8FCFF" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.88, 0]} castShadow>
        <sphereGeometry args={[0.075, 16, 16]} />
        <meshStandardMaterial
          color="#FFD54F"
          emissive="#FFB300"
          emissiveIntensity={0.4}
          roughness={0.25}
          metalness={0.5}
        />
      </mesh>

      {decorated && (
        <>
          <mesh position={[0.36, 0.72, 0.34]}>
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshStandardMaterial color="#E53935" roughness={0.22} metalness={0.35} />
          </mesh>
          <mesh position={[-0.32, 0.96, 0.28]}>
            <sphereGeometry args={[0.05, 12, 12]} />
            <meshStandardMaterial color="#FFD54F" roughness={0.2} metalness={0.5} />
          </mesh>
          <mesh position={[0.18, 1.24, 0.24]}>
            <sphereGeometry args={[0.045, 12, 12]} />
            <meshStandardMaterial color="#40C4FF" roughness={0.22} metalness={0.35} />
          </mesh>
        </>
      )}
    </group>
  );
}

export function GiftBox3D({
  position,
  color = '#E53935',
  ribbonColor = '#FFB300',
  size = 0.42,
  rotationY = 0,
}: {
  position: [number, number, number];
  color?: string;
  ribbonColor?: string;
  size?: number;
  rotationY?: number;
}) {
  return (
    <group
      position={[position[0], position[1] + size / 2, position[2]]}
      rotation={[0, rotationY, 0]}
      raycast={() => null}
    >
      <mesh castShadow receiveShadow>
        <boxGeometry args={[size, size, size]} />
        <meshStandardMaterial color={color} roughness={0.38} metalness={0.08} />
      </mesh>
      <mesh castShadow>
        <boxGeometry args={[size + 0.02, size + 0.02, size * 0.18]} />
        <meshStandardMaterial color={ribbonColor} roughness={0.28} metalness={0.28} />
      </mesh>
      <mesh castShadow>
        <boxGeometry args={[size * 0.18, size + 0.02, size + 0.02]} />
        <meshStandardMaterial color={ribbonColor} roughness={0.28} metalness={0.28} />
      </mesh>
      <mesh position={[0, size / 2 + 0.05, 0]} castShadow>
        <torusGeometry args={[size * 0.15, size * 0.05, 10, 18]} />
        <meshStandardMaterial color={ribbonColor} roughness={0.25} metalness={0.32} />
      </mesh>
    </group>
  );
}

export function CandyCane3D({
  position,
  rotationZ = 0.1,
  scale = 1,
}: {
  position: [number, number, number];
  rotationZ?: number;
  scale?: number;
}) {
  return (
    <group position={position} rotation={[0, 0, rotationZ]} scale={scale} raycast={() => null}>
      <mesh position={[0, 0.34, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 0.68, 16]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.28} />
      </mesh>
      {[0.14, 0.3, 0.46, 0.6].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]}>
          <cylinderGeometry args={[0.048, 0.048, 0.07, 16]} />
          <meshStandardMaterial color="#E53935" roughness={0.28} />
        </mesh>
      ))}
      <mesh position={[0.09, 0.68, 0]} castShadow>
        <torusGeometry args={[0.09, 0.045, 12, 20, Math.PI]} />
        <meshStandardMaterial color="#E53935" roughness={0.28} />
      </mesh>
    </group>
  );
}

export function NorthPoleSign3D({
  position,
  rotationY = -0.35,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} raycast={() => null}>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.065, 1.44, 16]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.38} />
      </mesh>
      {[0.25, 0.55, 0.85, 1.15].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]}>
          <cylinderGeometry args={[0.059, 0.059, 0.12, 16]} />
          <meshStandardMaterial color="#E53935" roughness={0.34} />
        </mesh>
      ))}
      <mesh position={[0, 1.48, 0]} castShadow>
        <sphereGeometry args={[0.09, 16, 16]} />
        <meshStandardMaterial color="#FFD54F" roughness={0.25} metalness={0.45} />
      </mesh>
      <group position={[0.12, 1.24, 0.04]}>
        <mesh castShadow>
          <boxGeometry args={[0.92, 0.22, 0.06]} />
          <meshStandardMaterial color="#1E88E5" roughness={0.4} />
        </mesh>
        <Text
          position={[0, 0, 0.036]}
          fontSize={0.075}
          color="#FFFFFF"
          anchorX="center"
          anchorY="middle"
        >
          POLO NORTE · KM 0
        </Text>
      </group>
      <group position={[-0.08, 0.96, 0.04]} rotation={[0, 0, 0.04]}>
        <mesh castShadow>
          <boxGeometry args={[0.78, 0.18, 0.06]} />
          <meshStandardMaterial color="#795548" roughness={0.7} />
        </mesh>
        <Text
          position={[0, 0, 0.036]}
          fontSize={0.068}
          color="#FFFBF2"
          anchorX="center"
          anchorY="middle"
        >
          Taller de Santa
        </Text>
      </group>
    </group>
  );
}

export function Mailbox3D({
  position = [-0.85, 0, 0.15],
  isOpen = false,
  onClick,
}: {
  position?: [number, number, number];
  isOpen?: boolean;
  onClick?: () => void;
}) {
  const flapRef = useRef<THREE.Group>(null);
  const envelopeRef = useRef<THREE.Group>(null);
  const pointerDownRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const lastTapRef = useRef(0);

  useFrame((state, delta) => {
    if (flapRef.current) {
      const targetAngle = isOpen ? -0.95 : 0;
      flapRef.current.rotation.x = THREE.MathUtils.damp(
        flapRef.current.rotation.x,
        targetAngle,
        7,
        delta
      );
    }
    if (envelopeRef.current) {
      const t = state.clock.elapsedTime;
      envelopeRef.current.position.y = 1.48 + Math.sin(t * 2.3) * 0.08;
      envelopeRef.current.rotation.z = Math.sin(t * 1.8) * 0.12;
    }
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    pointerDownRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!onClick || !pointerDownRef.current) return;
    if (pointerDownRef.current.id !== e.pointerId) return;
    const dx = e.clientX - pointerDownRef.current.x;
    const dy = e.clientY - pointerDownRef.current.y;
    pointerDownRef.current = null;
    const threshold =
      e.pointerType === 'touch' ? DRAG_THRESHOLD_TOUCH_PX : DRAG_THRESHOLD_MOUSE_PX;
    if (Math.hypot(dx, dy) < threshold) {
      const now = performance.now();
      if (now - lastTapRef.current < 450) return;
      lastTapRef.current = now;
      e.stopPropagation();
      onClick();
    }
  };

  return (
    <group position={position} rotation={[0, 0.28, 0]}>
      {onClick && (
        <mesh
          position={[0, 0.72, 0]}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            pointerDownRef.current = null;
          }}
          onPointerOver={(e) => {
            if (e.pointerType !== 'touch' && typeof document !== 'undefined') {
              document.body.style.cursor = 'pointer';
            }
          }}
          onPointerOut={(e) => {
            if (e.pointerType !== 'touch' && typeof document !== 'undefined') {
              document.body.style.cursor = 'auto';
            }
          }}
        >
          <boxGeometry args={[0.96, 1.4, 0.76]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      <mesh position={[0, 0.1, 0]} castShadow receiveShadow raycast={() => null}>
        <boxGeometry args={[0.92, 0.2, 0.72]} />
        <meshStandardMaterial color="#B71C1C" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.62, 0]} castShadow receiveShadow raycast={() => null}>
        <boxGeometry args={[0.78, 0.88, 0.58]} />
        <meshStandardMaterial color="#E53935" roughness={0.35} metalness={0.08} />
      </mesh>
      <mesh
        position={[0, 1.06, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
        raycast={() => null}
      >
        <cylinderGeometry args={[0.29, 0.29, 0.78, 24]} />
        <meshStandardMaterial color="#D32F2F" roughness={0.35} />
      </mesh>
      <mesh
        position={[0, 1.24, 0.02]}
        scale={[1.05, 0.35, 0.85]}
        castShadow
        raycast={() => null}
      >
        <sphereGeometry args={[0.42, 18, 14]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.62, 0.295]} raycast={() => null}>
        <boxGeometry args={[0.66, 0.72, 0.03]} />
        <meshStandardMaterial color="#C62828" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.62, 0.305]} raycast={() => null}>
        <boxGeometry args={[0.69, 0.75, 0.015]} />
        <meshStandardMaterial color="#FFB300" roughness={0.25} metalness={0.55} />
      </mesh>
      <mesh position={[0, 0.62, 0.312]} raycast={() => null}>
        <boxGeometry args={[0.62, 0.68, 0.015]} />
        <meshStandardMaterial color="#D32F2F" roughness={0.4} />
      </mesh>

      <Text
        position={[0, 0.58, 0.325]}
        fontSize={0.095}
        lineHeight={1.15}
        color="#FFD54F"
        anchorX="center"
        anchorY="middle"
        textAlign="center"
      >
        {'BUZÓN\nDE\nSANTA'}
      </Text>

      <mesh position={[0, 0.94, 0.3]} raycast={() => null}>
        <boxGeometry args={[0.46, 0.1, 0.04]} />
        <meshStandardMaterial
          color="#FFD54F"
          emissive="#FFB300"
          emissiveIntensity={isOpen ? 1.4 : 0.45}
        />
      </mesh>
      <group ref={flapRef} position={[0, 0.99, 0.32]}>
        <mesh position={[0, -0.045, 0.01]} raycast={() => null}>
          <boxGeometry args={[0.48, 0.11, 0.03]} />
          <meshStandardMaterial color="#FFB300" roughness={0.25} metalness={0.55} />
        </mesh>
      </group>

      <group ref={envelopeRef} position={[0.16, 1.48, 0.25]}>
        <mesh castShadow raycast={() => null}>
          <boxGeometry args={[0.3, 0.2, 0.03]} />
          <meshStandardMaterial color="#FFFBF2" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.018]} raycast={() => null}>
          <cylinderGeometry args={[0.042, 0.042, 0.012, 16]} />
          <meshStandardMaterial color="#E53935" roughness={0.35} />
        </mesh>
      </group>

      <PooledSparkles
        active={isOpen}
        position={[0, 1.15, 0.45]}
        count={20}
        scale={[1.2, 1.1, 0.9]}
        size={4}
        speed={1.2}
        color="#FFD54F"
      />
    </group>
  );
}
