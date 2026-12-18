export async function downloadWorkshopPhotoPng({
  rawDataUrl,
  characterId,
  characterName,
  includeFrame,
}: {
  rawDataUrl: string;
  characterId: string;
  characterName: string;
  includeFrame: boolean;
}): Promise<void> {
  if (!includeFrame) {
    const link = document.createElement('a');
    link.download = `taller-polo-norte-${characterId}.png`;
    link.href = rawDataUrl;
    link.click();
    return;
  }

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continuar
    }
  }

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('No se pudo cargar captura 3D'));
    img.src = rawDataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 900;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#E1F5FE';
  ctx.fillRect(0, 0, 1200, 900);

  // Marco exterior postal elegante
  ctx.save();
  ctx.shadowColor = 'rgba(13, 71, 161, 0.24)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.roundRect(36, 36, 1128, 828, 28);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#D99B26';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(52, 52, 1096, 796, 20);
  ctx.stroke();

  // Área de fotografía 3D centrada con cover
  const photoX = 76;
  const photoY = 76;
  const photoW = 1048;
  const photoH = 668;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(photoX, photoY, photoW, photoH, 16);
  ctx.clip();

  const imgRatio = img.width / img.height;
  const boxRatio = photoW / photoH;
  let drawW = photoW;
  let drawH = photoH;
  let drawX = photoX;
  let drawY = photoY;

  if (imgRatio > boxRatio) {
    drawW = photoH * imgRatio;
    drawX = photoX - (drawW - photoW) / 2;
  } else {
    drawH = photoW / imgRatio;
    drawY = photoY - (drawH - photoH) / 2;
  }
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();

  ctx.strokeStyle = '#E8DCC6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(photoX, photoY, photoW, photoH, 16);
  ctx.stroke();

  // Pie de postal del Taller
  ctx.fillStyle = '#E03A2F';
  ctx.font = '700 30px "Fredoka", "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(characterName, 84, 792);

  ctx.fillStyle = '#6D544E';
  ctx.font = '700 14px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText('CORREO DE SANTA · TALLER DEL POLO NORTE', 84, 818);

  // Sello circular derecho
  ctx.save();
  ctx.translate(1062, 794);
  ctx.strokeStyle = '#2A8CE2';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#2A8CE2';
  ctx.textAlign = 'center';
  ctx.font = '800 9px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText('POLO NORTE', 0, -6);
  ctx.fillText('ESTUDIO 3D', 0, 8);
  ctx.restore();

  const link = document.createElement('a');
  link.download = `postal-taller-${characterId}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
