'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  OrbitControls,
} from '@react-three/drei';
import { CharacterModel } from '@/components/3d/CharacterModel';
import {
  CandyCane3D,
  GiftBox3D,
  PineTree3D,
  PooledSparkles,
  SnowParticles,
  TouchPanYBridge,
  useMobileProfile,
  useReducedMotionPref,
  useViewportActive,
} from '@/components/3d/NorthPoleProps';
import type { AnimationRole } from '@/lib/models';
import { santaSfx } from '@/lib/sfx';
import {
  bindWebGLContextLoss,
  WebGLSafeBoundary,
} from '@/components/3d/WebGLSafeBoundary';

interface SantaDeliverySceneProps {
  role?: AnimationRole;
  onSantaClick?: () => void;
  onReady?: () => void;
}

const GARLAND_BULBS: Array<{ x: number; y: number; color: string }> = [
  { x: -1.24, y: 2.66, color: '#E03A2F' },
  { x: -0.78, y: 2.94, color: '#F5B731' },
  { x: -0.26, y: 3.09, color: '#1E7F4B' },
  { x: 0.26, y: 3.09, color: '#2A8CE2' },
  { x: 0.78, y: 2.94, color: '#F5B731' },
  { x: 1.24, y: 2.66, color: '#E03A2F' },
];

export function SantaDeliveryScene({
  role = 'celebrate',
  onSantaClick,
  onReady,
}: SantaDeliverySceneProps) {
  const [activeRole, setActiveRole] = useState<AnimationRole>(role);
  const containerRef = useRef<HTMLDivElement>(null);
  const perf = useMobileProfile();
  const isViewportActive = useViewportActive(containerRef);
  const reducedMotion = useReducedMotionPref();
  const stepRef = useRef(0);
  const resetTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef(0);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);

    if (reducedMotion) {
      setActiveRole(role);
      return;
    }

    // Bienvenida alegre automática al entrar/montar, luego vuelve suave a idle
    setActiveRole('celebrate');
    resetTimerRef.current = window.setTimeout(() => {
      setActiveRole('idle');
    }, 3800);

    const interval = window.setInterval(() => {
      const nextPose: AnimationRole =
        stepRef.current % 2 === 0 ? 'interact' : 'celebrate';
      stepRef.current += 1;
      setActiveRole(nextPose);
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = window.setTimeout(() => {
        setActiveRole('idle');
      }, 3600);
    }, 9800);

    return () => {
      window.clearInterval(interval);
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    };
  }, [role, reducedMotion]);

  const handleClick = useCallback(() => {
    const now = performance.now();
    if (now - lastTapRef.current < 500) return;
    lastTapRef.current = now;
    santaSfx.playSparkle();
    setActiveRole('celebrate');
    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    resetTimerRef.current = window.setTimeout(() => setActiveRole('idle'), 3600);
    onSantaClick?.();
  }, [onSantaClick]);

  const handleLoaded = useCallback(() => {
    onReady?.();
  }, [onReady]);

  // Compensa la rotación de cadera (-0.22 rad) en human_000066 para mirar siempre al frente
  const santaFacingYaw = activeRole === 'celebrate' ? 0.28 : 0.04;

  return (
    <div ref={containerRef} className="h-full w-full touch-pan-y">
      <WebGLSafeBoundary onFallbackReady={onReady}>
        {contextLost ? (
          <div className="flex h-full w-full items-center justify-center bg-[#FFEAD2] p-6 text-center text-sm font-bold text-[#2D1B18]">
            Reconectando taller de Santa...
          </div>
        ) : (
      <Canvas
        shadows
        frameloop={isViewportActive ? 'always' : 'demand'}
        dpr={perf.dpr}
        camera={{ position: [0, 1.4, 5.05], fov: 40 }}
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
        <color attach="background" args={['#FFEAD2']} />
        <fog attach="fog" args={['#FFEAD2', 9, 20]} />

        <hemisphereLight args={['#FFF8EC', '#D7A97E', 1.25]} />
        <directionalLight
          position={[3.5, 6.5, 4.8]}
          intensity={2.05}
          color="#FFE0B2"
          castShadow
          shadow-mapSize={perf.shadowMapSize}
          shadow-bias={-0.0005}
        />
        <pointLight
          position={[-2.2, 2.0, 1.6]}
          intensity={2.4}
          color="#FFB300"
          distance={9}
        />
        <Environment preset="apartment" environmentIntensity={0.45} />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]} receiveShadow>
          <circleGeometry args={[9, 48]} />
          <meshStandardMaterial color="#D9A773" roughness={0.75} metalness={0.04} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0.1]} receiveShadow>
          <circleGeometry args={[1.45, 48]} />
          <meshStandardMaterial color="#C62828" roughness={0.85} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.1]}>
          <ringGeometry args={[1.38, 1.48, 48]} />
          <meshStandardMaterial color="#F5B731" roughness={0.4} metalness={0.3} />
        </mesh>

        <group position={[0, 0, -3.9]} raycast={() => null}>
          <mesh position={[0, 2.3, 0]} receiveShadow>
            <boxGeometry args={[12, 5.2, 0.2]} />
            <meshStandardMaterial color="#FFF3E0" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.52, 0.12]}>
            <boxGeometry args={[12, 1.04, 0.08]} />
            <meshStandardMaterial color="#8D6E63" roughness={0.78} />
          </mesh>
          <mesh position={[0, 1.06, 0.14]}>
            <boxGeometry args={[12, 0.09, 0.1]} />
            <meshStandardMaterial color="#6D4C41" roughness={0.75} />
          </mesh>

          <mesh position={[0, 2.02, 0.12]}>
            <ringGeometry args={[1.08, 1.22, 48]} />
            <meshStandardMaterial color="#8D6E63" roughness={0.65} />
          </mesh>
          <mesh position={[0, 2.02, 0.11]}>
            <circleGeometry args={[1.1, 48]} />
            <meshStandardMaterial
              color="#64B5F6"
              emissive="#1E88E5"
              emissiveIntensity={0.38}
            />
          </mesh>
          <mesh position={[0, 2.02, 0.13]}>
            <boxGeometry args={[2.22, 0.08, 0.05]} />
            <meshStandardMaterial color="#8D6E63" roughness={0.65} />
          </mesh>
          <mesh position={[0, 2.02, 0.13]}>
            <boxGeometry args={[0.08, 2.22, 0.05]} />
            <meshStandardMaterial color="#8D6E63" roughness={0.65} />
          </mesh>

          <mesh position={[0, 2.22, 0.16]}>
            <torusGeometry args={[1.44, 0.072, 10, 40, Math.PI]} />
            <meshStandardMaterial color="#1E7F4B" roughness={0.7} />
          </mesh>
          {GARLAND_BULBS.map((b, i) => (
            <mesh key={i} position={[b.x, b.y, 0.24]}>
              <sphereGeometry args={[0.065, 12, 12]} />
              <meshStandardMaterial
                color={b.color}
                emissive={b.color}
                emissiveIntensity={0.85}
              />
            </mesh>
          ))}
        </group>

        <SnowParticles count={perf.isMobile ? 35 : 70} area={[8, 5, 5]} />

        <PineTree3D position={[-2.25, 0, -2.1]} scale={1.1} />
        <GiftBox3D
          position={[1.85, 0, -1.0]}
          color="#E03A2F"
          ribbonColor="#F5B731"
          size={0.44}
          rotationY={0.35}
        />
        <GiftBox3D
          position={[1.45, 0, -1.5]}
          color="#1E7F4B"
          ribbonColor="#F5B731"
          size={0.34}
          rotationY={-0.2}
        />
        <GiftBox3D
          position={[-1.65, 0, -1.15]}
          color="#F5B731"
          ribbonColor="#E03A2F"
          size={0.34}
          rotationY={0.2}
        />
        <CandyCane3D position={[2.25, 0, -0.75]} rotationZ={-0.14} scale={0.8} />

        <Suspense fallback={null}>
          <CharacterModel
            characterId="santa"
            activeRole={activeRole}
            position={[0, 0, 0.15]}
            rotationY={santaFacingYaw}
            followCursor
            onInteractClick={handleClick}
            onLoaded={handleLoaded}
          />
        </Suspense>

        <PooledSparkles
          active={activeRole === 'celebrate'}
          idleScale={0.5}
          position={[0, 1.3, 0.4]}
          count={perf.isMobile ? 20 : 34}
          scale={[2.2, 1.9, 1.4]}
          size={4}
          speed={0.9}
          color="#F5B731"
        />

        <ContactShadows
          position={[0, 0.002, 0]}
          opacity={0.35}
          scale={7.5}
          blur={2.0}
          far={3.5}
          resolution={perf.contactShadowResolution}
          frames={perf.contactShadowFrames}
          color="#4E2A1E"
        />

        <OrbitControls
          enableDamping
          dampingFactor={0.06}
          enablePan={false}
          enableZoom={!perf.isMobile}
          target={[0, 0.95, 0.15]}
          minPolarAngle={0.35}
          maxPolarAngle={Math.PI / 2 - 0.08}
          minDistance={3.5}
          maxDistance={7.6}
        />
      </Canvas>
        )}
      </WebGLSafeBoundary>
    </div>
  );
}
