import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ClipboardPaste,
  Coffee,
  Copy,
  Download,
  Eye,
  ImagePlus,
  Maximize2,
  Minimize2,
  Palette,
  RefreshCw,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import MugCanvas from './components/MugCanvas';
import DesignCanvasEditor from './components/DesignCanvasEditor';
import {
  BG_PRESETS,
  CANTEEN_LID_COLORS,
  CERAMIC_COLORS,
  PRODUCTS,
  PRODUCT_TYPES,
} from './constants/mugConfig';
import {
  composeBrandedMockup,
  composeFullWrapTexture,
  computeFitPlacement,
  createMuggySampleImage,
  generateGuideTemplateCanvas,
  renderDesignToPrintCanvas,
} from './utils/textureComposer';

export default function App() {
  // Producto activo: Taza 11 oz, Jarro Térmico, Hoppy o Cantimplora
  const [productType, setProductType] = useState(PRODUCT_TYPES.MUG);
  const product = PRODUCTS[productType];

  // Diseño cargado por el usuario (o ejemplo Muggy inicial)
  const [sourceDesign, setSourceDesign] = useState(null);
  const [hasCustomUpload, setHasCustomUpload] = useState(false);
  const [designLabel, setDesignLabel] = useState('Ejemplo Oficial MUGGY');
  const [placement, setPlacement] = useState({ cx: 0.5, cy: 0.5, wFrac: 1, hFrac: 1 });
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Personalización de color (Taza 11 oz y Cantimplora)
  const [selectedColorId, setSelectedColorId] = useState(PRODUCTS[PRODUCT_TYPES.MUG].defaultColorId);
  const [colorMode, setColorMode] = useState(PRODUCTS[PRODUCT_TYPES.MUG].defaultColorMode);
  const [canteenColorId, setCanteenColorId] = useState(
    PRODUCTS[PRODUCT_TYPES.CANTEEN].defaultColorId
  );

  // Entorno visual y cámara
  const [bgColor, setBgColor] = useState(BG_PRESETS[0].hex);
  const [autoRotate, setAutoRotate] = useState(false);
  const [activePreset, setActivePreset] = useState('classic');
  const [cameraRequest, setCameraRequest] = useState({ presetId: 'classic', nonce: 0 });

  // Exportación y UI
  const [stampCorner, setStampCorner] = useState('bottom-right');
  const [isExporting, setIsExporting] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [guideModalUrl, setGuideModalUrl] = useState(null);

  const fileInputRef = useRef(null);
  const webglCanvasRef = useRef(null);
  const toastTimerRef = useRef(null);

  const printCanvas = useMemo(() => document.createElement('canvas'), []);
  const wrapCanvas = useMemo(() => document.createElement('canvas'), []);
  const [textureVersion, setTextureVersion] = useState(0);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg('');
    }, 3200);
  }, []);

  // Cargar diseño de ejemplo MUGGY si el usuario no subió uno propio
  useEffect(() => {
    if (hasCustomUpload) return;
    let mounted = true;
    createMuggySampleImage(product).then((sampleCanvas) => {
      if (mounted) {
        setSourceDesign(sampleCanvas);
        setDesignLabel('Ejemplo Oficial MUGGY');
        setPlacement(computeFitPlacement(sampleCanvas, product, 'contain'));
      }
    });
    return () => {
      mounted = false;
    };
  }, [product, hasCustomUpload]);

  // Actualizar textura 3D cada vez que cambia producto, diseño o colocación
  useEffect(() => {
    renderDesignToPrintCanvas(sourceDesign, placement, printCanvas, product);
    composeFullWrapTexture(printCanvas, wrapCanvas, product);
    setTextureVersion((v) => v + 1);
  }, [sourceDesign, placement, printCanvas, wrapCanvas, product]);

  const applyImageBlobOrFile = useCallback(
    (blobOrFile, labelName, toastText) => {
      if (!blobOrFile) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          setHasCustomUpload(true);
          setSourceDesign(img);
          setDesignLabel(labelName);
          // Por defecto encaja proporcionalmente sin deformar ni recortar
          setPlacement(computeFitPlacement(img, product, 'contain'));
          showToast(toastText);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(blobOrFile);
    },
    [product, showToast]
  );

  const handleLoadImageFile = useCallback(
    (file) => {
      if (!file) return;
      const validTypes = ['image/png', 'image/jpeg', 'image/webp'];
      if (!validTypes.includes(file.type) && !/\.(png|jpe?g|webp)$/i.test(file.name)) {
        showToast('Formato no compatible. Usá PNG, JPG o WEBP.');
        return;
      }
      const wLabel = String(product.printWidthCm).replace('.', ',');
      const hLabel = String(product.printHeightCm).replace('.', ',');
      applyImageBlobOrFile(
        file,
        file.name,
        `¡Diseño cargado en proporción ${wLabel} × ${hLabel} cm!`
      );
    },
    [applyImageBlobOrFile, product.printWidthCm, product.printHeightCm, showToast]
  );

  // Pegar con Ctrl+V desde cualquier lugar de la página
  useEffect(() => {
    const handleWindowPaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            applyImageBlobOrFile(
              file,
              'Imagen pegada (Ctrl+V)',
              '¡Diseño pegado desde el portapapeles!'
            );
            return;
          }
        }
      }
    };

    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, [applyImageBlobOrFile]);

  const handlePasteFromClipboardButton = useCallback(async () => {
    try {
      if (!navigator.clipboard?.read) {
        showToast('Presioná Ctrl+V para pegar la imagen desde tu portapapeles.');
        return;
      }
      const clipboardItems = await navigator.clipboard.read();
      for (const item of clipboardItems) {
        const imageType = item.types.find((t) => t.startsWith('image/'));
        if (imageType) {
          const blob = await item.getType(imageType);
          applyImageBlobOrFile(
            blob,
            'Imagen pegada (Portapapeles)',
            '¡Diseño pegado desde el portapapeles!'
          );
          return;
        }
      }
      showToast('No hay ninguna imagen copiada en el portapapeles.');
    } catch {
      showToast('Presioná Ctrl+V para pegar la imagen directamente.');
    }
  }, [applyImageBlobOrFile, showToast]);

  const handleSelectProduct = useCallback(
    (nextType) => {
      if (nextType === productType) return;
      const nextProduct = PRODUCTS[nextType];
      setProductType(nextType);
      if (hasCustomUpload && sourceDesign) {
        // Mantener relación proporcional exacta al cambiar entre 21x10 y 21x9,5
        setPlacement((prev) => {
          const srcW = sourceDesign.naturalWidth || sourceDesign.width || 1;
          const srcH = sourceDesign.naturalHeight || sourceDesign.height || 1;
          const imgAspect = srcW / srcH;
          return {
            ...prev,
            hFrac: prev.wFrac * (nextProduct.printAspect / imgAspect),
          };
        });
      }
      setActivePreset('classic');
      setAutoRotate(false);
      setCameraRequest((prev) => ({ presetId: 'classic', nonce: prev.nonce + 1 }));
    },
    [productType, hasCustomUpload, sourceDesign]
  );

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setIsDraggingFile(false);
      const file = e.dataTransfer?.files?.[0];
      if (file) handleLoadImageFile(file);
    },
    [handleLoadImageFile]
  );

  const handleResetView = useCallback(() => {
    setAutoRotate(false);
    setActivePreset('classic');
    setCameraRequest((prev) => ({ presetId: 'classic', nonce: prev.nonce + 1 }));
  }, []);

  const handleSelectPreset = useCallback((presetId) => {
    setAutoRotate(false);
    setActivePreset(presetId);
    setCameraRequest((prev) => ({ presetId, nonce: prev.nonce + 1 }));
  }, []);

  const handleLoadSample = useCallback(async () => {
    setHasCustomUpload(false);
    const sample = await createMuggySampleImage(product);
    setSourceDesign(sample);
    setDesignLabel('Ejemplo Oficial MUGGY');
    setPlacement(computeFitPlacement(sample, product, 'contain'));
  }, [product]);

  const handleClearDesign = useCallback(() => {
    setHasCustomUpload(true);
    setSourceDesign(null);
    setDesignLabel('Sin diseño (Blanco liso)');
    setPlacement({ cx: 0.5, cy: 0.5, wFrac: 1, hFrac: 1 });
  }, []);

  const handleSnapSide = useCallback((targetCx) => {
    setPlacement((prev) => ({
      ...prev,
      cx: targetCx,
      cy: 0.5,
    }));
  }, []);

  const handleFitMode = useCallback(
    (mode) => {
      if (!sourceDesign) return;
      setPlacement(computeFitPlacement(sourceDesign, product, mode));
    },
    [sourceDesign, product]
  );

  const handleViewGuide = useCallback(async () => {
    const canvas = await generateGuideTemplateCanvas(product);
    setGuideModalUrl(canvas.toDataURL('image/png'));
  }, [product]);

  const handleDownloadGuide = useCallback(async () => {
    const canvas = await generateGuideTemplateCanvas(product);
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    const wSlug = String(product.printWidthCm).replace('.', '_');
    const hSlug = String(product.printHeightCm).replace('.', '_');
    a.download = `muggy-plantilla-${product.id}-${wSlug}x${hSlug}cm.png`;
    a.click();
    const wLabel = String(product.printWidthCm).replace('.', ',');
    const hLabel = String(product.printHeightCm).replace('.', ',');
    showToast(`Plantilla ${wLabel} × ${hLabel} cm descargada.`);
  }, [product, showToast]);

  const buildMockupBlob = useCallback(async () => {
    const glCanvas = webglCanvasRef.current;
    if (!glCanvas) throw new Error('Canvas 3D no disponible');
    const composed = await composeBrandedMockup({
      webglCanvas: glCanvas,
      bgColor,
      stampCorner,
    });
    return new Promise((resolve, reject) => {
      composed.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('No se pudo generar el PNG'));
      }, 'image/png');
    });
  }, [bgColor, stampCorner]);

  const handleCopyMockup = useCallback(async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const blob = await buildMockupBlob();
      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        showToast('¡Imagen copiada lista para pegar!');
      } else {
        throw new Error('Clipboard API no disponible');
      }
    } catch {
      try {
        const blob = await buildMockupBlob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `muggy-mockup-${product.id}.png`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Tu navegador restringió el portapapeles; descargamos el PNG.');
      } catch {
        showToast('No se pudo capturar el mockup.');
      }
    } finally {
      setIsExporting(false);
    }
  }, [isExporting, buildMockupBlob, product.id, showToast]);

  const handleDownloadPng = useCallback(async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const blob = await buildMockupBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `muggy-mockup-${product.id}.png`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('¡Mockup PNG descargado con éxito!');
    } catch {
      showToast('No se pudo exportar la imagen PNG.');
    } finally {
      setIsExporting(false);
    }
  }, [isExporting, buildMockupBlob, product.id, showToast]);

  const selectedColor =
    CERAMIC_COLORS.find((c) => c.id === selectedColorId) || CERAMIC_COLORS[0];
  const selectedCanteenColor =
    CANTEEN_LID_COLORS.find((c) => c.id === canteenColorId) || CANTEEN_LID_COLORS[0];
  const hasColorSection =
    productType === PRODUCT_TYPES.MUG || productType === PRODUCT_TYPES.CANTEEN;
  const widthLabel = String(product.printWidthCm).replace('.', ',');
  const heightLabel = String(product.printHeightCm).replace('.', ',');

  return (
    <div className="app-shell">
      <div className="cmy-bar" aria-hidden="true">
        <span className="cmy-cyan" />
        <span className="cmy-yellow" />
        <span className="cmy-magenta" />
      </div>

      <header className="studio-header">
        <div className="brand-group">
          <img
            src="./brand/muggy-logo-transparent.png"
            alt="Logo oficial MUGGY"
            className="brand-logo"
          />
          <div className="brand-titles">
            <h1 className="brand-title">
              MUGGY Mockup 3D
              <span className="brand-badge">{product.badge}</span>
            </h1>
          </div>
        </div>

        <div className="header-cta-row">
          <button
            type="button"
            className="btn-muggy btn-magenta"
            onClick={handleCopyMockup}
            disabled={isExporting}
          >
            <Copy size={17} />
            <span>Copiar Mockup</span>
          </button>
          <button
            type="button"
            className="btn-muggy btn-cyan"
            onClick={handleDownloadPng}
            disabled={isExporting}
          >
            <Download size={17} />
            <span>Descargar PNG</span>
          </button>
        </div>
      </header>

      <main className="studio-workspace">
        <section
          className="viewport-stage"
          style={{ backgroundColor: bgColor }}
          aria-label="Visor 3D interactivo"
        >
          <div className="viewport-waves-overlay" aria-hidden="true" />

          <div className="stage-hud-top">
            <div className="stage-pill-bar">
              <button type="button" className="hud-chip" onClick={handleResetView}>
                <RotateCcw size={14} />
                <span>Centrar / Resetear vista</span>
              </button>

              <button
                type="button"
                className={`hud-chip ${autoRotate ? 'active' : ''}`}
                onClick={() => setAutoRotate((v) => !v)}
              >
                <RefreshCw size={14} />
                <span>{autoRotate ? 'Pausar giro' : 'Girar 360°'}</span>
              </button>
            </div>

            <div className="hud-brand-watermark" aria-hidden="true">
              <img src="./brand/muggy-isotipo-taza.png" alt="" />
              <span>MUGGY</span>
            </div>
          </div>

          <div className="canvas-wrapper">
            <MugCanvas
              productType={productType}
              wrapCanvas={wrapCanvas}
              textureVersion={textureVersion}
              selectedColorHex={selectedColor.hex}
              colorMode={colorMode}
              canteenLidHex={selectedCanteenColor.hex}
              cameraRequest={cameraRequest}
              autoRotate={autoRotate}
              onCanvasReady={(el) => {
                webglCanvasRef.current = el;
              }}
            />
          </div>

          <div className="stage-hud-bottom">
            <div className="camera-presets" role="group" aria-label="Vistas rápidas de cámara">
              {product.cameraPresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset-btn ${activePreset === preset.id ? 'active' : ''}`}
                  onClick={() => handleSelectPreset(preset.id)}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="stage-hint">
              Arrastrá para rotar 360° • Rueda para zoom • Click derecho para mover
            </div>
          </div>
        </section>

        <aside className="controls-panel" aria-label="Controles de personalización">
          <div className="controls-scroll">
            {/* 0. Selector de Producto */}
            <section className="panel-card">
              <div className="panel-card-header">
                <h2 className="panel-card-title">
                  <Coffee size={19} color="#723604" />
                  Producto a Mockupear
                </h2>
                <span className="badge-ratio">{product.shortName}</span>
              </div>

              <div className="product-switcher" role="radiogroup" aria-label="Tipo de producto">
                <button
                  type="button"
                  role="radio"
                  aria-checked={productType === PRODUCT_TYPES.MUG}
                  className={`product-tab ${productType === PRODUCT_TYPES.MUG ? 'active' : ''}`}
                  onClick={() => handleSelectProduct(PRODUCT_TYPES.MUG)}
                >
                  <span className="product-tab-title">Taza 11 oz</span>
                  <span className="product-tab-sub">Cerámica • 21 × 10 cm</span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={productType === PRODUCT_TYPES.THERMAL}
                  className={`product-tab ${
                    productType === PRODUCT_TYPES.THERMAL ? 'active' : ''
                  }`}
                  onClick={() => handleSelectProduct(PRODUCT_TYPES.THERMAL)}
                >
                  <span className="product-tab-title">Jarro Térmico</span>
                  <span className="product-tab-sub">Tapa negra • 21 × 9,5 cm</span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={productType === PRODUCT_TYPES.HOPPY}
                  className={`product-tab ${productType === PRODUCT_TYPES.HOPPY ? 'active' : ''}`}
                  onClick={() => handleSelectProduct(PRODUCT_TYPES.HOPPY)}
                >
                  <span className="product-tab-title">Hoppy</span>
                  <span className="product-tab-sub">23×8 cm • Área 16×8 cm</span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={productType === PRODUCT_TYPES.CANTEEN}
                  className={`product-tab ${
                    productType === PRODUCT_TYPES.CANTEEN ? 'active' : ''
                  }`}
                  onClick={() => handleSelectProduct(PRODUCT_TYPES.CANTEEN)}
                >
                  <span className="product-tab-title">Cantimplora</span>
                  <span className="product-tab-sub">13,5×8 cm • Área 21×9,5 cm</span>
                </button>
              </div>
            </section>

            {/* 1. Carga, pegado Ctrl+V y editor 2D con puntos en esquinas */}
            <section className="panel-card">
              <div className="panel-card-header">
                <h2 className="panel-card-title">
                  <ImagePlus size={19} color="#FF008E" />
                  1. Tu Diseño
                </h2>
                <span className="badge-ratio">
                  {widthLabel} × {heightLabel} cm
                </span>
              </div>

              <div className="upload-paste-row">
                <div
                  className={`dropzone ${isDraggingFile ? 'dragging' : ''}`}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={handleDrop}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                  }}
                >
                  <div className="dropzone-icon">
                    <Upload size={18} />
                  </div>
                  <div className="dropzone-title">Subir o arrastrar imagen</div>
                  <div className="dropzone-sub">PNG, JPG, WEBP • {designLabel}</div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleLoadImageFile(file);
                      e.target.value = '';
                    }}
                  />
                </div>

                <button
                  type="button"
                  className="btn-paste-box"
                  onClick={handlePasteFromClipboardButton}
                  title="Pegar imagen desde el portapapeles (Ctrl+V)"
                >
                  <ClipboardPaste size={20} />
                  <span>Pegar</span>
                  <span style={{ fontSize: '0.68rem', opacity: 0.78 }}>Ctrl+V</span>
                </button>
              </div>

              {/* Editor interactivo 2D con nodos en las 4 esquinas */}
              <div className="template-preview-wrap">
                <div className="template-preview-label">
                  <span>
                    {productType === PRODUCT_TYPES.THERMAL
                      ? 'Zona superior (mové o escalá sin deformar)'
                      : `Área ${widthLabel} × ${heightLabel} cm (mové o escalá sin deformar)`}
                  </span>
                  <span>
                    {widthLabel} × {heightLabel} cm
                  </span>
                </div>

                <DesignCanvasEditor
                  printCanvas={printCanvas}
                  textureVersion={textureVersion}
                  product={product}
                  hasImage={Boolean(sourceDesign)}
                  placement={placement}
                  onChangePlacement={setPlacement}
                />

                <div className="editor-helper-note">
                  Arrastrá la imagen para ubicarla de un solo lado o usá los puntos amarillos de las
                  esquinas para cambiar el tamaño sin deformarla.
                </div>
              </div>

              {/* Ubicación rápida de un solo lado / encaje */}
              <div className="mini-actions">
                <button
                  type="button"
                  className="btn-muggy btn-sm btn-cream"
                  onClick={() => handleSnapSide(0.18)}
                  disabled={!sourceDesign}
                >
                  Lado Izq.
                </button>
                <button
                  type="button"
                  className="btn-muggy btn-sm btn-cream"
                  onClick={() => handleSnapSide(0.5)}
                  disabled={!sourceDesign}
                >
                  Frente
                </button>
                <button
                  type="button"
                  className="btn-muggy btn-sm btn-cream"
                  onClick={() => handleSnapSide(0.82)}
                  disabled={!sourceDesign}
                >
                  Lado Der.
                </button>
                <button
                  type="button"
                  className="btn-muggy btn-sm btn-yellow"
                  onClick={() => handleFitMode('contain')}
                  disabled={!sourceDesign}
                >
                  <Minimize2 size={13} />
                  Ajustar
                </button>
                <button
                  type="button"
                  className="btn-muggy btn-sm btn-cream"
                  onClick={() => handleFitMode('cover')}
                  disabled={!sourceDesign}
                >
                  <Maximize2 size={13} />
                  Llenar
                </button>
              </div>

              <div className="mini-actions">
                <button
                  type="button"
                  className="btn-muggy btn-sm btn-cream"
                  onClick={() => setPlacement((p) => ({ ...p, cx: 0.5, cy: 0.5 }))}
                  disabled={!sourceDesign}
                >
                  <SlidersHorizontal size={13} />
                  Centrar
                </button>
                <button
                  type="button"
                  className="btn-muggy btn-sm btn-cream"
                  onClick={handleLoadSample}
                >
                  <Sparkles size={13} />
                  Ejemplo
                </button>
                <button
                  type="button"
                  className="btn-muggy btn-sm btn-cream"
                  onClick={handleClearDesign}
                >
                  <Trash2 size={13} />
                  Limpio
                </button>
                <button
                  type="button"
                  className="btn-muggy btn-sm btn-cream"
                  onClick={handleViewGuide}
                >
                  <Eye size={13} />
                  Guía
                </button>
                <button
                  type="button"
                  className="btn-muggy btn-sm btn-cyan"
                  onClick={handleDownloadGuide}
                >
                  <Ruler size={13} />
                  Plantilla PNG
                </button>
              </div>
            </section>

            {/* 2. Personalización de colores (Taza 11 oz o Cantimplora Celeste/Rosa) */}
            {productType === PRODUCT_TYPES.MUG && (
              <section className="panel-card">
                <div className="panel-card-header">
                  <h2 className="panel-card-title">
                    <Palette size={19} color="#17C8FE" />
                    2. Color de Taza
                  </h2>
                  <span className="badge-ratio">{selectedColor.name}</span>
                </div>

                <div className="mode-grid" role="radiogroup" aria-label="Modo de aplicación del color">
                  {product.colorModes.map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      role="radio"
                      aria-checked={colorMode === mode.id}
                      className={`mode-pill ${colorMode === mode.id ? 'active' : ''}`}
                      onClick={() => setColorMode(mode.id)}
                      title={mode.desc}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                <div className="swatch-grid" role="radiogroup" aria-label="Paleta de colores">
                  {CERAMIC_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={selectedColorId === c.id}
                      className={`color-option ${selectedColorId === c.id ? 'active' : ''}`}
                      onClick={() => setSelectedColorId(c.id)}
                    >
                      <span className="color-dot" style={{ backgroundColor: c.hex }} />
                      <span>{c.name}</span>
                    </button>
                  ))}
                </div>

                <div className="dropzone-sub" style={{ marginTop: 8 }}>
                  {product.colorNote}
                </div>
              </section>
            )}

            {productType === PRODUCT_TYPES.CANTEEN && (
              <section className="panel-card">
                <div className="panel-card-header">
                  <h2 className="panel-card-title">
                    <Palette size={19} color="#17C8FE" />
                    2. Color de Tapa y Asas
                  </h2>
                  <span className="badge-ratio">{selectedCanteenColor.name}</span>
                </div>

                <div
                  className="swatch-grid swatch-grid-two"
                  role="radiogroup"
                  aria-label="Color de tapa de cantimplora"
                >
                  {CANTEEN_LID_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={canteenColorId === c.id}
                      className={`color-option ${canteenColorId === c.id ? 'active' : ''}`}
                      onClick={() => setCanteenColorId(c.id)}
                    >
                      <span className="color-dot" style={{ backgroundColor: c.hex }} />
                      <span>Tapa {c.name}</span>
                    </button>
                  ))}
                </div>

                <div className="dropzone-sub" style={{ marginTop: 8 }}>
                  {product.colorNote}
                </div>
              </section>
            )}

            {/* 3. Fondo cálido Muggy */}
            <section className="panel-card">
              <div className="panel-card-header">
                <h2 className="panel-card-title">
                  {hasColorSection ? '3.' : '2.'} Fondo Estudio MUGGY
                </h2>
                <span className="badge-ratio">{bgColor.toUpperCase()}</span>
              </div>

              <div className="bg-picker-row">
                {BG_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={`bg-swatch ${
                      bgColor.toLowerCase() === preset.hex.toLowerCase() ? 'active' : ''
                    }`}
                    style={{ backgroundColor: preset.hex }}
                    onClick={() => setBgColor(preset.hex)}
                    title={`${preset.name} (${preset.hex})`}
                    aria-label={preset.name}
                  />
                ))}

                <label className="color-input-pill" title="Ajustar tono de fondo manualmente">
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                  />
                  <span>Personalizar</span>
                </label>
              </div>
            </section>

            {/* 4. Exportación (logo MUGGY + redes) */}
            <section className="export-panel">
              <div className="panel-card-header" style={{ marginBottom: 8 }}>
                <h2 className="panel-card-title">
                  {hasColorSection ? '4.' : '3.'} Exportar con Marca
                </h2>
                <span className="badge-ratio">Logo MUGGY</span>
              </div>

              <div className="export-actions">
                <button
                  type="button"
                  className="btn-muggy btn-magenta"
                  style={{ width: '100%', padding: '12px 18px', fontSize: '1.12rem' }}
                  onClick={handleCopyMockup}
                  disabled={isExporting}
                >
                  <Copy size={19} />
                  <span>
                    {isExporting ? 'Preparando imagen...' : 'Copiar Mockup al Portapapeles'}
                  </span>
                </button>

                <button
                  type="button"
                  className="btn-muggy btn-yellow"
                  style={{ width: '100%' }}
                  onClick={handleDownloadPng}
                  disabled={isExporting}
                >
                  <Download size={18} />
                  <span>Descargar PNG con Logo MUGGY</span>
                </button>
              </div>

              <div className="corner-select">
                <span>Logo MUGGY:</span>
                <div className="corner-chips">
                  {[
                    ['top-left', 'Arr. Izq.'],
                    ['top-right', 'Arr. Der.'],
                    ['bottom-left', 'Ab. Izq.'],
                    ['bottom-right', 'Ab. Der.'],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      className={`corner-chip ${stampCorner === id ? 'active' : ''}`}
                      onClick={() => setStampCorner(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </aside>
      </main>

      {toastMsg && (
        <div className="toast-banner" role="status" aria-live="polite">
          <Check size={20} />
          <span>{toastMsg}</span>
        </div>
      )}

      {guideModalUrl && (
        <div
          className="modal-backdrop"
          onClick={() => setGuideModalUrl(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Plantilla guía ${widthLabel} por ${heightLabel} centímetros`}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                Plantilla Guía {widthLabel} × {heightLabel} cm ({product.shortName})
              </h3>
              <button
                type="button"
                className="btn-muggy btn-sm btn-cream"
                onClick={() => setGuideModalUrl(null)}
                aria-label="Cerrar"
              >
                <X size={16} />
              </button>
            </div>
            <img
              src={guideModalUrl}
              alt={`Plantilla guía ${widthLabel}x${heightLabel} cm`}
              className="modal-img"
            />
            <div className="mini-actions" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
              <button type="button" className="btn-muggy btn-cyan" onClick={handleDownloadGuide}>
                <Download size={17} />
                <span>Descargar Plantilla PNG (300 DPI)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
