'use client';

import { memo, Suspense, useCallback, useEffect, useRef, useState } from 'react';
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
  Mailbox3D,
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

interface HeroMailboxSceneProps {
  elfRole: AnimationRole;
  isSending: boolean;
  onElfClick?: () => void;
  onMailboxClick?: () => void;
  onReady?: () => void;
}

const TAP_COOLDOWN_MS = 500;
const AUTO_CYCLE_MS = 9400;

interface HeroElfAndMailboxStageProps {
  externalRole: AnimationRole;
  isSending: boolean;
  reducedMotion: boolean;
  isMobile: boolean;
  onElfClick?: () => void;
  onMailboxClick?: () => void;
  onReady?: () => void;
}

const HeroElfAndMailboxStage = memo(function HeroElfAndMailboxStage({
  externalRole,
  isSending,
  reducedMotion,
  isMobile,
  onElfClick,
  onMailboxClick,
  onReady,
}: HeroElfAndMailboxStageProps) {
  const [bursting, setBursting] = useState(false);
  const [manualRole, setManualRole] = useState<AnimationRole>('idle');
  const [autoRole, setAutoRole] = useState<AnimationRole>('idle');
  const [replayTrigger, setReplayTrigger] = useState(0);

  const stepRef = useRef(0);
  const lastTapRef = useRef(0);
  const autoWelcomeRef = useRef<number | null>(null);
  const autoIntervalRef = useRef<number | null>(null);
  const autoResetRef = useRef<number | null>(null);
  const manualResetRef = useRef<number | null>(null);
  const burstResetRef = useRef<number | null>(null);

  const clearAutoTimers = useCallback(() => {
    if (autoWelcomeRef.current) {
      window.clearTimeout(autoWelcomeRef.current);
      autoWelcomeRef.current = null;
    }
    if (autoIntervalRef.current) {
      window.clearInterval(autoIntervalRef.current);
      autoIntervalRef.current = null;
    }
    if (autoResetRef.current) {
      window.clearTimeout(autoResetRef.current);
      autoResetRef.current = null;
    }
  }, []);

  const scheduleAutoCycle = useCallback(
    (runWelcome: boolean) => {
      clearAutoTimers();
      if (reducedMotion) return;

      if (runWelcome) {
        autoWelcomeRef.current = window.setTimeout(() => {
          setAutoRole('celebrate');
          autoResetRef.current = window.setTimeout(() => setAutoRole('idle'), 3200);
        }, 550);
      }

      // Ciclo autónomo cada 9.4s que se reinicia limpiamente después de cada toque manual
      autoIntervalRef.current = window.setInterval(() => {
        const nextPose: AnimationRole =
          stepRef.current % 2 === 0 ? 'interact' : 'celebrate';
        stepRef.current += 1;
        setAutoRole(nextPose);
        if (autoResetRef.current) window.clearTimeout(autoResetRef.current);
        autoResetRef.current = window.setTimeout(
          () => setAutoRole('idle'),
          nextPose === 'interact' ? 1600 : 3400
        );
      }, AUTO_CYCLE_MS);
    },
    [clearAutoTimers, reducedMotion]
  );

  useEffect(() => {
    scheduleAutoCycle(true);
    return () => {
      clearAutoTimers();
      if (manualResetRef.current) window.clearTimeout(manualResetRef.current);
      if (burstResetRef.current) window.clearTimeout(burstResetRef.current);
    };
  }, [scheduleAutoCycle, clearAutoTimers]);

  const triggerManualCelebrate = useCallback(
    (source: 'elf' | 'mailbox') => {
      const now = performance.now();
      if (now - lastTapRef.current < TAP_COOLDOWN_MS) return;
      lastTapRef.current = now;

      santaSfx.playSparkle();

      // Pausar y reiniciar el ciclo automático para evitar colisiones de AnimationMixer
      clearAutoTimers();
      setAutoRole('idle');
      setManualRole('celebrate');
      setReplayTrigger((n) => n + 1);

      setBursting(true);
      if (burstResetRef.current) window.clearTimeout(burstResetRef.current);
      burstResetRef.current = window.setTimeout(() => setBursting(false), 1600);

      if (manualResetRef.current) window.clearTimeout(manualResetRef.current);
      manualResetRef.current = window.setTimeout(() => {
        setManualRole('idle');
        scheduleAutoCycle(false);
      }, 3400);

      if (source === 'elf') {
        onElfClick?.();
      } else {
        onMailboxClick?.();
      }
    },
    [clearAutoTimers, scheduleAutoCycle, onElfClick, onMailboxClick]
  );

  const handleElfInteract = useCallback(() => {
    triggerManualCelebrate('elf');
  }, [triggerManualCelebrate]);

  const handleMailboxInteract = useCallback(() => {
    triggerManualCelebrate('mailbox');
  }, [triggerManualCelebrate]);

  const handleCharacterLoaded = useCallback(() => {
    onReady?.();
  }, [onReady]);

  const effectiveRole: AnimationRole = isSending
    ? 'celebrate'
    : manualRole !== 'idle'
      ? manualRole
      : externalRole !== 'idle'
        ? externalRole
        : autoRole;

  const sparklesActive =
    effectiveRole === 'celebrate' ||
    effectiveRole === 'interact' ||
    bursting ||
    isSending;

  return (
    <>
      <Mailbox3D
        position={[-1.02, 0, 0.25]}
        isOpen={isSending || bursting}
        onClick={handleMailboxInteract}
      />

      <Suspense fallback={null}>
        <CharacterModel
          characterId="duende"
          activeRole={effectiveRole}
          replayTrigger={replayTrigger}
          position={[1.02, 0, 0.45]}
          rotationY={-0.18}
          followCursor
          onInteractClick={handleElfInteract}
          onLoaded={handleCharacterLoaded}
        />
      </Suspense>

      <PooledSparkles
        active={sparklesActive}
        position={[1.02, 1.05, 0.6]}
        count={isMobile ? 20 : 34}
        scale={[1.8, 1.7, 1.4]}
        size={4.4}
        speed={1.25}
        color="#F5B731"
      />
    </>
  );
});

export function HeroMailboxScene({
  elfRole,
  isSending,
  onElfClick,
  onMailboxClick,
  onReady,
}: HeroMailboxSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const perf = useMobileProfile();
  const isViewportActive = useViewportActive(containerRef);
  const reducedMotion = useReducedMotionPref();
  const [contextLost, setContextLost] = useState(false);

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
        camera={{ position: [0.05, 1.52, 4.95], fov: 39 }}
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
        <fog attach="fog" args={['#9FD6FB', 10, 24]} />

        <hemisphereLight args={['#FFFDF8', '#90CAF9', 1.15]} />
        <directionalLight
          position={[4, 7, 5]}
          intensity={2.1}
          color="#FFF5E1"
          castShadow
          shadow-mapSize={perf.shadowMapSize}
          shadow-camera-near={1}
          shadow-camera-far={22}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={5}
          shadow-camera-bottom={-2}
          shadow-bias={-0.0005}
        />
        <directionalLight position={[-4, 3, -3]} intensity={0.8} color="#B3E5FC" />
        <Environment preset="city" environmentIntensity={0.42} />

        <SnowHillsFloor />
        <SnowParticles count={perf.isMobile ? 65 : 150} area={[12, 7, 8]} />

        {/* Pino izquierdo ajustado para nunca recortarse contra el borde */}
        <PineTree3D position={[-2.9, 0, -4.9]} scale={1.08} />
        <PineTree3D position={[-1.65, 0, -5.6]} scale={0.88} />
        <PineTree3D position={[3.1, 0, -4.8]} scale={1.08} />
        <PineTree3D position={[4.1, 0, -4.1]} scale={0.85} />

        <NorthPoleSign3D position={[2.25, 0, -1.3]} rotationY={-0.36} />

        <GiftBox3D
          position={[-1.85, 0, 0.3]}
          color="#E03A2F"
          ribbonColor="#F5B731"
          size={0.42}
          rotationY={0.25}
        />
        <GiftBox3D
          position={[-1.52, 0, 0.8]}
          color="#1E7F4B"
          ribbonColor="#E03A2F"
          size={0.32}
          rotationY={-0.3}
        />
        <GiftBox3D
          position={[-2.02, 0, -0.22]}
          color="#F5B731"
          ribbonColor="#E03A2F"
          size={0.34}
          rotationY={0.5}
        />
        <CandyCane3D position={[-2.2, 0, 0.62]} rotationZ={0.18} scale={0.82} />
        <CandyCane3D position={[2.0, 0, 0.45]} rotationZ={-0.16} scale={0.82} />

        <HeroElfAndMailboxStage
          externalRole={elfRole}
          isSending={isSending}
          reducedMotion={reducedMotion}
          isMobile={perf.isMobile}
          onElfClick={onElfClick}
          onMailboxClick={onMailboxClick}
          onReady={onReady}
        />

        <ContactShadows
          position={[0, 0.002, 0]}
          opacity={0.35}
          scale={11}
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
          target={[0, 0.84, 0.22]}
          minPolarAngle={0.35}
          maxPolarAngle={Math.PI / 2 - 0.08}
          minDistance={3.6}
          maxDistance={7.6}
        />
      </Canvas>
        )}
      </WebGLSafeBoundary>
    </div>
  );
}
