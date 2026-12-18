import {
  TIMETRIAL_INITIAL_SEC,
  type CoalWarning,
  type FallingItem,
  type GameMode,
  type GamePhase,
  type SleighCharacterId,
} from '@/components/game/sleigh-types';

interface BgStar {
  xFrac: number;
  yFrac: number;
  r: number;
  phase: number;
}

const BG_STARS: BgStar[] = Array.from({ length: 48 }, (_, i) => ({
  xFrac: ((i * 73 + 17) % 100) / 100,
  yFrac: ((i * 41 + 9) % 68) / 100,
  r: 0.8 + ((i * 19) % 10) * 0.14,
  phase: i * 0.65,
}));

export function drawParallaxArcticSky(
  ctx: CanvasRenderingContext2D,
  nowSec: number,
  w: number,
  h: number,
  parallaxOffsetNorm: number,
  feverActive: boolean,
  slowMoActive: boolean
) {
  // Cielo ártico nocturno
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#061736');
  sky.addColorStop(0.55, slowMoActive ? '#0F3D6E' : '#103775');
  sky.addColorStop(1, '#1C5EA6');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Aurora boreal en movimiento suave
  const auroraGrad = ctx.createLinearGradient(0, 0, w, h * 0.45);
  auroraGrad.addColorStop(0, 'rgba(30, 127, 75, 0)');
  auroraGrad.addColorStop(0.38, 'rgba(72, 209, 150, 0.18)');
  auroraGrad.addColorStop(
    0.72,
    feverActive ? 'rgba(245, 183, 49, 0.22)' : 'rgba(103, 232, 249, 0.12)'
  );
  auroraGrad.addColorStop(1, 'rgba(42, 140, 226, 0)');
  ctx.fillStyle = auroraGrad;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.22);
  ctx.quadraticCurveTo(
    w * 0.35 - parallaxOffsetNorm * 14,
    h * 0.08 + Math.sin(nowSec * 0.65) * 14,
    w * 0.72,
    h * 0.24
  );
  ctx.quadraticCurveTo(w * 0.88, h * 0.31, w, h * 0.15);
  ctx.lineTo(w, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();

  // Estrellas titilantes con parallax muy sutil
  for (const st of BG_STARS) {
    const twinkle = 0.42 + 0.52 * Math.sin(nowSec * 1.6 + st.phase);
    const sx = (st.xFrac * w - parallaxOffsetNorm * 6 + w) % w;
    ctx.fillStyle = `rgba(255, 248, 225, ${twinkle.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, st.yFrac * h, st.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Plano lejano de montañas nevadas (parallax 1)
  const farShift = -parallaxOffsetNorm * 18;
  ctx.fillStyle = 'rgba(147, 197, 253, 0.24)';
  ctx.beginPath();
  ctx.moveTo(-40 + farShift, h - 52);
  ctx.lineTo(w * 0.16 + farShift, h - 122);
  ctx.lineTo(w * 0.34 + farShift, h - 68);
  ctx.lineTo(w * 0.56 + farShift, h - 138);
  ctx.lineTo(w * 0.78 + farShift, h - 72);
  ctx.lineTo(w * 0.96 + farShift, h - 118);
  ctx.lineTo(w + 40 + farShift, h - 54);
  ctx.lineTo(w + 40, h);
  ctx.lineTo(-40, h);
  ctx.closePath();
  ctx.fill();

  // Plano cercano de colinas nevadas (parallax 2)
  const nearShift = -parallaxOffsetNorm * 32;
  ctx.fillStyle = '#D7ECFF';
  ctx.beginPath();
  ctx.moveTo(-50, h - 38);
  ctx.quadraticCurveTo(w * 0.24 + nearShift, h - 68, w * 0.52 + nearShift, h - 42);
  ctx.quadraticCurveTo(w * 0.8 + nearShift, h - 22, w + 50, h - 46);
  ctx.lineTo(w + 50, h);
  ctx.lineTo(-50, h);
  ctx.closePath();
  ctx.fill();

  // Siluetas sutiles de pinos en el plano medio
  ctx.fillStyle = 'rgba(30, 86, 128, 0.35)';
  [0.14, 0.38, 0.67, 0.88].forEach((xf, idx) => {
    const px = xf * w + nearShift * 0.85;
    const py = h - 44 - (idx % 2) * 8;
    ctx.beginPath();
    ctx.moveTo(px, py - 24);
    ctx.lineTo(px - 10, py);
    ctx.lineTo(px + 10, py);
    ctx.closePath();
    ctx.fill();
  });

  // Pista nevada frontal
  ctx.fillStyle = '#F6FAFF';
  ctx.beginPath();
  ctx.moveTo(0, h - 22);
  ctx.quadraticCurveTo(w * 0.4, h - 34, w * 0.75, h - 20);
  ctx.lineTo(w, h - 26);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Borde luminoso en Modo Fiebre Navideña o Cámara Lenta
  if (feverActive) {
    const pulse = 0.28 + 0.16 * Math.sin(nowSec * 6);
    ctx.save();
    ctx.strokeStyle = `rgba(245, 183, 49, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.restore();
  } else if (slowMoActive) {
    ctx.save();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.32)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.restore();
  }
}

export function drawMagnetTethers(
  ctx: CanvasRenderingContext2D,
  sleighX: number,
  sleighY: number,
  items: FallingItem[],
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 4]);
  for (const item of items) {
    if (!item.magnetPulling) continue;
    ctx.beginPath();
    ctx.moveTo(sleighX, sleighY - 8);
    ctx.lineTo(item.x, item.y);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCharacterSleigh(
  ctx: CanvasRenderingContext2D,
  opts: {
    characterId: SleighCharacterId;
    x: number;
    y: number;
    tilt: number;
    invulnerableTimer: number;
    shieldActive: boolean;
    doubleActive: boolean;
    happyTimer: number;
    nowSec: number;
  }
) {
  const {
    characterId,
    x,
    y,
    tilt,
    invulnerableTimer,
    shieldActive,
    doubleActive,
    happyTimer,
    nowSec,
  } = opts;

  ctx.save();
  if (invulnerableTimer > 0 && Math.floor(invulnerableTimer * 12) % 2 === 0) {
    ctx.globalAlpha = 0.42;
  }

  const bounceY = happyTimer > 0 ? -Math.sin(happyTimer * Math.PI * 3) * 4 : 0;
  ctx.translate(x, y + bounceY);
  ctx.rotate(tilt);

  // Sombra sobre la nieve
  ctx.fillStyle = 'rgba(13, 45, 92, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 22, 42, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Aura dorada si Multiplicador x2 está activo
  if (doubleActive) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 213, 79, ${(0.55 + 0.25 * Math.sin(nowSec * 7)).toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 2, 50, 27, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Paleta de trineo según personaje
  const bodyColor =
    characterId === 'duende'
      ? '#1E7F4B'
      : characterId === 'oso'
        ? '#2A8CE2'
        : characterId === 'rodolfo'
          ? '#B45309'
          : '#E03A2F';
  const trimColor = characterId === 'oso' ? '#E0F2FE' : '#FFD54F';
  const runnerColor = characterId === 'oso' ? '#BAE6FD' : '#F5B731';

  // Retrato vectorial del conductor dentro/sobre el trineo
  if (characterId === 'santa') {
    // Saco de regalos atrás
    ctx.fillStyle = '#8E1B16';
    ctx.beginPath();
    ctx.ellipse(-18, -8, 13, 10, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Santa
    ctx.fillStyle = '#FCD5B5';
    ctx.beginPath();
    ctx.arc(4, -12, 9.5, 0, Math.PI * 2);
    ctx.fill();
    // Barba
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(4, -8, 9.2, 0, Math.PI);
    ctx.fill();
    // Gorro
    ctx.fillStyle = '#E03A2F';
    ctx.beginPath();
    ctx.moveTo(-6, -15);
    ctx.quadraticCurveTo(4, -30, 14, -15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-7, -17, 22, 4.5, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(13, -21, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (characterId === 'duende') {
    // Duende ágil con gorro picudo
    ctx.fillStyle = '#FCD5B5';
    ctx.beginPath();
    ctx.arc(2, -11, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E7F4B';
    ctx.beginPath();
    ctx.moveTo(-7, -14);
    ctx.lineTo(1, -30);
    ctx.lineTo(11, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F5B731';
    ctx.beginPath();
    ctx.arc(1, -30, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2D1B18';
    ctx.beginPath();
    ctx.arc(-1, -11, 1.3, 0, Math.PI * 2);
    ctx.arc(5, -11, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (characterId === 'rodolfo') {
    // Rodolfo al frente con astas y nariz roja luminosa
    ctx.strokeStyle = '#6D4C41';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, -18);
    ctx.lineTo(0, -28);
    ctx.moveTo(10, -18);
    ctx.lineTo(14, -28);
    ctx.stroke();

    ctx.fillStyle = '#A16A43';
    ctx.beginPath();
    ctx.ellipse(7, -11, 10, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Nariz brillante guía estelar
    ctx.save();
    ctx.shadowColor = '#FF5252';
    ctx.shadowBlur = 14 + Math.sin(nowSec * 7) * 4;
    ctx.fillStyle = '#E03A2F';
    ctx.beginPath();
    ctx.arc(17, -10, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // Oso Polar Bimbo con bufanda roja
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-4, -20, 3.8, 0, Math.PI * 2);
    ctx.arc(9, -20, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2.5, -12, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2D1B18';
    ctx.beginPath();
    ctx.arc(-1, -13, 1.4, 0, Math.PI * 2);
    ctx.arc(6, -13, 1.4, 0, Math.PI * 2);
    ctx.arc(2.5, -9.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
    // Bufanda navideña
    ctx.fillStyle = '#E03A2F';
    ctx.beginPath();
    ctx.roundRect(-8, -5, 21, 5, 2.5);
    ctx.fill();
  }

  // Cuerpo del trineo temático
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.moveTo(-34, -6);
  ctx.quadraticCurveTo(-30, 12, -16, 13);
  ctx.lineTo(24, 13);
  ctx.quadraticCurveTo(36, 13, 38, -2);
  ctx.quadraticCurveTo(28, -2, 22, 3);
  ctx.lineTo(-22, 3);
  ctx.quadraticCurveTo(-28, -8, -34, -6);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = trimColor;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-34, -6);
  ctx.quadraticCurveTo(-28, -8, -22, 3);
  ctx.lineTo(22, 3);
  ctx.quadraticCurveTo(28, -2, 38, -2);
  ctx.stroke();

  // Patines
  ctx.strokeStyle = runnerColor;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-36, 19);
  ctx.lineTo(32, 19);
  ctx.quadraticCurveTo(43, 19, 43, 9);
  ctx.moveTo(-18, 13);
  ctx.lineTo(-18, 19);
  ctx.moveTo(16, 13);
  ctx.lineTo(16, 19);
  ctx.stroke();

  // Escudo Ártico cristalino visible cuando Bimbo conserva su escudo
  if (shieldActive) {
    ctx.save();
    ctx.shadowColor = '#7DD3FC';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = `rgba(186, 230, 253, ${(0.72 + 0.2 * Math.sin(nowSec * 5)).toFixed(2)})`;
    ctx.fillStyle = 'rgba(125, 211, 252, 0.14)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -1, 52, 31, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function drawFallingItem(ctx: CanvasRenderingContext2D, item: FallingItem) {
  for (let i = 0; i < item.trail.length; i++) {
    const pt = item.trail[i];
    const alpha = ((i + 1) / (item.trail.length + 1)) * 0.25;
    ctx.fillStyle =
      item.kind === 'star' || item.kind === 'pu_double'
        ? `rgba(255, 213, 79, ${alpha})`
        : item.kind === 'cookie'
          ? `rgba(251, 113, 133, ${alpha})`
          : item.kind === 'pu_magnet' || item.kind === 'pu_slowmo'
            ? `rgba(125, 211, 252, ${alpha})`
            : item.kind === 'coal'
              ? `rgba(148, 163, 184, ${alpha * 0.7})`
              : `rgba(255, 243, 196, ${alpha})`;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, (i + 1) * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.rot);

  if (item.kind === 'envelope') {
    ctx.fillStyle = '#FFF8E1';
    ctx.strokeStyle = '#F5B731';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-15, -10, 30, 20, 4);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-14, -9);
    ctx.lineTo(0, 2);
    ctx.lineTo(14, -9);
    ctx.strokeStyle = '#D99B26';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#E03A2F';
    ctx.beginPath();
    ctx.arc(0, 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'gift') {
    ctx.fillStyle = '#E03A2F';
    ctx.beginPath();
    ctx.roundRect(-13, -12, 26, 24, 4);
    ctx.fill();
    ctx.fillStyle = '#FFD54F';
    ctx.fillRect(-3, -12, 6, 24);
    ctx.fillRect(-13, -3, 26, 6);
    ctx.beginPath();
    ctx.arc(-4, -14, 3.5, 0, Math.PI * 2);
    ctx.arc(4, -14, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'star') {
    ctx.shadowColor = '#FFD54F';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#FFD54F';
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 16 : 7;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (item.kind === 'cookie') {
    ctx.shadowColor = '#FB7185';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#C67D3B';
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(-17, 2, -16, -13, -7, -13);
    ctx.bezierCurveTo(-2, -13, 0, -8, 0, -7);
    ctx.bezierCurveTo(0, -8, 2, -13, 7, -13);
    ctx.bezierCurveTo(16, -13, 17, 2, 0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E03A2F';
    ctx.beginPath();
    ctx.arc(0, -1, 3.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'pu_magnet') {
    ctx.shadowColor = '#38BDF8';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#0F2B5B';
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Herradura imán
    ctx.strokeStyle = '#E03A2F';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 1, 7.5, Math.PI, 0, false);
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-9.5, 1, 4, 5);
    ctx.fillRect(5.5, 1, 4, 5);
  } else if (item.kind === 'pu_slowmo') {
    ctx.shadowColor = '#7DD3FC';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#0E4C75';
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Campana de hielo
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.moveTo(-7, 5);
    ctx.quadraticCurveTo(-7, -7, 0, -8);
    ctx.quadraticCurveTo(7, -7, 7, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFD54F';
    ctx.beginPath();
    ctx.arc(0, 7.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'pu_double') {
    ctx.shadowColor = '#F5B731';
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#92400E';
    ctx.strokeStyle = '#FFD54F';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF3C4';
    ctx.font = '800 13px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2X', 0, 1);
  } else {
    // Carbón / obstáculo
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-4, -14);
    ctx.lineTo(9, -11);
    ctx.lineTo(14, 1);
    ctx.lineTo(7, 13);
    ctx.lineTo(-8, 12);
    ctx.lineTo(-14, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.arc(-4, -5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawCoalTelegraphs(
  ctx: CanvasRenderingContext2D,
  warnings: CoalWarning[],
  nowSec: number
) {
  for (const warn of warnings) {
    const blink = 0.55 + 0.45 * Math.sin(nowSec * 24);
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(warn.x, 22);
    ctx.fillStyle = '#E03A2F';
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(-10, 8);
    ctx.lineTo(10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF7';
    ctx.font = '800 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 2);
    ctx.restore();
  }
}

export function drawCanvasHudOverlay(
  ctx: CanvasRenderingContext2D,
  opts: {
    mode: GameMode;
    phase: GamePhase;
    remainingSec: number;
    maxTimeSeen: number;
    timeBonusFlash: number;
    timeBonusLabel: string;
    magnetTimer: number;
    slowmoTimer: number;
    doubleTimer: number;
    powerUpLabels: { magnet: string; slowmo: string; double: string };
    feverLabel: string;
    feverActive: boolean;
    reducedMotion: boolean;
    now: number;
    w: number;
  }
) {
  const {
    mode,
    phase,
    remainingSec,
    maxTimeSeen,
    timeBonusFlash,
    timeBonusLabel,
    magnetTimer,
    slowmoTimer,
    doubleTimer,
    powerUpLabels,
    feverLabel,
    feverActive,
    reducedMotion,
    now,
  } = opts;

  if (phase !== 'playing' && phase !== 'paused') return;

  let nextX = 14;
  const topY = 12;

  // 1. Etiqueta de cronómetro regresivo en vivo (Contrarreloj) a 60 FPS
  if (mode === 'timetrial') {
    const rem = Math.max(0, remainingSec);
    const displaySec = Math.ceil(rem);
    const mm = String(Math.floor(displaySec / 60)).padStart(2, '0');
    const ss = String(displaySec % 60).padStart(2, '0');
    const timeStr = `${mm}:${ss}`;
    const isBonus = timeBonusFlash > 0;
    const isUrgent = !isBonus && rem <= 8;
    const pulseScale =
      isUrgent && !reducedMotion ? 1 + Math.sin(now * 0.012) * 0.035 : 1;

    const pillW = isBonus ? 142 : 112;
    const pillH = 38;

    ctx.save();
    ctx.translate(nextX + pillW / 2, topY + pillH / 2);
    ctx.scale(pulseScale, pulseScale);
    ctx.translate(-(nextX + pillW / 2), -(topY + pillH / 2));

    ctx.shadowColor = isBonus
      ? 'rgba(245, 183, 49, 0.75)'
      : isUrgent
        ? 'rgba(224, 58, 47, 0.55)'
        : 'rgba(7, 27, 62, 0.35)';
    ctx.shadowBlur = isBonus ? 16 : 10;

    ctx.fillStyle = isBonus
      ? 'rgba(255, 248, 225, 0.96)'
      : isUrgent
        ? 'rgba(255, 235, 238, 0.96)'
        : 'rgba(255, 253, 247, 0.92)';
    ctx.strokeStyle = isBonus
      ? '#1E7F4B'
      : isUrgent
        ? '#E03A2F'
        : 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = isBonus || isUrgent ? 2 : 1.5;
    ctx.beginPath();
    ctx.roundRect(nextX, topY, pillW, pillH, 19);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    const iconCx = nextX + 20;
    const iconCy = topY + 17;
    ctx.strokeStyle = isBonus ? '#1E7F4B' : isUrgent ? '#C62828' : '#2A8CE2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(iconCx, iconCy, 7.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(iconCx, iconCy - 4);
    ctx.lineTo(iconCx, iconCy);
    ctx.lineTo(iconCx + 3.2, iconCy + 1.5);
    ctx.stroke();

    ctx.fillStyle = isBonus ? '#1E7F4B' : isUrgent ? '#C62828' : '#2D1B18';
    ctx.font = '800 15px "Fredoka", "Plus Jakarta Sans", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(timeStr, nextX + 34, topY + 17.5);

    if (isBonus && timeBonusLabel) {
      ctx.fillStyle = '#D99B26';
      ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(timeBonusLabel, nextX + 92, topY + 17.5);
    }

    const barX = nextX + 14;
    const barY = topY + pillH - 6.5;
    const barW = pillW - 28;
    const ratio = Math.max(
      0,
      Math.min(1, rem / Math.max(TIMETRIAL_INITIAL_SEC, maxTimeSeen))
    );
    ctx.fillStyle = 'rgba(232, 220, 198, 0.7)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 3, 1.5);
    ctx.fill();
    ctx.fillStyle = isBonus ? '#1E7F4B' : isUrgent ? '#E03A2F' : '#2A8CE2';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW * ratio, 3, 1.5);
    ctx.fill();
    ctx.restore();

    nextX += pillW + 8;
  }

  // 2. Chips de Power-Ups activos con tiempo restante
  const activePowers: Array<{
    label: string;
    rem: number;
    max: number;
    bg: string;
    border: string;
    text: string;
  }> = [];

  if (magnetTimer > 0) {
    activePowers.push({
      label: powerUpLabels.magnet,
      rem: magnetTimer,
      max: 6,
      bg: 'rgba(224, 242, 254, 0.94)',
      border: '#2A8CE2',
      text: '#0F2B5B',
    });
  }
  if (slowmoTimer > 0) {
    activePowers.push({
      label: powerUpLabels.slowmo,
      rem: slowmoTimer,
      max: 5,
      bg: 'rgba(224, 247, 250, 0.94)',
      border: '#0284C7',
      text: '#0C4A6E',
    });
  }
  if (doubleTimer > 0) {
    activePowers.push({
      label: powerUpLabels.double,
      rem: doubleTimer,
      max: 7,
      bg: 'rgba(255, 248, 225, 0.95)',
      border: '#F5B731',
      text: '#92400E',
    });
  }

  for (const pu of activePowers) {
    const pw = 86;
    const ph = 32;
    ctx.save();
    ctx.fillStyle = pu.bg;
    ctx.strokeStyle = pu.border;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(nextX, topY + 2, pw, ph, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pu.text;
    ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${pu.label} ${pu.rem.toFixed(1)}s`, nextX + 9, topY + 16);

    const frac = Math.max(0, Math.min(1, pu.rem / pu.max));
    ctx.fillStyle = 'rgba(45, 27, 24, 0.14)';
    ctx.beginPath();
    ctx.roundRect(nextX + 9, topY + ph - 4.5, pw - 18, 2.5, 1.25);
    ctx.fill();
    ctx.fillStyle = pu.border;
    ctx.beginPath();
    ctx.roundRect(nextX + 9, topY + ph - 4.5, (pw - 18) * frac, 2.5, 1.25);
    ctx.fill();
    ctx.restore();

    nextX += pw + 6;
  }

  // 3. Chip Fiebre Navideña (racha >= 10)
  if (feverActive) {
    const fw = 112;
    const fh = 26;
    const fy = topY + (mode === 'timetrial' || activePowers.length > 0 ? 44 : 4);
    ctx.save();
    ctx.fillStyle = 'rgba(224, 58, 47, 0.92)';
    ctx.strokeStyle = '#FFD54F';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(14, fy, fw, fh, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF3C4';
    ctx.font = '800 10.5px "Fredoka", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(feverLabel, 14 + fw / 2, fy + fh / 2 + 0.5);
    ctx.restore();
  }
}
