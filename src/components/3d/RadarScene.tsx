'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  OrbitControls,
  Stars,
} from '@react-three/drei';
import * as THREE from 'three';
import { CharacterModel } from '@/components/3d/CharacterModel';
import {
  AuroraBorealis3D,
  NightMountainHorizon,
  PineTree3D,
  PooledSparkles,
  SnowHillsFloor,
  SnowParticles,
  TouchPanYBridge,
  useMobileProfile,
  useReducedMotionPref,
  useViewportActive,
} from '@/components/3d/NorthPoleProps';
import type { AnimationRole } from '@/lib/models';
import { RADAR_CITIES, type RadarCityMeta } from '@/lib/i18n';
import {
  bindWebGLContextLoss,
  WebGLSafeBoundary,
} from '@/components/3d/WebGLSafeBoundary';

function createEarthTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Océano profundo con brillo polar sutil
  const ocean = ctx.createLinearGradient(0, 0, 0, 512);
  ocean.addColorStop(0, '#1253A8');
  ocean.addColorStop(0.5, '#2A8CE2');
  ocean.addColorStop(1, '#0F438A');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, 1024, 512);

  // Reflejos oceánicos sutiles
  const oceanGlow = ctx.createRadialGradient(512, 220, 20, 512, 220, 360);
  oceanGlow.addColorStop(0, 'rgba(186, 230, 253, 0.24)');
  oceanGlow.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = oceanGlow;
  ctx.fillRect(0, 0, 1024, 512);

  // Continentes más nítidos y estilizados
  const continents = [
    [
      [155, 92],
      [278, 82],
      [340, 138],
      [300, 208],
      [254, 240],
      [226, 220],
      [182, 165],
    ],
    [
      [272, 252],
      [352, 276],
      [372, 345],
      [325, 434],
      [292, 436],
      [276, 336],
    ],
    [
      [478, 102],
      [592, 96],
      [608, 162],
      [542, 186],
      [482, 166],
    ],
    [
      [492, 198],
      [610, 205],
      [636, 298],
      [576, 402],
      [528, 386],
      [488, 275],
    ],
    [
      [615, 92],
      [835, 104],
      [882, 185],
      [805, 268],
      [690, 256],
      [626, 178],
    ],
    [
      [790, 314],
      [882, 326],
      [892, 392],
      [806, 406],
      [772, 360],
    ],
  ];

  ctx.lineJoin = 'round';
  for (const poly of continents) {
    ctx.beginPath();
    poly.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();

    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 7;
    ctx.stroke();

    const landGrad = ctx.createLinearGradient(0, 85, 0, 425);
    landGrad.addColorStop(0, '#5EC269');
    landGrad.addColorStop(1, '#1E7F4B');
    ctx.fillStyle = landGrad;
    ctx.fill();
  }

  ctx.fillStyle = '#F0F9FF';
  ctx.fillRect(0, 0, 1024, 48);
  ctx.fillRect(0, 468, 1024, 44);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function latLonToVec3(lat: number, lon: number, radius: number): [number, number, number] {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  return [x, y, z];
}

function PulsingCityHalo({ position }: { position: [number, number, number] }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const reducedMotion = useReducedMotionPref();

  useFrame((state) => {
    if (!ringRef.current || reducedMotion) return;
    const pulse = (state.clock.elapsedTime * 1.4) % 1;
    const scale = 1 + pulse * 1.9;
    ringRef.current.scale.set(scale, scale, scale);
    const mat = ringRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = (1 - pulse) * 0.85;
  });

  return (
    <group position={position}>
      <mesh ref={ringRef}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshBasicMaterial color="#F5B731" transparent opacity={0.75} depthWrite={false} />
      </mesh>
    </group>
  );
}

function GoldenSignalWave({ pulseTrigger }: { pulseTrigger: number }) {
  const ringsRef = useRef<Array<THREE.Mesh | null>>([]);
  const trailRef = useRef<THREE.Points>(null);
  const progressRef = useRef(1);

  const trailCount = 24;
  const trailPositions = useMemo(() => new Float32Array(trailCount * 3), []);

  useEffect(() => {
    if (pulseTrigger > 0) {
      progressRef.current = 0;
    }
  }, [pulseTrigger]);

  useFrame((_, delta) => {
    if (progressRef.current < 1) {
      progressRef.current = Math.min(1, progressRef.current + delta * 0.72);
      const p = progressRef.current;

      // 3 ondas expansivas escalonadas viajando de Rodolfo hacia el trineo
      [0, 0.14, 0.28].forEach((delay, idx) => {
        const mesh = ringsRef.current[idx];
        if (!mesh) return;
        const localP = THREE.MathUtils.clamp((p - delay) / (1 - delay), 0, 1);
        if (localP <= 0 || localP >= 1) {
          mesh.visible = false;
          return;
        }
        mesh.visible = true;
        const scale = 0.25 + localP * 2.8;
        mesh.scale.set(scale, scale, scale);
        mesh.position.set(
          THREE.MathUtils.lerp(-1.6, 1.82, localP),
          THREE.MathUtils.lerp(0.95, 1.25, localP) + Math.sin(localP * Math.PI) * 0.55,
          THREE.MathUtils.lerp(0.52, -0.45, localP)
        );
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - localP) * 0.92;
      });

      // Rastro luminoso de partículas en arco
      if (trailRef.current) {
        trailRef.current.visible = true;
        const attr = trailRef.current.geometry.attributes
          .position as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        for (let i = 0; i < trailCount; i++) {
          const tp = THREE.MathUtils.clamp(p - i * 0.016, 0, 1);
          arr[i * 3] =
            THREE.MathUtils.lerp(-1.6, 1.82, tp) + Math.sin(i * 1.7) * 0.06;
          arr[i * 3 + 1] =
            THREE.MathUtils.lerp(0.95, 1.25, tp) +
            Math.sin(tp * Math.PI) * 0.55 +
            Math.cos(i * 2.1) * 0.05;
          arr[i * 3 + 2] = THREE.MathUtils.lerp(0.52, -0.45, tp);
        }
        attr.needsUpdate = true;
      }
    } else {
      ringsRef.current.forEach((m) => {
        if (m) m.visible = false;
      });
      if (trailRef.current) trailRef.current.visible = false;
    }
  });

  return (
    <group raycast={() => null}>
      {[0, 1, 2].map((idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            ringsRef.current[idx] = el;
          }}
          visible={false}
          rotation={[0.15, 0.45, 0]}
        >
          <torusGeometry args={[0.45, 0.036, 12, 36]} />
          <meshBasicMaterial color="#F5B731" transparent opacity={0} />
        </mesh>
      ))}
      <points ref={trailRef} visible={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[trailPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#FFF3B0"
          size={0.11}
          sizeAttenuation
          transparent
          opacity={0.95}
          depthWrite={false}
        />
      </points>
    </group>
  );
}

function InteractiveGlobe({
  position,
  selectedCity,
  onSelectCity,
}: {
  position: [number, number, number];
  selectedCity: RadarCityMeta;
  onSelectCity?: (cityId: string) => void;
}) {
  const globeGroupRef = useRef<THREE.Group>(null);
  const sleighRef = useRef<THREE.Group>(null);
  const reducedMotion = useReducedMotionPref();
  const earthTexture = useMemo(() => createEarthTexture(), []);

  useEffect(() => {
    return () => {
      earthTexture?.dispose();
    };
  }, [earthTexture]);

  const targetRotY = useMemo(() => {
    const theta = (selectedCity.lon + 180) * (Math.PI / 180);
    return Math.PI / 2 - theta;
  }, [selectedCity.lon]);

  const targetRotX = useMemo(() => {
    return THREE.MathUtils.clamp((selectedCity.lat / 90) * 0.52, -0.45, 0.45);
  }, [selectedCity.lat]);

  useFrame((state, delta) => {
    if (globeGroupRef.current) {
      globeGroupRef.current.rotation.y = THREE.MathUtils.damp(
        globeGroupRef.current.rotation.y,
        targetRotY,
        3.2,
        delta
      );
      globeGroupRef.current.rotation.x = THREE.MathUtils.damp(
        globeGroupRef.current.rotation.x,
        targetRotX,
        3.2,
        delta
      );
    }
    if (!reducedMotion && sleighRef.current) {
      const t = state.clock.elapsedTime * 0.85;
      sleighRef.current.position.set(
        Math.cos(t) * 1.0,
        Math.sin(t * 2) * 0.13,
        Math.sin(t) * 1.0
      );
      sleighRef.current.rotation.y = -t;
    }
  });

  return (
    <group position={position}>
      <mesh position={[0, -0.96, 0]} castShadow raycast={() => null}>
        <cylinderGeometry args={[0.34, 0.44, 0.14, 24]} />
        <meshStandardMaterial color="#D99B26" roughness={0.28} metalness={0.55} />
      </mesh>
      <mesh position={[0, -0.76, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.06, 0.09, 0.34, 16]} />
        <meshStandardMaterial color="#D4AF37" roughness={0.3} metalness={0.6} />
      </mesh>

      <group ref={globeGroupRef}>
        <mesh castShadow raycast={() => null}>
          <sphereGeometry args={[0.74, 48, 36]} />
          <meshStandardMaterial
            map={earthTexture ?? undefined}
            color={earthTexture ? '#FFFFFF' : '#2A8CE2'}
            roughness={0.42}
            metalness={0.08}
          />
        </mesh>

        {RADAR_CITIES.map((city) => {
          const isSelected = city.id === selectedCity.id;
          const pos = latLonToVec3(city.lat, city.lon, 0.765);
          return (
            <group key={city.id}>
              <mesh
                position={pos}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCity?.(city.id);
                }}
                onPointerOver={() => {
                  if (typeof document !== 'undefined') document.body.style.cursor = 'pointer';
                }}
                onPointerOut={() => {
                  if (typeof document !== 'undefined') document.body.style.cursor = 'auto';
                }}
              >
                <sphereGeometry args={[isSelected ? 0.056 : 0.036, 14, 14]} />
                <meshStandardMaterial
                  color={isSelected ? '#E03A2F' : '#F5B731'}
                  emissive={isSelected ? '#E03A2F' : '#F5B731'}
                  emissiveIntensity={isSelected ? 1.8 : 0.9}
                />
              </mesh>
              {isSelected && <PulsingCityHalo position={pos} />}
            </group>
          );
        })}
      </group>

      <mesh raycast={() => null}>
        <sphereGeometry args={[0.8, 36, 28]} />
        <meshBasicMaterial
          color="#67E8F9"
          transparent
          opacity={0.16}
          depthWrite={false}
          side={THREE.BackSide}
        />
      </mesh>

      <mesh rotation={[Math.PI / 2 - 0.2, 0.22, 0]} raycast={() => null}>
        <torusGeometry args={[1.0, 0.018, 12, 64]} />
        <meshStandardMaterial
          color="#F5B731"
          emissive="#D99B26"
          emissiveIntensity={1.15}
        />
      </mesh>

      <group ref={sleighRef} raycast={() => null}>
        <mesh>
          <boxGeometry args={[0.16, 0.08, 0.1]} />
          <meshStandardMaterial
            color="#E03A2F"
            emissive="#FF5252"
            emissiveIntensity={0.85}
          />
        </mesh>
        <mesh position={[0.095, 0.025, 0]}>
          <sphereGeometry args={[0.04, 12, 12]} />
          <meshStandardMaterial
            color="#F5B731"
            emissive="#F5B731"
            emissiveIntensity={1.8}
          />
        </mesh>
      </group>
    </group>
  );
}

interface RadarSceneProps {
  reindeerRole: AnimationRole;
  reindeerReplayTrigger?: number;
  selectedCity: RadarCityMeta;
  pulseTrigger: number;
  onSelectCity?: (cityId: string) => void;
  onReindeerClick?: () => void;
  onReady?: () => void;
}

export function RadarScene({
  reindeerRole,
  reindeerReplayTrigger = 0,
  selectedCity,
  pulseTrigger,
  onSelectCity,
  onReindeerClick,
  onReady,
}: RadarSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const perf = useMobileProfile();
  const isViewportActive = useViewportActive(containerRef);
  const [contextLost, setContextLost] = useState(false);

  const handleLoaded = useCallback(() => {
    onReady?.();
  }, [onReady]);

  return (
    <div ref={containerRef} className="h-full w-full touch-pan-y">
      <WebGLSafeBoundary onFallbackReady={onReady}>
        {contextLost ? (
          <div className="flex h-full w-full items-center justify-center bg-[#0F2B5B] p-6 text-center text-sm font-bold text-white">
            Reconectando Radar de Santa...
          </div>
        ) : (
      <Canvas
        shadows
        frameloop={isViewportActive ? 'always' : 'demand'}
        dpr={perf.dpr}
        camera={{ position: [0.05, 1.72, 6.0], fov: 40 }}
        gl={{ antialias: perf.antialias, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          bindWebGLContextLoss(
            gl.domElement,
            () => setContextLost(true),
            () => setContextLost(false)
          );
        }}
        className="h-full w-full touch-pan-y"
      >
        <TouchPanYBridge enabled />
        <color attach="background" args={['#0F2B5B']} />
        <fog attach="fog" args={['#14376F', 11, 26]} />

        <hemisphereLight args={['#A5F3FC', '#1E3A8A', 1.15]} />
        <directionalLight
          position={[4, 6.5, 5]}
          intensity={1.95}
          color="#FFF3E0"
          castShadow
          shadow-mapSize={perf.shadowMapSize}
          shadow-bias={-0.0005}
        />
        <pointLight
          position={[-1.5, 2.2, 2.0]}
          intensity={1.7}
          color="#34D399"
          distance={10}
        />
        <Environment preset="night" environmentIntensity={0.45} />

        <Stars
          radius={40}
          depth={20}
          count={perf.isMobile ? 350 : 900}
          factor={3}
          saturation={0.3}
          fade
        />
        <AuroraBorealis3D />
        <NightMountainHorizon />
        <SnowHillsFloor night />
        <SnowParticles count={perf.isMobile ? 65 : 140} area={[12, 7, 8]} />

        <PineTree3D position={[-3.8, 0, -4.8]} scale={1.1} />
        <PineTree3D position={[3.9, 0, -5.0]} scale={1.0} />

        <Suspense fallback={null}>
          <CharacterModel
            characterId="reno"
            activeRole={reindeerRole}
            replayTrigger={reindeerReplayTrigger}
            position={[-1.68, 0, 0.52]}
            rotationY={0.42}
            followCursor
            onInteractClick={onReindeerClick}
            onLoaded={handleLoaded}
          />
        </Suspense>

        <GoldenSignalWave pulseTrigger={pulseTrigger} />

        <InteractiveGlobe
          position={[1.82, 1.12, -0.55]}
          selectedCity={selectedCity}
          onSelectCity={onSelectCity}
        />

        <PooledSparkles
          active={pulseTrigger > 0}
          idleScale={0.62}
          position={[1.82, 1.12, -0.35]}
          count={perf.isMobile ? 20 : 34}
          scale={[2.2, 2.0, 2.2]}
          size={3.8}
          speed={0.9}
          color="#F5B731"
        />

        <PooledSparkles
          active={reindeerRole === 'celebrate'}
          position={[-1.68, 0.95, 0.55]}
          count={perf.isMobile ? 16 : 26}
          scale={[1.8, 1.5, 1.5]}
          size={4.2}
          speed={1.2}
          color="#F5B731"
        />

        <ContactShadows
          position={[0, 0.002, 0]}
          opacity={0.4}
          scale={11}
          blur={2.2}
          far={3.5}
          resolution={perf.contactShadowResolution}
          frames={perf.contactShadowFrames}
          color="#091B3A"
        />

        <OrbitControls
          enableDamping
          dampingFactor={0.06}
          enablePan={false}
          enableZoom={!perf.isMobile}
          target={[0.05, 0.9, 0]}
          minPolarAngle={0.38}
          maxPolarAngle={Math.PI / 2 - 0.08}
          minDistance={4.0}
          maxDistance={9.2}
        />
      </Canvas>
        )}
      </WebGLSafeBoundary>
    </div>
  );
}
