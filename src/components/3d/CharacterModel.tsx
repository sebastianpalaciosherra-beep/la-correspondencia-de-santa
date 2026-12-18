'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useAnimations, useGLTF } from '@react-three/drei';
import { type ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  CHARACTER_MODELS,
  type AnimationRole,
  type CharacterId,
} from '@/lib/models';

const DRACO_DECODER_PATH = '/draco/';
const DRAG_THRESHOLD_MOUSE_PX = 7;
const DRAG_THRESHOLD_TOUCH_PX = 14;
const INTERACT_COOLDOWN_MS = 500;
const BLOCKED_CLIPS = new Set(['human_000010']);
const DUENDE_IDLE_POSE_CLIP = '__duende_idle_pose';

interface CharacterModelProps {
  characterId: CharacterId;
  activeRole?: AnimationRole;
  replayTrigger?: number;
  position?: [number, number, number];
  rotationY?: number;
  followCursor?: boolean;
  onClipsDetected?: (names: string[]) => void;
  onInteractClick?: () => void;
  onLoaded?: (characterId: CharacterId) => void;
}

export function CharacterModel({
  characterId,
  activeRole = 'idle',
  replayTrigger = 0,
  position = [0, 0, 0],
  rotationY = 0,
  followCursor = true,
  onClipsDetected,
  onInteractClick,
  onLoaded,
}: CharacterModelProps) {
  const config = CHARACTER_MODELS[characterId];
  const { scene, animations } = useGLTF(config.url, DRACO_DECODER_PATH);

  const outerGroupRef = useRef<THREE.Group>(null);
  const animRootRef = useRef<THREE.Group>(null);
  const currentActionRef = useRef<THREE.AnimationAction | null>(null);
  const pointerDownRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const lastInteractTimeRef = useRef(0);
  const hopPhaseRef = useRef(0);
  const onLoadedRef = useRef(onLoaded);
  const onClipsDetectedRef = useRef(onClipsDetected);
  const isTouchDeviceRef = useRef(false);

  onLoadedRef.current = onLoaded;
  onClipsDetectedRef.current = onClipsDetected;

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      isTouchDeviceRef.current = window.matchMedia('(pointer: coarse)').matches;
    }
  }, []);

  const filteredAnimations = useMemo(
    () => animations.filter((clip) => !BLOCKED_CLIPS.has(clip.name)),
    [animations]
  );

  // Para el Duende creamos un clip estático de 2 frames en memoria desde human_000066[0]
  // para poder hacer crossfade real entre idle y celebrate sin reiniciar ni pausar la misma acción.
  const mixerAnimations = useMemo(() => {
    if (characterId !== 'duende') return filteredAnimations;
    const uprightSource = filteredAnimations.find((c) => c.name === 'human_000066');
    if (!uprightSource) return filteredAnimations;
    const idlePoseClip = THREE.AnimationUtils.subclip(
      uprightSource,
      DUENDE_IDLE_POSE_CLIP,
      0,
      2,
      30
    );
    return [...filteredAnimations, idlePoseClip];
  }, [characterId, filteredAnimations]);

  const { clonedScene, normTransform, hitboxRadius } = useMemo(() => {
    const cloned = cloneSkeleton(scene);
    cloned.traverse((obj) => {
      obj.raycast = () => null;
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });

    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const safeHeight = size.y > 0.001 ? size.y : 1;
    const scale = config.targetHeight / safeHeight;
    const widthRadius = Math.max(size.x * scale, size.z * scale) * 0.45;

    return {
      clonedScene: cloned,
      normTransform: {
        scale,
        offset: [
          -center.x * scale,
          -box.min.y * scale,
          -center.z * scale,
        ] as [number, number, number],
      },
      hitboxRadius: Math.min(0.85, Math.max(0.45, widthRadius)),
    };
  }, [scene, config.targetHeight]);

  const { actions, mixer } = useAnimations(mixerAnimations, animRootRef);
  const activeClipName = config.clips[activeRole]?.clipName;

  useEffect(() => {
    if (outerGroupRef.current) {
      outerGroupRef.current.rotation.y = rotationY;
    }
    onLoadedRef.current?.(characterId);
    // Solo al montar/cambiar de personaje para evitar saltos de rotación en re-renders del padre
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [characterId, clonedScene]);

  useEffect(() => {
    onClipsDetectedRef.current?.(filteredAnimations.map((a) => a.name));
  }, [filteredAnimations]);

  useEffect(() => {
    if (
      characterId === 'duende' &&
      (activeRole === 'interact' || activeRole === 'celebrate') &&
      replayTrigger > 0
    ) {
      hopPhaseRef.current = 1;
    } else if (characterId === 'duende' && activeRole === 'interact') {
      hopPhaseRef.current = 1;
    } else if (characterId === 'reno' && activeRole === 'celebrate') {
      hopPhaseRef.current = 1;
    }
  }, [characterId, activeRole, replayTrigger]);

  // Gestión de animaciones con limpieza de pesos previos y crossfade fluido sin saltos
  useEffect(() => {
    const fadeDuration = characterId === 'duende' ? 0.26 : 0.35;

    const cleanupOtherActions = (
      nextAction: THREE.AnimationAction,
      prevAction: THREE.AnimationAction | null
    ) => {
      for (const act of Object.values(actions)) {
        if (!act || act === nextAction) continue;
        act.stopFading();
        if (act === prevAction && act.isRunning()) {
          act.fadeOut(fadeDuration);
        } else if (act.isRunning()) {
          act.stop();
        }
      }
    };

    const playDuendeUprightIdle = () => {
      const idlePose = actions[DUENDE_IDLE_POSE_CLIP];
      if (idlePose) {
        const prev = currentActionRef.current;
        if (prev === idlePose && idlePose.isRunning()) {
          idlePose.stopFading().setEffectiveWeight(1);
          return;
        }
        cleanupOtherActions(idlePose, prev);
        idlePose.stopFading();
        idlePose.reset();
        idlePose.paused = false;
        idlePose.setLoop(THREE.LoopOnce, 1);
        idlePose.clampWhenFinished = true;
        idlePose
          .setEffectiveTimeScale(1)
          .setEffectiveWeight(1)
          .fadeIn(prev ? fadeDuration : 0.01)
          .play();
        currentActionRef.current = idlePose;
        return;
      }

      const fallbackClip = actions['human_000066'];
      if (!fallbackClip) return;
      cleanupOtherActions(fallbackClip, currentActionRef.current);
      fallbackClip.stopFading();
      fallbackClip.reset();
      fallbackClip.time = 0;
      fallbackClip.paused = true;
      fallbackClip.setEffectiveWeight(1).play();
      currentActionRef.current = fallbackClip;
    };

    if (characterId === 'duende' && activeRole === 'idle') {
      playDuendeUprightIdle();
      return;
    }

    if (characterId === 'duende' && activeRole === 'interact') {
      const bowClip = actions['human_000073'];
      if (!bowClip) {
        playDuendeUprightIdle();
        return;
      }

      const prev = currentActionRef.current;
      cleanupOtherActions(bowClip, prev);
      bowClip.stopFading();
      bowClip.reset();
      bowClip.paused = false;
      bowClip.setLoop(THREE.LoopOnce, 1);
      bowClip.clampWhenFinished = false;
      bowClip.setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(0.22).play();
      currentActionRef.current = bowClip;

      const handleFinished = (e: { action: THREE.AnimationAction }) => {
        if (e.action === bowClip) {
          playDuendeUprightIdle();
        }
      };
      mixer.addEventListener('finished', handleFinished);
      return () => {
        mixer.removeEventListener('finished', handleFinished);
      };
    }

    const nextAction =
      (activeClipName &&
        !BLOCKED_CLIPS.has(activeClipName) &&
        actions[activeClipName]) ||
      Object.values(actions).find((a): a is THREE.AnimationAction => Boolean(a));

    if (!nextAction) return;

    const prevAction = currentActionRef.current;

    // Si el Duende ya está en celebrate y recibe otro toque, mantener la pose fluida con el salto sin reiniciar de golpe
    if (
      characterId === 'duende' &&
      prevAction === nextAction &&
      nextAction.isRunning()
    ) {
      nextAction.stopFading().setEffectiveTimeScale(1).setEffectiveWeight(1);
      nextAction.paused = false;
      return;
    }

    cleanupOtherActions(nextAction, prevAction);
    nextAction.stopFading();
    nextAction.reset();
    nextAction.paused = false;
    nextAction.setLoop(THREE.LoopRepeat, Infinity);
    nextAction
      .setEffectiveTimeScale(1)
      .setEffectiveWeight(1)
      .fadeIn(prevAction && prevAction !== nextAction ? fadeDuration : 0.05)
      .play();

    currentActionRef.current = nextAction;
  }, [actions, mixer, characterId, activeRole, activeClipName, replayTrigger]);

  useEffect(() => {
    const root = animRootRef.current;
    return () => {
      mixer.stopAllAction();
      if (root) {
        mixer.uncacheRoot(root);
      }
      currentActionRef.current = null;
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto';
      }
    };
  }, [mixer]);

  useFrame((state, rawDelta) => {
    if (!outerGroupRef.current) return;
    const delta = Math.min(rawDelta, 0.1);

    const t = state.clock.elapsedTime;
    let extraRotY = 0;
    let extraRotZ = 0;
    let extraY = 0;
    let breathScaleY = 1;

    if (characterId === 'duende') {
      if (activeRole === 'idle') {
        // Compensa leve giro de cadera del primer frame de human_000066 + respiración natural
        extraRotY = 0.36;
        extraRotZ = Math.sin(t * 1.35) * 0.015;
        breathScaleY = 1 + Math.sin(t * 2.15) * 0.013;
      } else if (activeRole === 'celebrate') {
        extraRotY = 0.32;
      }
      if (hopPhaseRef.current > 0) {
        hopPhaseRef.current = Math.max(0, hopPhaseRef.current - delta * 1.45);
        const arc = Math.sin(hopPhaseRef.current * Math.PI);
        extraY = arc * 0.14;
        extraRotY += (1 - hopPhaseRef.current) * Math.PI * 0.25 * arc;
      }
    } else if (characterId === 'reno' && hopPhaseRef.current > 0) {
      hopPhaseRef.current = Math.max(0, hopPhaseRef.current - delta * 1.35);
      const arc = Math.sin(hopPhaseRef.current * Math.PI);
      extraY = arc * 0.28;
    }

    const useCursorYaw = followCursor && !isTouchDeviceRef.current;
    const targetRotY =
      (useCursorYaw ? rotationY + state.pointer.x * 0.2 : rotationY) + extraRotY;

    outerGroupRef.current.rotation.y = THREE.MathUtils.damp(
      outerGroupRef.current.rotation.y,
      targetRotY,
      5.0,
      delta
    );
    outerGroupRef.current.rotation.z = THREE.MathUtils.damp(
      outerGroupRef.current.rotation.z,
      extraRotZ,
      5.0,
      delta
    );
    outerGroupRef.current.position.y = THREE.MathUtils.damp(
      outerGroupRef.current.position.y,
      position[1] + extraY,
      10,
      delta
    );
    outerGroupRef.current.scale.y = THREE.MathUtils.damp(
      outerGroupRef.current.scale.y,
      breathScaleY,
      6,
      delta
    );
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!onInteractClick) return;
    pointerDownRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!onInteractClick || !pointerDownRef.current) return;
    if (pointerDownRef.current.id !== e.pointerId) return;

    const dx = e.clientX - pointerDownRef.current.x;
    const dy = e.clientY - pointerDownRef.current.y;
    pointerDownRef.current = null;

    const threshold =
      e.pointerType === 'touch' ? DRAG_THRESHOLD_TOUCH_PX : DRAG_THRESHOLD_MOUSE_PX;

    if (Math.hypot(dx, dy) < threshold) {
      const now = performance.now();
      if (now - lastInteractTimeRef.current < INTERACT_COOLDOWN_MS) return;
      lastInteractTimeRef.current = now;
      e.stopPropagation();
      onInteractClick();
    }
  };

  const handlePointerCancel = () => {
    pointerDownRef.current = null;
  };

  return (
    <group ref={outerGroupRef} position={position}>
      {onInteractClick && (
        <mesh
          position={[0, config.targetHeight / 2, 0]}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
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
          <cylinderGeometry
            args={[hitboxRadius, hitboxRadius, config.targetHeight, 12]}
          />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      <group
        ref={animRootRef}
        position={normTransform.offset}
        scale={normTransform.scale}
      >
        <primitive object={clonedScene} />
      </group>
    </group>
  );
}

for (const model of Object.values(CHARACTER_MODELS)) {
  useGLTF.preload(model.url, DRACO_DECODER_PATH);
}
