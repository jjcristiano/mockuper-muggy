import {
  BRAND_COLORS,
  getPrintCoverageRatio,
  PRODUCTS,
  PRODUCT_TYPES,
} from '../constants/mugConfig';

/**
 * Calcula el rectángulo inicial proporcional (sin deformación) dentro del área imprimible.
 * Por defecto usa encaje "contain" para que diseños cuadrados o de un solo lado no se recorten ni estiren.
 */
export function computeFitPlacement(sourceCanvasOrImg, product, mode = 'contain') {
  if (!sourceCanvasOrImg) {
    return { cx: 0.5, cy: 0.5, wFrac: 1, hFrac: 1 };
  }
  const srcW = sourceCanvasOrImg.naturalWidth || sourceCanvasOrImg.width || 1;
  const srcH = sourceCanvasOrImg.naturalHeight || sourceCanvasOrImg.height || 1;
  const imgAspect = srcW / srcH;
  const printAspect = product.printAspect;

  let wFrac;
  let hFrac;
  if (mode === 'cover') {
    if (imgAspect >= printAspect) {
      hFrac = 1;
      wFrac = imgAspect / printAspect;
    } else {
      wFrac = 1;
      hFrac = printAspect / imgAspect;
    }
  } else {
    // contain: entra completo manteniendo su proporción exacta
    if (imgAspect >= printAspect) {
      wFrac = 1;
      hFrac = printAspect / imgAspect;
    } else {
      hFrac = 1;
      wFrac = imgAspect / printAspect;
    }
  }

  return { cx: 0.5, cy: 0.5, wFrac, hFrac };
}

/**
 * Dibuja una imagen fuente dentro del lienzo exacto del producto
 * usando su rectángulo proporcional (cx, cy, wFrac, hFrac) sin deformar la imagen.
 */
export function renderDesignToPrintCanvas(
  sourceCanvasOrImg,
  placement,
  targetCanvas,
  product = PRODUCTS[PRODUCT_TYPES.MUG]
) {
  const printW = product.printCanvasWidth;
  const printH = product.printCanvasHeight;
  const canvas = targetCanvas || document.createElement('canvas');
  canvas.width = printW;
  canvas.height = printH;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, printW, printH);

  if (!sourceCanvasOrImg) {
    return canvas;
  }

  const srcW = sourceCanvasOrImg.naturalWidth || sourceCanvasOrImg.width;
  const srcH = sourceCanvasOrImg.naturalHeight || sourceCanvasOrImg.height;
  if (!srcW || !srcH) return canvas;

  const { cx = 0.5, cy = 0.5, wFrac = 1, hFrac = 1 } = placement || {};
  const drawW = wFrac * printW;
  const drawH = hFrac * printH;
  const drawX = cx * printW - drawW / 2;
  const drawY = cy * printH - drawH / 2;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sourceCanvasOrImg, drawX, drawY, drawW, drawH);
  ctx.restore();

  return canvas;
}

/**
 * Inserta el lienzo imprimible centrado en la textura 360° del cilindro,
 * dejando un margen blanco puro alrededor del asa (zona no sublimable).
 */
export function composeFullWrapTexture(
  printCanvas,
  targetCanvas,
  product = PRODUCTS[PRODUCT_TYPES.MUG]
) {
  const printW = product.printCanvasWidth;
  const printH = product.printCanvasHeight;
  const coverage = getPrintCoverageRatio(product.outerRadius, product.printWidthCm);
  const fullW = Math.round(printW / coverage);

  const canvas = targetCanvas || document.createElement('canvas');
  canvas.width = fullW;
  canvas.height = printH;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, fullW, printH);

  if (printCanvas) {
    const startX = Math.round((fullW - printW) / 2);
    ctx.drawImage(printCanvas, startX, 0, printW, printH);
  }

  return canvas;
}

function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src) && typeof window !== 'undefined' && !src.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Genera un diseño de ejemplo oficial de MUGGY adaptado a las medidas exactas del producto.
 */
export async function createMuggySampleImage(product = PRODUCTS[PRODUCT_TYPES.MUG]) {
  const canvas = document.createElement('canvas');
  canvas.width = product.printCanvasWidth;
  canvas.height = product.printCanvasHeight;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FFF5EA';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = BRAND_COLORS.bg;
  for (let i = 0; i < 6; i++) {
    const yBase = i * 220;
    ctx.beginPath();
    ctx.moveTo(0, yBase);
    for (let x = 0; x <= canvas.width; x += 210) {
      ctx.bezierCurveTo(x + 70, yBase - 42, x + 140, yBase + 42, x + 210, yBase);
    }
    ctx.lineTo(canvas.width, yBase + 95);
    for (let x = canvas.width; x >= 0; x -= 210) {
      ctx.bezierCurveTo(x - 70, yBase + 137, x - 140, yBase + 53, x - 210, yBase + 95);
    }
    ctx.closePath();
    ctx.fill();
  }

  const confetti = [
    [210, 210, 26, BRAND_COLORS.magenta],
    [350, canvas.height - 200, 22, BRAND_COLORS.cyan],
    [680, 180, 20, BRAND_COLORS.yellow],
    [940, canvas.height - 160, 24, BRAND_COLORS.magenta],
    [1560, 195, 24, BRAND_COLORS.cyan],
    [1830, canvas.height - 190, 22, BRAND_COLORS.yellow],
    [2170, 210, 26, BRAND_COLORS.magenta],
    [2320, canvas.height - 220, 20, BRAND_COLORS.cyan],
  ];
  confetti.forEach(([x, y, r, color]) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#181410';
    ctx.stroke();
  });

  const barH = 24;
  const thirdW = canvas.width / 3;
  [
    [0, BRAND_COLORS.cyan],
    [thirdW, BRAND_COLORS.yellow],
    [thirdW * 2, BRAND_COLORS.magenta],
  ].forEach(([x, color]) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, 0, thirdW + 2, barH);
    ctx.fillRect(x, canvas.height - barH, thirdW + 2, barH);
  });

  try {
    await document.fonts.ready;
  } catch {
    // ignore
  }

  const sizeLabel = `${product.printWidthCm} × ${String(product.printHeightCm).replace('.', ',')} cm`;
  const titleLabel = product.id === PRODUCT_TYPES.THERMAL ? 'tu jarro 3D!' : 'tu taza 3D!';

  try {
    const [logoImg, mascotImg] = await Promise.all([
      loadImg('./brand/muggy-logo-transparent.png'),
      loadImg('./brand/muggy-mascota-transparent.png'),
    ]);

    const mW = 510;
    const mH = (mascotImg.height / mascotImg.width) * mW;
    ctx.drawImage(mascotImg, 1670, (canvas.height - mH) / 2 - 10, mW, mH);

    const lW = 600;
    const lH = (logoImg.height / logoImg.width) * lW;
    ctx.drawImage(logoImg, 250, (canvas.height - lH) / 2 - 15, lW, lH);

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(-340, -210, 680, 420, 48);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = BRAND_COLORS.magenta;
    ctx.font = '70px "Chewy", cursive';
    ctx.textAlign = 'center';
    ctx.fillText('¡Personalizá', 0, -60);
    ctx.fillStyle = BRAND_COLORS.cyan;
    ctx.fillText(titleLabel, 0, 28);

    ctx.fillStyle = '#181410';
    ctx.font = '800 35px "Nunito", sans-serif';
    ctx.fillText(`Subí tu diseño ${sizeLabel}`, 0, 122);
    ctx.restore();
  } catch {
    ctx.fillStyle = BRAND_COLORS.magenta;
    ctx.font = '140px "Chewy", cursive';
    ctx.textAlign = 'center';
    ctx.fillText('MUGGY 3D', canvas.width / 2, canvas.height / 2);
  }

  return canvas;
}

/**
 * Genera una plantilla guía descargable a 300 DPI según el producto activo.
 */
export async function generateGuideTemplateCanvas(product = PRODUCTS[PRODUCT_TYPES.MUG]) {
  const W = product.guideDpiWidth;
  const H = product.guideDpiHeight;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  const pxPerCmX = W / product.printWidthCm;
  const pxPerCmY = H / product.printHeightCm;

  ctx.strokeStyle = '#EFE6DC';
  ctx.lineWidth = 2;
  for (let cm = 1; cm < product.printWidthCm; cm++) {
    const x = cm * pxPerCmX;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let cm = 1; cm < Math.ceil(product.printHeightCm); cm++) {
    const y = cm * pxPerCmY;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  const margin = 0.5 * pxPerCmX;
  ctx.save();
  ctx.setLineDash([18, 14]);
  ctx.strokeStyle = BRAND_COLORS.cyan;
  ctx.lineWidth = 5;
  ctx.strokeRect(margin, margin, W - margin * 2, H - margin * 2);
  ctx.restore();

  ctx.strokeStyle = BRAND_COLORS.magenta;
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, W - 10, H - 10);

  const third = W / 3;
  ctx.save();
  ctx.setLineDash([14, 14]);
  ctx.strokeStyle = '#C9B5A2';
  ctx.lineWidth = 4;
  [third, third * 2].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, 70);
    ctx.lineTo(x, H - 70);
    ctx.stroke();
  });
  ctx.restore();

  ctx.strokeStyle = 'rgba(255, 0, 142, 0.25)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(W / 2, 0);
  ctx.lineTo(W / 2, H);
  ctx.moveTo(0, H / 2);
  ctx.lineTo(W, H / 2);
  ctx.stroke();

  try {
    await document.fonts.ready;
  } catch {
    // ignore
  }

  const hCmLabel = String(product.printHeightCm).replace('.', ',');
  const titleText =
    product.id === PRODUCT_TYPES.THERMAL
      ? `PLANTILLA GUÍA JARRO TÉRMICO (ZONA SUPERIOR) — 21 cm × ${hCmLabel} cm (300 DPI)`
      : `PLANTILLA GUÍA TAZA 11 OZ — 21 cm × ${hCmLabel} cm (300 DPI)`;

  ctx.fillStyle = '#723604';
  ctx.font = '800 34px "Nunito", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('COSTADO IZQUIERDO (Cerca del asa)', third * 0.5, 125);
  ctx.fillText('CENTRO / FRENTE OPUESTO AL ASA', W / 2, 125);
  ctx.fillText('COSTADO DERECHO (Cerca del asa)', third * 2.5, 125);

  ctx.fillStyle = '#181410';
  ctx.font = '900 42px "Nunito", sans-serif';
  ctx.fillText(titleText, W / 2, H / 2 - 22);
  ctx.fillStyle = '#723604';
  ctx.font = '700 30px "Nunito", sans-serif';
  ctx.fillText(
    `Línea magenta: borde exacto 21 × ${hCmLabel} cm • Línea celeste: margen seguro de 5 mm`,
    W / 2,
    H / 2 + 38
  );

  ctx.fillStyle = '#723604';
  ctx.font = '700 22px "Nunito", sans-serif';
  for (let cm = 1; cm < product.printWidthCm; cm++) {
    ctx.fillText(`${cm} cm`, cm * pxPerCmX, H - 22);
  }

  try {
    const logo = await loadImg('./brand/muggy-logo-transparent.png');
    const lW = 290;
    const lH = (logo.height / logo.width) * lW;
    ctx.drawImage(logo, W / 2 - lW / 2, H / 2 + 85, lW, lH);
  } catch {
    // ignore
  }

  return canvas;
}

function drawMuggyWaves(ctx, width, height, baseHex) {
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.fillStyle = 'rgba(114, 54, 4, 0.045)';
  const stepY = 120;
  const waveW = 360;
  for (let y = -40; y < height + stepY; y += stepY) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= width + waveW; x += waveW) {
      ctx.bezierCurveTo(x + waveW * 0.25, y - 26, x + waveW * 0.25, y - 26, x + waveW * 0.5, y);
      ctx.bezierCurveTo(x + waveW * 0.75, y + 26, x + waveW * 0.75, y + 26, x + waveW, y);
    }
    ctx.lineTo(width, y + 44);
    for (let x = width + waveW; x >= 0; x -= waveW) {
      ctx.bezierCurveTo(x - waveW * 0.25, y + 70, x - waveW * 0.25, y + 70, x - waveW * 0.5, y + 44);
      ctx.bezierCurveTo(x - waveW * 0.75, y + 18, x - waveW * 0.75, y + 18, x - waveW, y + 44);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawInstagramIcon(ctx, x, y, size) {
  ctx.save();
  const r = size * 0.26;
  const grad = ctx.createLinearGradient(x, y + size, x + size, y);
  grad.addColorStop(0, '#FEDA75');
  grad.addColorStop(0.25, '#FA7E1E');
  grad.addColorStop(0.55, '#D62976');
  grad.addColorStop(0.8, '#962FBF');
  grad.addColorStop(1, '#4F5BD5');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, r);
  ctx.fill();

  const inset = size * 0.19;
  const innerSize = size - inset * 2;
  const innerR = innerSize * 0.28;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(1.5, size * 0.075);
  ctx.beginPath();
  ctx.roundRect(x + inset, y + inset, innerSize, innerSize, innerR);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size * 0.165, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x + size * 0.7, y + size * 0.3, size * 0.048, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWhatsAppIcon(ctx, x, y, size) {
  ctx.save();
  const cx = x + size / 2;
  const cy = y + size / 2;
  const bgR = size * 0.48;

  // Fondo circular verde WhatsApp
  ctx.fillStyle = '#25D366';
  ctx.beginPath();
  ctx.arc(cx, cy, bgR, 0, Math.PI * 2);
  ctx.fill();

  // Contorno blanco de globo de diálogo
  const bubbleR = size * 0.32;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(1.5, size * 0.072);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy - size * 0.015, bubbleR, Math.PI * 0.78, Math.PI * 2.55, false);
  ctx.lineTo(cx - bubbleR * 0.96, cy + bubbleR * 0.96);
  ctx.closePath();
  ctx.stroke();

  // Auricular telefónico blanco (escalado a viewBox 24x24)
  ctx.translate(x + size * 0.25, y + size * 0.24);
  const s = (size * 0.5) / 24;
  ctx.scale(s, s);
  ctx.fillStyle = '#FFFFFF';
  const phonePath = new Path2D(
    'M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z'
  );
  ctx.fill(phonePath);
  ctx.restore();
}

function isDarkHex(hex) {
  const clean = (hex || '').replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}

/**
 * Compone la imagen final con el render 3D, las ondas Muggy siempre activas,
 * el logo MUGGY con "Sublimación & Bazar" debajo en rosa y Chewy,
 * y en la esquina opuesta el IG y WhatsApp en tipografía Chewy.
 */
export async function composeBrandedMockup({
  webglCanvas,
  bgColor,
  stampCorner = 'bottom-right',
}) {
  const outW = Math.max(webglCanvas.width, 1400);
  const outH = Math.round((webglCanvas.height / webglCanvas.width) * outW);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const ctx = outCanvas.getContext('2d');

  drawMuggyWaves(ctx, outW, outH, bgColor);
  ctx.drawImage(webglCanvas, 0, 0, outW, outH);

  try {
    await Promise.all([
      document.fonts.ready,
      document.fonts.load('400 40px "Chewy"'),
    ]);
  } catch {
    // ignore
  }

  let logoImg = null;
  try {
    logoImg = await loadImg('./brand/muggy-logo-transparent.png');
  } catch {
    logoImg = null;
  }

  const pad = Math.round(outW * 0.032);
  const isTop = stampCorner === 'top-left' || stampCorner === 'top-right';
  const isLeft = stampCorner === 'top-left' || stampCorner === 'bottom-left';

  if (logoImg) {
    const logoRenderW = Math.round(outW * 0.145);
    const logoRenderH = Math.round((logoImg.height / logoImg.width) * logoRenderW);
    const subtitleText = 'Sublimación & Bazar';
    const subtitleFontSize = Math.round(outW * 0.0175);
    const subtitleGap = Math.round(subtitleFontSize * 0.25);

    ctx.save();
    ctx.font = `400 ${subtitleFontSize}px "Chewy", cursive`;
    const subtitleW = ctx.measureText(subtitleText).width;
    ctx.restore();

    const blockW = Math.max(logoRenderW, subtitleW);
    const blockH = logoRenderH + subtitleGap + subtitleFontSize;

    const blockX = isLeft ? pad : outW - blockW - pad;
    const blockY = isTop ? pad : outH - blockH - pad;
    const logoX = blockX + (blockW - logoRenderW) / 2;
    const logoY = blockY;

    ctx.save();
    ctx.shadowColor = 'rgba(24, 20, 16, 0.22)';
    ctx.shadowBlur = Math.round(outW * 0.008);
    ctx.shadowOffsetY = Math.round(outW * 0.003);
    ctx.drawImage(logoImg, logoX, logoY, logoRenderW, logoRenderH);

    // Subtítulo "Sublimación & Bazar" en rosa como la M del logo (#FB028B) y Chewy
    ctx.font = `400 ${subtitleFontSize}px "Chewy", cursive`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FB028B';
    ctx.strokeStyle = '#7E0045';
    ctx.lineWidth = Math.max(1.5, subtitleFontSize * 0.075);
    ctx.lineJoin = 'round';
    const textCenterX = blockX + blockW / 2;
    const textY = logoY + logoRenderH + subtitleGap;
    ctx.strokeText(subtitleText, textCenterX, textY);
    ctx.fillText(subtitleText, textCenterX, textY);
    ctx.restore();
  }

  // Esquina opuesta horizontalmente para IG y WhatsApp
  const contactIsLeft = !isLeft;
  const socialFontSize = Math.round(outW * 0.0195);
  const iconSize = Math.round(socialFontSize * 1.15);
  const iconGap = Math.round(socialFontSize * 0.4);
  const rowGap = Math.round(socialFontSize * 0.42);
  const rowHeight = Math.max(iconSize, socialFontSize);
  const contactTotalH = rowHeight * 2 + rowGap;

  const igText = '@muggy.tazas';
  const wppText = '1167072851';

  ctx.save();
  ctx.font = `400 ${socialFontSize}px "Chewy", cursive`;
  const maxTextW = Math.max(ctx.measureText(igText).width, ctx.measureText(wppText).width);
  const contactBlockW = iconSize + iconGap + maxTextW;

  const contactX = contactIsLeft ? pad : outW - contactBlockW - pad;
  const contactY = isTop ? pad : outH - contactTotalH - pad;

  const textColor = isDarkHex(bgColor) ? '#FFFFFF' : '#181410';

  const drawContactRow = (rowIdx, drawIconFn, label) => {
    const rowTop = contactY + rowIdx * (rowHeight + rowGap);
    const iconY = rowTop + (rowHeight - iconSize) / 2;
    const textX = contactX + iconSize + iconGap;
    const textMidY = rowTop + rowHeight / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(24, 20, 16, 0.18)';
    ctx.shadowBlur = Math.round(outW * 0.005);
    ctx.shadowOffsetY = Math.round(outW * 0.002);
    drawIconFn(ctx, contactX, iconY, iconSize);

    ctx.fillStyle = textColor;
    ctx.font = `400 ${socialFontSize}px "Chewy", cursive`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, textX, textMidY + socialFontSize * 0.05);
    ctx.restore();
  };

  drawContactRow(0, drawInstagramIcon, igText);
  drawContactRow(1, drawWhatsAppIcon, wppText);
  ctx.restore();

  return outCanvas;
}
