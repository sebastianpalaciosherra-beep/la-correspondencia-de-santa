import type { EstampillaId, RegistroCarta } from '@/lib/santa';
import { WAX_SEAL_OPTIONS } from '@/lib/i18n';

function computeWrappedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text
    .trim()
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const lines: string[] = [];

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const words = paragraphs[pIdx].split(/\s+/);
    let line = '';

    for (const word of words) {
      const testLine = line ? `${line} ${word}` : word;
      if (ctx.measureText(testLine).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = testLine;
      }
    }
    if (line) {
      lines.push(line);
    }
    if (pIdx < paragraphs.length - 1) {
      lines.push('');
    }
  }
  return lines;
}

function drawAirmailFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
) {
  ctx.save();
  ctx.shadowColor = 'rgba(13, 71, 161, 0.22)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();

  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(x, y, w, h);

  const pitch = 44;
  const stripeW = 16;
  for (let i = -h; i < w + h; i += pitch) {
    ctx.fillStyle = '#E03A2F';
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + stripeW, y);
    ctx.lineTo(x + i - h + stripeW, y + h);
    ctx.lineTo(x + i - h, y + h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#2A8CE2';
    ctx.beginPath();
    ctx.moveTo(x + i + 22, y);
    ctx.lineTo(x + i + 22 + stripeW, y);
    ctx.lineTo(x + i + 22 - h + stripeW, y + h);
    ctx.lineTo(x + i + 22 - h, y + h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.fillStyle = '#FFFDF7';
  ctx.strokeStyle = '#E8DCC6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x + 22, y + 22, w - 44, h - 44, Math.max(12, radius - 10));
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawIllustratedStamp(
  ctx: CanvasRenderingContext2D,
  id: EstampillaId,
  sx: number,
  sy: number,
  sw: number,
  sh: number
) {
  ctx.save();
  ctx.shadowColor = 'rgba(45, 27, 24, 0.16)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(sx, sy, sw, sh);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = '#D7C4A3';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(sx, sy, sw, sh);

  ctx.fillStyle = '#FFFDF7';
  const notchR = 4.5;
  const step = 14;
  for (let px = sx + 10; px < sx + sw - 6; px += step) {
    ctx.beginPath();
    ctx.arc(px, sy, notchR, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, sy + sh, notchR, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let py = sy + 10; py < sy + sh - 6; py += step) {
    ctx.beginPath();
    ctx.arc(sx, py, notchR, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx + sw, py, notchR, 0, Math.PI * 2);
    ctx.fill();
  }

  const ax = sx + 12;
  const ay = sy + 12;
  const aw = sw - 24;
  const ah = sw - 24;

  ctx.beginPath();
  ctx.roundRect(ax, ay, aw, ah, 8);
  ctx.clip();

  if (id === 'santa') {
    const bg = ctx.createLinearGradient(ax, ay, ax, ay + ah);
    bg.addColorStop(0, '#FFD6D2');
    bg.addColorStop(1, '#FFF1EE');
    ctx.fillStyle = bg;
    ctx.fillRect(ax, ay, aw, ah);

    const cx = ax + aw / 2;
    const cy = ay + ah * 0.57;
    ctx.fillStyle = '#FCD5B5';
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx, cy + 8, 28, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#E03A2F';
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy - 10);
    ctx.quadraticCurveTo(cx, cy - 52, cx + 28, cy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(cx - 30, cy - 14, 60, 11, 5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 22, cy - 32, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2D1B18';
    ctx.beginPath();
    ctx.arc(cx - 9, cy - 1, 2.8, 0, Math.PI * 2);
    ctx.arc(cx + 9, cy - 1, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E03A2F';
    ctx.beginPath();
    ctx.arc(cx, cy + 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'reno') {
    const bg = ctx.createLinearGradient(ax, ay, ax, ay + ah);
    bg.addColorStop(0, '#FFE4A3');
    bg.addColorStop(1, '#FFF8E1');
    ctx.fillStyle = bg;
    ctx.fillRect(ax, ay, aw, ah);

    const cx = ax + aw / 2;
    const cy = ay + ah * 0.6;
    ctx.strokeStyle = '#6D4C41';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 22);
    ctx.lineTo(cx - 26, cy - 46);
    ctx.moveTo(cx - 20, cy - 35);
    ctx.lineTo(cx - 33, cy - 37);
    ctx.moveTo(cx + 14, cy - 22);
    ctx.lineTo(cx + 26, cy - 46);
    ctx.moveTo(cx + 20, cy - 35);
    ctx.lineTo(cx + 33, cy - 37);
    ctx.stroke();

    ctx.fillStyle = '#8D5B3C';
    ctx.beginPath();
    ctx.ellipse(cx - 24, cy - 12, 9, 5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(cx + 24, cy - 12, 9, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#A16A43';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 24, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E6B89C';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2D1B18';
    ctx.beginPath();
    ctx.arc(cx - 9, cy - 4, 3, 0, Math.PI * 2);
    ctx.arc(cx + 9, cy - 4, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E03A2F';
    ctx.beginPath();
    ctx.arc(cx, cy + 9, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'arbol') {
    const bg = ctx.createLinearGradient(ax, ay, ax, ay + ah);
    bg.addColorStop(0, '#C8E6C9');
    bg.addColorStop(1, '#E8F5E9');
    ctx.fillStyle = bg;
    ctx.fillRect(ax, ay, aw, ah);

    const cx = ax + aw / 2;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(ax, ay + ah - 18, aw, 18);
    ctx.fillStyle = '#6D4C41';
    ctx.fillRect(cx - 7, ay + ah - 32, 14, 18);
    ctx.fillStyle = '#1E7F4B';
    ctx.beginPath();
    ctx.moveTo(cx, ay + 42);
    ctx.lineTo(cx - 36, ay + ah - 28);
    ctx.lineTo(cx + 36, ay + ah - 28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2E945B';
    ctx.beginPath();
    ctx.moveTo(cx, ay + 24);
    ctx.lineTo(cx - 28, ay + ah - 48);
    ctx.lineTo(cx + 28, ay + ah - 48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F5B731';
    ctx.beginPath();
    ctx.arc(cx, ay + 15, 6.5, 0, Math.PI * 2);
    ctx.fill();
    [
      [cx - 12, ay + 64, '#E03A2F'],
      [cx + 14, ay + 74, '#F5B731'],
      [cx - 5, ay + 46, '#2A8CE2'],
    ].forEach(([ox, oy, c]) => {
      ctx.fillStyle = c as string;
      ctx.beginPath();
      ctx.arc(ox as number, oy as number, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (id !== 'trineo-oro') {
    const bg = ctx.createLinearGradient(ax, ay, ax, ay + ah);
    bg.addColorStop(0, '#0F2B5B');
    bg.addColorStop(1, '#2A8CE2');
    ctx.fillStyle = bg;
    ctx.fillRect(ax, ay, aw, ah);

    const cx = ax + aw / 2;
    const cy = ay + ah / 2;
    ctx.fillStyle = '#F5B731';
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 34 : 15;
      const angle = (Math.PI / 5) * i - Math.PI / 2;
      const px = cx + Math.cos(angle) * r;
      const py = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (id === 'trineo-oro') {
    const bg = ctx.createLinearGradient(ax, ay, ax + aw, ay + ah);
    bg.addColorStop(0, '#0F2B5B');
    bg.addColorStop(0.65, '#1D4D93');
    bg.addColorStop(1, '#D99B26');
    ctx.fillStyle = bg;
    ctx.fillRect(ax, ay, aw, ah);

    // Estrella guía dorada
    ctx.fillStyle = '#FFF3C4';
    ctx.beginPath();
    const starCx = ax + aw * 0.74;
    const starCy = ay + ah * 0.25;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 12 : 5;
      const angle = (Math.PI / 5) * i - Math.PI / 2;
      const px = starCx + Math.cos(angle) * r;
      const py = starCy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Trineo dorado y rojo
    const scx = ax + aw * 0.5;
    const scy = ay + ah * 0.62;
    ctx.fillStyle = '#E03A2F';
    ctx.beginPath();
    ctx.roundRect(scx - 32, scy - 16, 56, 20, 6);
    ctx.fill();

    ctx.fillStyle = '#F5B731';
    ctx.beginPath();
    ctx.roundRect(scx - 35, scy - 18, 62, 7, 3.5);
    ctx.fill();

    ctx.strokeStyle = '#FFF3C4';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(scx - 38, scy + 14);
    ctx.lineTo(scx + 30, scy + 14);
    ctx.quadraticCurveTo(scx + 42, scy + 14, scx + 42, scy + 2);
    ctx.moveTo(scx - 20, scy + 4);
    ctx.lineTo(scx - 20, scy + 14);
    ctx.moveTo(scx + 14, scy + 4);
    ctx.lineTo(scx + 14, scy + 14);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.fillStyle = id === 'trineo-oro' ? '#92400E' : '#6D544E';
  ctx.font = '800 11px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    id === 'trineo-oro' ? 'TRINEO DE ORO' : 'POLO NORTE',
    sx + sw / 2,
    sy + sh - 12
  );
  ctx.restore();
}

function drawVectorStickerCanvas(
  ctx: CanvasRenderingContext2D,
  id: string,
  cx: number,
  cy: number
) {
  // Medallón blanco con sombra suave tipo calcomanía
  ctx.save();
  ctx.shadowColor = 'rgba(45, 27, 24, 0.16)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = '#E8DCC6';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.stroke();

  if (id === 'baston') {
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#E03A2F';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy + 12);
    ctx.lineTo(cx - 4, cy - 5);
    ctx.arc(cx + 2, cy - 5, 6, Math.PI, 0, false);
    ctx.stroke();

    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 3;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy + 10);
    ctx.lineTo(cx - 4, cy - 5);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (id === 'pino') {
    ctx.fillStyle = '#6D4C41';
    ctx.fillRect(cx - 2.5, cy + 7, 5, 6);
    ctx.fillStyle = '#1E7F4B';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 11);
    ctx.lineTo(cx - 10, cy + 8);
    ctx.lineTo(cx + 10, cy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F5B731';
    ctx.beginPath();
    ctx.arc(cx, cy - 12, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'copo') {
    ctx.strokeStyle = '#2A8CE2';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = (Math.PI / 3) * i;
      const dx = Math.cos(a) * 12;
      const dy = Math.sin(a) * 12;
      ctx.beginPath();
      ctx.moveTo(cx - dx, cy - dy);
      ctx.lineTo(cx + dx, cy + dy);
      ctx.stroke();
    }
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // regalo
    ctx.fillStyle = '#E03A2F';
    ctx.fillRect(cx - 10, cy - 5, 20, 15);
    ctx.fillStyle = '#F5B731';
    ctx.fillRect(cx - 2.5, cy - 7, 5, 17);
    ctx.fillRect(cx - 10, cy + 0.5, 20, 4);
    ctx.beginPath();
    ctx.arc(cx - 3.5, cy - 8, 3.5, 0, Math.PI * 2);
    ctx.arc(cx + 3.5, cy - 8, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawWaxSeal3D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  baseColor: string,
  ringColor: string
) {
  ctx.save();
  ctx.shadowColor = 'rgba(45, 27, 24, 0.28)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;

  const grad = ctx.createRadialGradient(
    cx - radius * 0.28,
    cy - radius * 0.28,
    radius * 0.12,
    cx,
    cy,
    radius
  );
  grad.addColorStop(0, ringColor);
  grad.addColorStop(0.45, baseColor);
  grad.addColorStop(1, '#2D1B18');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 253, 247, 0.65)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.beginPath();
  ctx.ellipse(
    cx - radius * 0.28,
    cy - radius * 0.32,
    radius * 0.28,
    radius * 0.14,
    -0.5,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.fillStyle = '#FFFDF7';
  ctx.font = '800 16px "Fredoka", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S.C.', cx, cy + 1);
  ctx.restore();
}

export async function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    } else {
      resolve(null);
    }
  });
}

export async function triggerCanvasPngDownload(
  canvas: HTMLCanvasElement,
  filename: string
): Promise<void> {
  const blob = await canvasToPngBlob(canvas);
  const link = document.createElement('a');
  link.download = filename;

  if (blob) {
    const objectUrl = URL.createObjectURL(blob);
    link.href = objectUrl;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
    return;
  }

  link.href = canvas.toDataURL('image/png');
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

async function renderPostcardCanvas(
  registro: RegistroCarta,
  locale: 'es' | 'en' = 'es'
): Promise<HTMLCanvasElement | null> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continuar
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 820;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#E1F5FE';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawAirmailFrame(ctx, 36, 36, canvas.width - 72, canvas.height - 72, 30);

  // Píldora de nivel sin emojis
  const badgeText = registro.respuesta.nivelBondad.toUpperCase();
  ctx.font = '800 13px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  const badgeW = Math.max(150, ctx.measureText(badgeText).width + 34);
  ctx.fillStyle = '#FFF3D6';
  ctx.strokeStyle = '#D99B26';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(96, 86, badgeW, 30, 15);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#92400E';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, 113, 101);

  if (registro.respuesta.origen === 'gemini') {
    const workshopBadgeText =
      locale === 'en'
        ? 'OFFICIAL WORKSHOP · NORTH POLE'
        : 'TALLER OFICIAL · POLO NORTE';
    ctx.font = '800 12px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    const wBadgeX = 96 + badgeW + 12;
    const wBadgeW = Math.max(210, ctx.measureText(workshopBadgeText).width + 30);
    ctx.fillStyle = '#E4F5E8';
    ctx.strokeStyle = 'rgba(30, 127, 75, 0.35)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(wBadgeX, 86, wBadgeW, 30, 15);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E7F4B';
    ctx.fillText(workshopBadgeText, wBadgeX + 15, 101);
  }

  ctx.fillStyle = '#E03A2F';
  ctx.font = '700 34px "Fredoka", "Segoe UI", sans-serif';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(
    locale === 'en'
      ? 'OFFICIAL NORTH POLE POSTCARD'
      : 'POSTAL OFICIAL DEL POLO NORTE',
    96,
    158,
    665
  );

  ctx.fillStyle = '#2D1B18';
  ctx.font = '700 20px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(
    `${locale === 'en' ? 'To:' : 'Para:'} ${registro.nombre}  ·  ${registro.ciudad}`,
    96,
    196,
    665
  );

  ctx.fillStyle = '#6D544E';
  ctx.font = '600 15px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(
    registro.edadCategoria ||
      (locale === 'en' ? 'Holiday Spirit' : 'Espíritu Navideño'),
    96,
    224,
    665
  );

  const postDate = new Date(registro.respuesta.fechaRespuesta).toLocaleDateString(
    locale === 'en' ? 'en-US' : 'es-MX',
    { day: '2-digit', month: 'short', year: 'numeric' }
  );
  ctx.save();
  ctx.translate(840, 162);
  ctx.strokeStyle = 'rgba(42, 140, 226, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(42, 140, 226, 0.88)';
  ctx.textAlign = 'center';
  ctx.font = '800 10px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(locale === 'en' ? 'NORTH POLE' : 'POLO NORTE', 0, -16);
  ctx.fillText(locale === 'en' ? 'AIRMAIL' : 'CORREO AÉREO', 0, 2);
  ctx.fillText(postDate.toUpperCase(), 0, 20);
  ctx.restore();

  drawIllustratedStamp(ctx, registro.estampilla, 954, 82, 144, 164);

  ctx.strokeStyle = '#E8DCC6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, 260);
  ctx.lineTo(1100, 260);
  ctx.stroke();

  const maxBodyWidth = 1004;
  const maxBodyHeight = 324;
  const fontScales = [
    { size: 35, lineHeight: 50 },
    { size: 31, lineHeight: 45 },
    { size: 28, lineHeight: 40 },
    { size: 24, lineHeight: 34 },
  ];

  let chosen = fontScales[fontScales.length - 1];
  let wrappedLines: string[] = [];

  for (const scale of fontScales) {
    ctx.font = `600 ${scale.size}px "Caveat", Georgia, serif`;
    const candidateLines = computeWrappedLines(
      ctx,
      registro.respuesta.mensaje,
      maxBodyWidth
    );
    if (candidateLines.length * scale.lineHeight <= maxBodyHeight) {
      chosen = scale;
      wrappedLines = candidateLines;
      break;
    }
    wrappedLines = candidateLines;
  }

  const firstBaselineY = 308;
  const maxLinesCount = Math.floor(maxBodyHeight / chosen.lineHeight);
  const totalLinesToRule = Math.max(5, Math.min(maxLinesCount, wrappedLines.length));

  ctx.strokeStyle = '#EFE3CE';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < totalLinesToRule; i++) {
    const ruleY = firstBaselineY + i * chosen.lineHeight + 8;
    ctx.beginPath();
    ctx.moveTo(96, ruleY);
    ctx.lineTo(1100, ruleY);
    ctx.stroke();
  }

  ctx.fillStyle = '#2D1B18';
  ctx.font = `600 ${chosen.size}px "Caveat", Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  wrappedLines.slice(0, maxLinesCount).forEach((line, idx) => {
    ctx.fillText(line, 96, firstBaselineY + idx * chosen.lineHeight);
  });

  ctx.save();
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = '#E8DCC6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, 634);
  ctx.lineTo(1100, 634);
  ctx.stroke();
  ctx.restore();

  const seal =
    WAX_SEAL_OPTIONS.find((w) => w.id === registro.lacre) ?? WAX_SEAL_OPTIONS[0];
  drawWaxSeal3D(ctx, 138, 694, 40, seal.color, seal.ring);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#6D544E';
  ctx.font = '700 16px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(
    `${locale === 'en' ? 'Tracking Folio:' : 'Folio Postal:'} ${registro.respuesta.codigoPostal}`,
    198,
    686
  );
  ctx.font = '600 13px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(
    locale === 'en'
      ? 'NORTH POLE · CENTRAL OFFICE'
      : 'POLO NORTE · OFICINA CENTRAL',
    198,
    710
  );

  // Stickers vectoriales dibujados en Canvas 2D (cero emojis)
  if (registro.stickers.length > 0) {
    registro.stickers.slice(0, 6).forEach((stickerId, idx) => {
      const sx = 500 + idx * 50;
      const sy = 694;
      drawVectorStickerCanvas(ctx, stickerId, sx, sy);
    });
  }

  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#E03A2F';
  ctx.font = '700 42px "Caveat", Georgia, serif';
  ctx.fillText(registro.respuesta.firma, 1100, 706);

  return canvas;
}

export async function createPostcardPngFile(
  registro: RegistroCarta,
  locale: 'es' | 'en' = 'es'
): Promise<File | null> {
  const canvas = await renderPostcardCanvas(registro, locale);
  if (!canvas) return null;
  const blob = await canvasToPngBlob(canvas);
  if (!blob) return null;
  return new File(
    [blob],
    `postal-santa-${registro.respuesta.codigoPostal}.png`,
    { type: 'image/png' }
  );
}

export async function downloadPostcardPng(
  registro: RegistroCarta,
  locale: 'es' | 'en' = 'es'
): Promise<void> {
  const canvas = await renderPostcardCanvas(registro, locale);
  if (!canvas) return;
  await triggerCanvasPngDownload(
    canvas,
    `postal-santa-${registro.respuesta.codigoPostal}.png`
  );
}
