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
    img.crossOrigin = 'anonymous';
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

/**
 * Compone la imagen final con el render 3D, el fondo Muggy y ÚNICAMENTE el logo oficial
 * de colores de MUGGY en la esquina elegida (sin texto Chewy adicional).
 */
export async function composeBrandedMockup({
  webglCanvas,
  bgColor,
  useWaves = false,
  stampCorner = 'bottom-right',
}) {
  const outW = Math.max(webglCanvas.width, 1400);
  const outH = Math.round((webglCanvas.height / webglCanvas.width) * outW);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const ctx = outCanvas.getContext('2d');

  if (useWaves) {
    drawMuggyWaves(ctx, outW, outH, bgColor);
  } else {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, outW, outH);
  }

  ctx.drawImage(webglCanvas, 0, 0, outW, outH);

  let logoImg = null;
  try {
    logoImg = await loadImg('./brand/muggy-logo-transparent.png');
  } catch {
    logoImg = null;
  }

  if (logoImg) {
    const pad = Math.round(outW * 0.032);
    const logoRenderW = Math.round(outW * 0.14);
    const logoRenderH = Math.round((logoImg.height / logoImg.width) * logoRenderW);

    let bx = outW - logoRenderW - pad;
    let by = outH - logoRenderH - pad;
    if (stampCorner === 'top-left') {
      bx = pad;
      by = pad;
    } else if (stampCorner === 'top-right') {
      bx = outW - logoRenderW - pad;
      by = pad;
    } else if (stampCorner === 'bottom-left') {
      bx = pad;
      by = outH - logoRenderH - pad;
    }

    ctx.save();
    ctx.shadowColor = 'rgba(24, 20, 16, 0.22)';
    ctx.shadowBlur = Math.round(outW * 0.008);
    ctx.shadowOffsetY = Math.round(outW * 0.003);
    ctx.drawImage(logoImg, bx, by, logoRenderW, logoRenderH);
    ctx.restore();
  }

  return outCanvas;
}
