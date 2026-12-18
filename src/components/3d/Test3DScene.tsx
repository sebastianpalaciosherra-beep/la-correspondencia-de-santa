'use client';

import { Suspense, useCallback, useState } from 'react';
import Link from 'next/link';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei';
import { ArrowLeft, Play, RotateCcw, Sparkles } from 'lucide-react';
import { CharacterModel } from '@/components/3d/CharacterModel';
import {
  CHARACTER_LIST,
  type AnimationRole,
  type CharacterId,
} from '@/lib/models';

const STAGE_POSITIONS: Record<CharacterId, [number, number, number]> = {
  duende: [-3.0, 0, 0],
  'oso-polar': [-1.0, 0, 0],
  santa: [1.0, 0, 0],
  reno: [3.0, 0, 0],
};

function StudioStage({
  roles,
  onClipsDetected,
}: {
  roles: Record<CharacterId, AnimationRole>;
  onClipsDetected: (id: CharacterId, names: string[]) => void;
}) {
  return (
    <>
      <color attach="background" args={['#E7F4FE']} />
      <fog attach="fog" args={['#E7F4FE', 12, 28]} />

      <hemisphereLight args={['#FFFDF7', '#B3E5FC', 1.15]} />
      <directionalLight
        position={[4.5, 7, 5.5]}
        intensity={2.1}
        color="#FFF3E0"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={22}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-2}
        shadow-bias={-0.0005}
      />
      <directionalLight
        position={[-4, 3.5, -3]}
        intensity={0.85}
        color="#90CAF9"
      />
      <Environment preset="city" environmentIntensity={0.45} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <circleGeometry args={[11, 64]} />
        <meshStandardMaterial color="#F7FBFF" roughness={0.85} metalness={0.02} />
      </mesh>

      {CHARACTER_LIST.map((char) => {
        const [x, , z] = STAGE_POSITIONS[char.id as CharacterId];
        return (
          <mesh
            key={`pedestal-${char.id}`}
            position={[x, -0.001, z]}
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
          >
            <ringGeometry args={[0.58, 0.66, 48]} />
            <meshBasicMaterial color={char.accentColor} transparent opacity={0.45} />
          </mesh>
        );
      })}

      <ContactShadows
        position={[0, 0.001, 0]}
        opacity={0.35}
        scale={13}
        blur={2.2}
        far={3.5}
        color="#1E3A5F"
      />

      <Suspense fallback={null}>
        {CHARACTER_LIST.map((char) => {
          const id = char.id as CharacterId;
          return (
            <CharacterModel
              key={id}
              characterId={id}
              activeRole={roles[id]}
              position={STAGE_POSITIONS[id]}
              onClipsDetected={(names) => onClipsDetected(id, names)}
            />
          );
        })}
      </Suspense>

      <OrbitControls
        enableDamping
        dampingFactor={0.06}
        enablePan={false}
        target={[0, 0.85, 0]}
        minPolarAngle={0.35}
        maxPolarAngle={Math.PI / 2 - 0.05}
        minDistance={4.0}
        maxDistance={12}
      />
    </>
  );
}

export function Test3DScene() {
  const [roles, setRoles] = useState<Record<CharacterId, AnimationRole>>({
    duende: 'idle',
    'oso-polar': 'idle',
    santa: 'idle',
    reno: 'idle',
  });

  const [detectedClips, setDetectedClips] = useState<Record<string, string[]>>({});

  const handleClipsDetected = useCallback((id: CharacterId, names: string[]) => {
    setDetectedClips((prev) => {
      const existing = prev[id];
      if (existing && existing.join(',') === names.join(',')) return prev;
      return { ...prev, [id]: names };
    });
  }, []);

  const setAllRole = (role: AnimationRole) => {
    setRoles({
      duende: role,
      'oso-polar': role,
      santa: role,
      reno: role,
    });
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/60 bg-white/88 px-5 py-4 shadow-lg backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#E1F5FE] px-4 py-2 text-sm font-semibold text-[#1E88E5] transition hover:bg-[#B3E5FC]"
          >
            <ArrowLeft className="h-4 w-4" />
            Inicio
          </Link>
          <div>
            <h1 className="font-display text-xl font-bold text-[#2D1B18] sm:text-2xl">
              Visor de Verificación 3D — 4 Personajes · 11 Animaciones
            </h1>
            <p className="text-xs text-[#6D544E] sm:text-sm">
              Inspección de escala normalizada (Box3), pies en y = 0, PBR + Draco y crossfade
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAllRole('celebrate')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#E03A2F] px-4 py-2 text-sm font-bold text-white shadow transition hover:bg-[#C62828]"
          >
            <Sparkles className="h-4 w-4" />
            Todos Celebrate
          </button>
          <button
            type="button"
            onClick={() => setAllRole('idle')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#FFFDF7] px-4 py-2 text-sm font-semibold text-[#2D1B18] ring-1 ring-[#E8DCC6] transition hover:bg-[#F6ECDA]"
          >
            <RotateCcw className="h-4 w-4" />
            Resetear Idle
          </button>
        </div>
      </header>

      <div className="relative h-[420px] w-full overflow-hidden rounded-3xl border-4 border-white/90 bg-[#E7F4FE] shadow-2xl sm:h-[520px]">
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, 1.9, 7.6], fov: 42 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <StudioStage roles={roles} onClipsDetected={handleClipsDetected} />
        </Canvas>
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-white/85 px-3.5 py-1.5 text-xs font-medium text-[#2D1B18] shadow backdrop-blur-sm">
          Arrastra para rotar · Rueda/pinch para zoom · Suelo marcado en y = 0
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {CHARACTER_LIST.map((char) => {
          const id = char.id as CharacterId;
          const activeRole = roles[id];
          const detected = detectedClips[id] ?? [];

          return (
            <article
              key={id}
              className="flex flex-col justify-between rounded-3xl border border-white/60 bg-[#FFFDF7] p-5 shadow-lg"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#2D1B18]">
                      {char.name}
                    </h2>
                    <p className="text-xs text-[#6D544E]">{char.sceneUsage}</p>
                  </div>
                  <span className="rounded-full bg-[#E1F5FE] px-2.5 py-1 text-xs font-bold text-[#1E88E5]">
                    {char.optimizedMB} MB
                  </span>
                </div>

                <div className="mt-3 rounded-xl bg-[#F6ECDA]/70 px-3 py-2 text-xs text-[#6D544E]">
                  <span className="font-semibold text-[#2D1B18]">Clips GLB:</span>{' '}
                  {detected.length > 0 ? detected.join(', ') : 'Cargando...'}
                </div>
              </div>

              <div
                className={`mt-4 grid gap-2 ${
                  char.availableRoles.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                }`}
              >
                {char.availableRoles.map((role) => {
                  const clip = char.clips[role];
                  const isActive = activeRole === role;

                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() =>
                        setRoles((prev) => ({
                          ...prev,
                          [id]: role,
                        }))
                      }
                      className={`flex min-h-[48px] flex-col items-center justify-center rounded-2xl px-2 py-2 text-center transition ${
                        isActive
                          ? 'bg-[#E03A2F] text-white shadow-md ring-2 ring-[#F5B731]'
                          : 'bg-white text-[#2D1B18] ring-1 ring-[#E8DCC6] hover:bg-[#F6ECDA]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1 text-xs font-bold">
                        <Play className="h-3 w-3" />
                        {clip.label}
                      </span>
                      <span
                        className={`mt-0.5 font-mono text-[10px] ${
                          isActive ? 'text-white/90' : 'text-[#6D544E]'
                        }`}
                      >
                        {clip.clipName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
