import { useEffect, useRef, useState } from 'react';

const CORNERS = [
  { id: 'nw', label: 'Redimensionar esquina superior izquierda' },
  { id: 'ne', label: 'Redimensionar esquina superior derecha' },
  { id: 'sw', label: 'Redimensionar esquina inferior izquierda' },
  { id: 'se', label: 'Redimensionar esquina inferior derecha' },
];

export default function DesignCanvasEditor({
  printCanvas,
  textureVersion,
  product,
  hasImage,
  placement,
  onChangePlacement,
}) {
  const containerRef = useRef(null);
  const previewCanvasRef = useRef(null);
  const dragStateRef = useRef(null);
  const [isInteracting, setIsInteracting] = useState(false);

  // Sincroniza el canvas de vista previa con la textura imprimible actual
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !printCanvas) return;
    canvas.width = 630;
    canvas.height = Math.round(630 / product.printAspect);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(printCanvas, 0, 0, canvas.width, canvas.height);
  }, [printCanvas, textureVersion, product.printAspect]);

  useEffect(() => {
    const handlePointerMove = (e) => {
      const drag = dragStateRef.current;
      const box = containerRef.current;
      if (!drag || !box) return;

      const rect = box.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      if (drag.mode === 'move') {
        const dx = (e.clientX - drag.startClientX) / rect.width;
        const dy = (e.clientY - drag.startClientY) / rect.height;

        let nextCx = drag.startPlacement.cx + dx;
        let nextCy = drag.startPlacement.cy + dy;

        // Iman suave al centro y a los tercios (Izq / Frente / Der)
        if (Math.abs(nextCx - 0.5) < 0.018) nextCx = 0.5;
        else if (Math.abs(nextCx - 0.18) < 0.015) nextCx = 0.18;
        else if (Math.abs(nextCx - 0.82) < 0.015) nextCx = 0.82;

        if (Math.abs(nextCy - 0.5) < 0.025) nextCy = 0.5;

        // Mantener al menos un margen visible dentro del área
        nextCx = Math.max(-0.5, Math.min(1.5, nextCx));
        nextCy = Math.max(-0.5, Math.min(1.5, nextCy));

        onChangePlacement({
          ...drag.startPlacement,
          cx: nextCx,
          cy: nextCy,
        });
      } else if (drag.mode === 'resize') {
        const { anchorX, anchorY, signX, signY, startW, startH } = drag;
        const axPx = rect.left + anchorX * rect.width;
        const ayPx = rect.top + anchorY * rect.height;

        const dxPx = signX * (e.clientX - axPx);
        const dyPx = signY * (e.clientY - ayPx);

        const startWPx = startW * rect.width;
        const startHPx = startH * rect.height;
        const denom = startWPx * startWPx + startHPx * startHPx;
        if (denom <= 0) return;

        let scale = (dxPx * startWPx + dyPx * startHPx) / denom;
        const minScale = 0.06 / Math.max(startW, 0.01);
        const maxScale = 3.5 / Math.max(startW, 0.01);
        scale = Math.max(minScale, Math.min(maxScale, scale));

        const nextW = startW * scale;
        const nextH = startH * scale;
        const nextCx = anchorX + signX * (nextW / 2);
        const nextCy = anchorY + signY * (nextH / 2);

        onChangePlacement({
          cx: nextCx,
          cy: nextCy,
          wFrac: nextW,
          hFrac: nextH,
        });
      }
    };

    const handlePointerUp = () => {
      if (dragStateRef.current) {
        dragStateRef.current = null;
        setIsInteracting(false);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [onChangePlacement]);

  const startMove = (e) => {
    if (!hasImage) return;
    e.preventDefault();
    e.stopPropagation();
    dragStateRef.current = {
      mode: 'move',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPlacement: { ...placement },
    };
    setIsInteracting(true);
  };

  const startResize = (cornerId, e) => {
    if (!hasImage) return;
    e.preventDefault();
    e.stopPropagation();

    const { cx, cy, wFrac, hFrac } = placement;
    const signX = cornerId.includes('e') ? 1 : -1;
    const signY = cornerId.includes('s') ? 1 : -1;
    // Esquina opuesta como ancla fija para escalar sin deformar
    const anchorX = cx - signX * (wFrac / 2);
    const anchorY = cy - signY * (hFrac / 2);

    dragStateRef.current = {
      mode: 'resize',
      anchorX,
      anchorY,
      signX,
      signY,
      startW: wFrac,
      startH: hFrac,
    };
    setIsInteracting(true);
  };

  const leftPct = (placement.cx - placement.wFrac / 2) * 100;
  const topPct = (placement.cy - placement.hFrac / 2) * 100;
  const widthPct = placement.wFrac * 100;
  const heightPct = placement.hFrac * 100;

  return (
    <div
      ref={containerRef}
      className={`template-preview-box ${hasImage ? 'editable' : ''} ${
        isInteracting ? 'interacting' : ''
      }`}
      style={{ aspectRatio: `${product.printAspect} / 1` }}
    >
      <canvas ref={previewCanvasRef} />

      {/* Guías sutiles de zonas de la taza/jarro */}
      <div className="template-zones-overlay" aria-hidden="true">
        <span className="zone-tag zone-left">Izq.</span>
        <span className="zone-tag zone-center">Frente</span>
        <span className="zone-tag zone-right">Der.</span>
        <div className="template-center-line" />
      </div>

      {/* Caja interactiva con 4 nodos en las esquinas (mantiene proporción 1:1) */}
      {hasImage && (
        <div
          className="design-selection-box"
          style={{
            left: `${leftPct}%`,
            top: `${topPct}%`,
            width: `${widthPct}%`,
            height: `${heightPct}%`,
          }}
          onPointerDown={startMove}
          title="Arrastrá para mover el diseño • Usá los puntos de las esquinas para escalar sin deformar"
        >
          {CORNERS.map((corner) => (
            <button
              key={corner.id}
              type="button"
              className={`corner-handle corner-${corner.id}`}
              onPointerDown={(e) => startResize(corner.id, e)}
              aria-label={corner.label}
              tabIndex={-1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
