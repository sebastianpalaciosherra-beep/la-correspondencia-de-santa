import type { RegistroCarta } from '@/lib/santa';
import { WAX_SEAL_OPTIONS } from '@/lib/i18n';
import {
  canvasToPngBlob,
  drawWaxSeal3D,
  triggerCanvasPngDownload,
} from '@/lib/postcard-canvas';

async function renderCertificateCanvas(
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
  canvas.height = 850;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Fondo cielo polar suave
  ctx.fillStyle = '#E1F5FE';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Hoja pergamino crema con sombra elegante
  ctx.save();
  ctx.shadowColor = 'rgba(13, 71, 161, 0.22)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.roundRect(42, 42, 1116, 766, 28);
  ctx.fill();
  ctx.restore();

  // Doble marco dorado champagne
  ctx.strokeStyle = '#D99B26';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(64, 64, 1072, 722, 20);
  ctx.stroke();

  ctx.strokeStyle = '#F5B731';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(78, 78, 1044, 694, 14);
  ctx.stroke();

  // Ornamentos en esquinas
  [
    [88, 88],
    [1112, 88],
    [88, 762],
    [1112, 762],
  ].forEach(([cx, cy]) => {
    ctx.fillStyle = '#D99B26';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  // Banda superior oficial
  ctx.fillStyle = '#E03A2F';
  ctx.beginPath();
  ctx.roundRect(350, 110, 500, 36, 18);
  ctx.fill();

  ctx.fillStyle = '#FFFDF7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 13px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(
    locale === 'en'
      ? 'NORTH POLE POSTAL OFFICE · OFFICIAL REGISTRY'
      : 'OFICINA POSTAL DEL POLO NORTE · REGISTRO OFICIAL',
    600,
    128
  );

  // Título del diploma
  ctx.fillStyle = '#2D1B18';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '700 44px "Fredoka", "Segoe UI", sans-serif';
  ctx.fillText(
    locale === 'en'
      ? "OFFICIAL SANTA'S LIST CERTIFICATE"
      : 'CERTIFICADO DE LA LISTA DE SANTA',
    600,
    212,
    960
  );

  // Divisor dorado con estrella central
  ctx.strokeStyle = '#F5B731';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(220, 238);
  ctx.lineTo(560, 238);
  ctx.moveTo(640, 238);
  ctx.lineTo(980, 238);
  ctx.stroke();

  ctx.fillStyle = '#D99B26';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 15 : 6.5;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const px = 600 + Math.cos(a) * r;
    const py = 238 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Otorgado a
  ctx.fillStyle = '#6D544E';
  ctx.font = '700 16px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(
    locale === 'en' ? 'OFFICIALLY AWARDED TO' : 'OTORGADO OFICIALMENTE A',
    600,
    294
  );

  ctx.fillStyle = '#E03A2F';
  ctx.font = '700 58px "Caveat", Georgia, serif';
  ctx.fillText(registro.nombre, 600, 362, 940);

  ctx.fillStyle = '#2D1B18';
  ctx.font = '700 20px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(
    `${locale === 'en' ? 'Resident of' : 'Residente de'} ${registro.ciudad}`,
    600,
    405,
    920
  );

  // Medalla según comportamiento
  const medalLabel =
    registro.comportamiento >= 80
      ? locale === 'en'
        ? 'GOLDEN LIST'
        : 'LISTA DORADA'
      : registro.comportamiento >= 45
        ? locale === 'en'
          ? 'KIND HEART'
          : 'GRAN CORAZÓN'
        : locale === 'en'
          ? 'PLAYFUL SPIRIT'
          : 'ESPÍRITU TRAVIESO';

  const medalColors =
    registro.comportamiento >= 80
      ? { start: '#FDE68A', mid: '#F5B731', dark: '#92400E' }
      : registro.comportamiento >= 45
        ? { start: '#A7F3D0', mid: '#1E7F4B', dark: '#14532D' }
        : { start: '#FECACA', mid: '#E03A2F', dark: '#7F1D1D' };

  ctx.save();
  const mg = ctx.createRadialGradient(584, 474, 8, 600, 490, 52);
  mg.addColorStop(0, medalColors.start);
  mg.addColorStop(0.6, medalColors.mid);
  mg.addColorStop(1, medalColors.dark);
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(600, 490, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFDF7';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(600, 490, 39, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 20 : 9;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const px = 600 + Math.cos(a) * r;
    const py = 490 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#D99B26';
  ctx.font = '800 18px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(
    `${locale === 'en' ? 'HONORARY DISTINCTION:' : 'MENCIÓN HONORÍFICA:'} ${medalLabel}`,
    600,
    568,
    920
  );

  ctx.fillStyle = '#6D544E';
  ctx.font = '500 17px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(
    locale === 'en'
      ? 'Recognized for kindness, holiday spirit, and correspondence verified by the Elf Workshop for the 2026 season.'
      : 'Por su bondad, espíritu navideño y correspondencia verificada por el Taller de Duendes en la temporada 2026.',
    600,
    604,
    960
  );

  // Pie de diploma: sello de lacre, folio y firma oficial
  const seal =
    WAX_SEAL_OPTIONS.find((w) => w.id === registro.lacre) ?? WAX_SEAL_OPTIONS[0];
  drawWaxSeal3D(ctx, 185, 694, 42, seal.color, seal.ring);

  const formattedDate = new Date(
    registro.respuesta.fechaRespuesta
  ).toLocaleDateString(locale === 'en' ? 'en-US' : 'es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = '#2D1B18';
  ctx.font = '700 16px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(`FOLIO: ${registro.respuesta.codigoPostal}`, 248, 686);
  ctx.fillStyle = '#6D544E';
  ctx.font = '600 14px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(
    locale === 'en'
      ? `Issued on ${formattedDate} · North Pole`
      : `Emitido el ${formattedDate} · Polo Norte`,
    248,
    712
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#E03A2F';
  ctx.font = '700 42px "Caveat", Georgia, serif';
  ctx.fillText(registro.respuesta.firma, 1055, 702);
  ctx.strokeStyle = '#D99B26';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(740, 714);
  ctx.lineTo(1055, 714);
  ctx.stroke();

  return canvas;
}

export async function createCertificatePngFile(
  registro: RegistroCarta,
  locale: 'es' | 'en' = 'es'
): Promise<File | null> {
  const canvas = await renderCertificateCanvas(registro, locale);
  if (!canvas) return null;
  const blob = await canvasToPngBlob(canvas);
  if (!blob) return null;
  return new File(
    [blob],
    `certificado-santa-${registro.respuesta.codigoPostal}.png`,
    { type: 'image/png' }
  );
}

export async function downloadCertificatePng(
  registro: RegistroCarta,
  locale: 'es' | 'en' = 'es'
): Promise<void> {
  const canvas = await renderCertificateCanvas(registro, locale);
  if (!canvas) return;
  await triggerCanvasPngDownload(
    canvas,
    `certificado-santa-${registro.respuesta.codigoPostal}.png`
  );
}
