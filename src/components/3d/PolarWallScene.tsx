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
  NorthPoleSign3D,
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
import { santaSfx } from '@/lib/sfx';
import {
  bindWebGLContextLoss,
  WebGLSafeBoundary,
} from '@/components/3d/WebGLSafeBoundary';

export function PolarWallScene({ onReady }: { onReady?: () => void }) {
  const [manualCelebrate, setManualCelebrate] = useState(false);
  const [autoRole, setAutoRole] = useState<AnimationRole>('idle');
  const containerRef = useRef<HTMLDivElement>(null);
  const perf = useMobileProfile();
  const isViewportActive = useViewportActive(containerRef);
  const reducedMotion = useReducedMotionPref();
  const stepRef = useRef(0);
  const clickTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef(0);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;

    let resetTimer: number | null = null;
    const welcomeStart = window.setTimeout(() => {
      setAutoRole('celebrate');
      resetTimer = window.setTimeout(() => setAutoRole('idle'), 3200);
    }, 450);

    const interval = window.setInterval(() => {
      const nextPose: AnimationRole =
        stepRef.current % 2 === 0 ? 'celebrate' : 'interact';
      stepRef.current += 1;
      setAutoRole(nextPose);
      if (resetTimer) window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => setAutoRole('idle'), 3500);
    }, 9500);

    return () => {
      window.clearTimeout(welcomeStart);
      window.clearInterval(interval);
      if (resetTimer) window.clearTimeout(resetTimer);
      if (clickTimerRef.current) window.clearTimeout(clickTimerRef.current);
    };
  }, [reducedMotion]);

  const handleClick = useCallback(() => {
    const now = performance.now();
    if (now - lastTapRef.current < 500) return;
    lastTapRef.current = now;
    santaSfx.playSparkle();
    setManualCelebrate(true);
    if (clickTimerRef.current) window.clearTimeout(clickTimerRef.current);
    clickTimerRef.current = window.setTimeout(() => setManualCelebrate(false), 2600);
  }, []);

  const handleLoaded = useCallback(() => {
    onReady?.();
  }, [onReady]);

  const activeRole: AnimationRole = manualCelebrate ? 'celebrate' : autoRole;

  return (
    <div ref={containerRef} className="h-full w-full touch-pan-y">
      <WebGLSafeBoundary onFallbackReady={onReady}>
        {contextLost ? (
          <div className="flex h-full w-full items-center justify-center bg-[#52B0F7] p-6 text-center text-sm font-bold text-white">
            Reconectando escena 3D del Polo Norte...
          </div>
        ) : (
      <Canvas
        shadows
        frameloop={isViewportActive ? 'always' : 'demand'}
        dpr={perf.dpr}
        camera={{ position: [0.15, 1.58, 5.85], fov: 42 }}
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
        <color attach="background" args={['#52B0F7']} />
        <fog attach="fog" args={['#9FD6FB', 10.5, 24]} />

        <hemisphereLight args={['#FFFDF8', '#90CAF9', 1.15]} />
        <directionalLight
          position={[4, 6.5, 5]}
          intensity={2.1}
          color="#FFF5E1"
          castShadow
          shadow-mapSize={perf.shadowMapSize}
          shadow-bias={-0.0005}
        />
        <Environment preset="city" environmentIntensity={0.42} />

        <SnowHillsFloor />
        <SnowParticles count={perf.isMobile ? 55 : 110} area={[10, 6, 6]} />

        <PineTree3D position={[-2.9, 0, -4.6]} scale={1.0} />
        <PineTree3D position={[2.9, 0, -4.8]} scale={0.95} />

        {/* Encuadre centrado para contenedor vertical: ni Bimbo ni el letrero tocan bordes */}
        <NorthPoleSign3D position={[0.96, 0, -0.08]} rotationY={-0.24} />
        <GiftBox3D
          position={[-1.12, 0, 0.2]}
          color="#E03A2F"
          ribbonColor="#F5B731"
          size={0.36}
          rotationY={0.25}
        />
        <GiftBox3D
          position={[1.38, 0, 0.35]}
          color="#1E7F4B"
          ribbonColor="#F5B731"
          size={0.3}
          rotationY={-0.3}
        />
        <CandyCane3D position={[-1.42, 0, -0.15]} rotationZ={0.14} scale={0.78} />

        <Suspense fallback={null}>
          <CharacterModel
            characterId="oso-polar"
            activeRole={activeRole}
            position={[-0.26, 0, 0.35]}
            rotationY={0.1}
            followCursor
            onInteractClick={handleClick}
            onLoaded={handleLoaded}
          />
        </Suspense>

        <PooledSparkles
          active={activeRole !== 'idle'}
          idleScale={0.55}
          position={[-0.26, 1.25, 0.45]}
          count={perf.isMobile ? 20 : 32}
          scale={[2.0, 1.8, 1.4]}
          size={4}
          speed={1.0}
          color="#F5B731"
        />

        <ContactShadows
          position={[0, 0.002, 0]}
          opacity={0.35}
          scale={9}
          blur={2.1}
          far={3.5}
          resolution={perf.contactShadowResolution}
          frames={perf.contactShadowFrames}
          color="#1A3C63"
        />

        <OrbitControls
          enableDamping
          dampingFactor={0.06}
          enablePan={false}
          enableZoom={!perf.isMobile}
          target={[0.25, 0.9, 0.1]}
          minPolarAngle={0.35}
          maxPolarAngle={Math.PI / 2 - 0.08}
          minDistance={4.0}
          maxDistance={8.4}
        />
      </Canvas>
        )}
      </WebGLSafeBoundary>
    </div>
  );
}
