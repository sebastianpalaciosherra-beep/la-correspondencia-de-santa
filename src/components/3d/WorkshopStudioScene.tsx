'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  OrbitControls,
  Stars,
} from '@react-three/drei';
import { CharacterModel } from '@/components/3d/CharacterModel';
import {
  AuroraBorealis3D,
  GiftBox3D,
  PineTree3D,
  PooledSparkles,
  SnowHillsFloor,
  SnowParticles,
  SunsetSkyDome,
  TouchPanYBridge,
  useMobileProfile,
  useViewportActive,
} from '@/components/3d/NorthPoleProps';
import type { AnimationRole, CharacterId } from '@/lib/models';
import {
  bindWebGLContextLoss,
  WebGLSafeBoundary,
} from '@/components/3d/WebGLSafeBoundary';

export type LightingMode = 'day' | 'sunset' | 'night';
export type SnowIntensity = 'gentle' | 'magic';

function CaptureBridge({
  onBindCapture,
}: {
  onBindCapture: (fn: () => string | null) => void;
}) {
  const { gl, scene, camera } = useThree();
  const fnRef = useRef<() => string | null>(() => {
    gl.render(scene, camera);
    return gl.domElement.toDataURL('image/png');
  });

  useEffect(() => {
    fnRef.current = () => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL('image/png');
    };
    onBindCapture(() => fnRef.current());
  }, [gl, scene, camera, onBindCapture]);

  return null;
}

interface WorkshopStudioSceneProps {
  characterId: CharacterId;
  activeRole: AnimationRole;
  replayTrigger?: number;
  lighting: LightingMode;
  snowIntensity?: SnowIntensity;
  onBindCapture: (fn: () => string | null) => void;
  onCharacterLoaded?: (id: CharacterId) => void;
}

export function WorkshopStudioScene({
  characterId,
  activeRole,
  replayTrigger = 0,
  lighting,
  snowIntensity = 'gentle',
  onBindCapture,
  onCharacterLoaded,
}: WorkshopStudioSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const perf = useMobileProfile();
  const isViewportActive = useViewportActive(containerRef);
  const [contextLost, setContextLost] = useState(false);

  const isNight = lighting === 'night';
  const isSunset = lighting === 'sunset';

  const bgColor = isNight
    ? '#0E244D'
    : isSunset
      ? '#4D5C94'
      : '#52B0F7';
  const fogColor = isNight
    ? '#0E244D'
    : isSunset
      ? '#D99E8E'
      : '#9FD6FB';

  const snowCount = perf.isMobile
    ? snowIntensity === 'magic'
      ? 120
      : 48
    : snowIntensity === 'magic'
      ? 270
      : 95;

  return (
    <div ref={containerRef} className="h-full w-full touch-pan-y">
      <WebGLSafeBoundary
        onFallbackReady={() => onCharacterLoaded?.(characterId)}
      >
        {contextLost ? (
          <div className="flex h-full w-full items-center justify-center bg-[#52B0F7] p-6 text-center text-sm font-bold text-white">
            Reconectando Taller de Duendes...
          </div>
        ) : (
      <Canvas
        shadows
        frameloop={isViewportActive ? 'always' : 'demand'}
        dpr={perf.dpr}
        camera={{ position: [0, 1.55, 4.7], fov: 40 }}
        gl={{
          antialias: perf.antialias,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: true,
        }}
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
        <CaptureBridge onBindCapture={onBindCapture} />
        <color attach="background" args={[bgColor]} />
        <fog attach="fog" args={[fogColor, 14, 30]} />

        {isSunset && <SunsetSkyDome />}

        <hemisphereLight
          args={[
            isNight ? '#7DD3FC' : isSunset ? '#FFD8A8' : '#FFFDF8',
            isNight ? '#1E293B' : isSunset ? '#5C6F9E' : '#90CAF9',
            isNight ? 0.95 : isSunset ? 1.15 : 1.2,
          ]}
        />
        <directionalLight
          position={isSunset ? [5.8, 3.3, 4.5] : [4, 6.5, 5]}
          intensity={isNight ? 1.55 : isSunset ? 2.25 : 2.15}
          color={isNight ? '#FDE68A' : isSunset ? '#FFB56B' : '#FFF5E1'}
          castShadow
          shadow-mapSize={perf.shadowMapSize}
          shadow-bias={-0.0005}
        />
        {isSunset && (
          <directionalLight
            position={[-4.5, 3.2, -2.5]}
            intensity={0.95}
            color="#93B4E8"
          />
        )}
        {isNight && (
          <pointLight
            position={[-2.2, 2.4, 1.5]}
            intensity={2.4}
            color="#34D399"
            distance={11}
          />
        )}
        <Environment
          preset={isNight ? 'night' : isSunset ? 'sunset' : 'city'}
          environmentIntensity={0.45}
        />

        {isNight && (
          <>
            <Stars
              radius={36}
              depth={20}
              count={perf.isMobile ? 320 : 750}
              factor={3}
              saturation={0.3}
              fade
            />
            <AuroraBorealis3D />
          </>
        )}

        <SnowHillsFloor night={isNight} />
        <SnowParticles count={snowCount} area={[11, 7, 7]} />

        <PineTree3D position={[-4.2, 0, -5.6]} scale={1.1} />
        <PineTree3D position={[4.2, 0, -5.8]} scale={1.0} />
        <PineTree3D position={[0.2, 0, -6.8]} scale={1.2} />

        <GiftBox3D
          position={[-2.4, 0, -1.6]}
          color="#E03A2F"
          ribbonColor="#F5B731"
          size={0.42}
          rotationY={0.3}
        />
        <GiftBox3D
          position={[2.4, 0, -1.55]}
          color="#1E7F4B"
          ribbonColor="#F5B731"
          size={0.38}
          rotationY={-0.4}
        />

        <Suspense fallback={null}>
          <CharacterModel
            key={characterId}
            characterId={characterId}
            activeRole={activeRole}
            replayTrigger={replayTrigger}
            position={[0, 0, 0.25]}
            rotationY={characterId === 'reno' ? 0.35 : 0}
            followCursor={false}
            onLoaded={onCharacterLoaded}
          />
        </Suspense>

        <PooledSparkles
          active={activeRole === 'celebrate'}
          position={[0, 1.2, 0.35]}
          count={perf.isMobile ? 20 : 34}
          scale={[2.0, 1.8, 1.5]}
          size={4}
          speed={1.2}
          color="#F5B731"
        />

        <ContactShadows
          position={[0, 0.002, 0]}
          opacity={0.36}
          scale={8}
          blur={2.1}
          far={3.5}
          resolution={perf.contactShadowResolution}
          frames={perf.contactShadowFrames}
          color={isNight ? '#09152E' : '#1E3A5F'}
        />

        <OrbitControls
          enableDamping
          dampingFactor={0.06}
          enablePan={false}
          enableZoom={!perf.isMobile}
          target={[0, 0.9, 0.1]}
          minPolarAngle={0.35}
          maxPolarAngle={Math.PI / 2 - 0.08}
          minDistance={2.8}
          maxDistance={6.5}
        />
      </Canvas>
        )}
      </WebGLSafeBoundary>
    </div>
  );
}
