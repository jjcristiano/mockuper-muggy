// Configuración de productos sublimables MUGGY

export const PRODUCT_TYPES = {
  MUG: 'mug',
  THERMAL: 'thermal',
  HOPPY: 'hoppy',
  CANTEEN: 'canteen',
};

export const PRODUCTS = {
  [PRODUCT_TYPES.MUG]: {
    id: PRODUCT_TYPES.MUG,
    name: 'Taza Cerámica 11 oz',
    shortName: 'Taza 11 oz',
    badge: '11 oz • 21×10 cm',
    outerRadius: 4.2, // Diámetro ~8.4 cm
    wallThickness: 0.36,
    totalHeight: 10.3,
    printBottomY: 0.15,
    printTopY: 10.15, // 10.0 cm exactos
    printWidthCm: 21.0,
    printHeightCm: 10.0,
    printAspect: 21.0 / 10.0,
    printCanvasWidth: 2520, // 120 px/cm
    printCanvasHeight: 1200,
    guideDpiWidth: 2480, // 21 cm @ 300 DPI
    guideDpiHeight: 1181, // 10 cm @ 300 DPI
    defaultColorId: 'white',
    defaultColorMode: 'both',
    colorModes: [
      { id: 'handle', label: 'Solo Asa', desc: 'Asa de color + interior blanco' },
      { id: 'interior', label: 'Solo Interior', desc: 'Interior de color + asa blanca' },
      { id: 'both', label: 'Interior y Asa', desc: 'Interior y asa combinados' },
    ],
    colorNote: 'El cuerpo exterior donde va la sublimación siempre queda blanco puro.',
    cameraPresets: [
      {
        id: 'classic',
        label: 'Vista Clásica',
        position: [-10.8, 5.4, 26.5],
        target: [0.6, -0.35, 0],
      },
      {
        id: 'front',
        label: 'Frente Diseño',
        position: [-27.5, 2.4, 0.01],
        target: [0, -0.35, 0],
      },
      {
        id: 'right',
        label: 'Costado Der.',
        position: [-1.8, 2.8, 27.5],
        target: [0.6, -0.35, 0],
      },
      {
        id: 'left',
        label: 'Costado Izq.',
        position: [-1.8, 2.8, -27.5],
        target: [0.6, -0.35, 0],
      },
      {
        id: 'handle',
        label: 'Asa y Margen',
        position: [24.0, 4.4, 13.5],
        target: [0.8, -0.3, 0],
      },
      {
        id: 'top',
        label: 'Interior',
        position: [-5.5, 23.5, 14.5],
        target: [0, 0.4, 0],
      },
    ],
  },
  [PRODUCT_TYPES.THERMAL]: {
    id: PRODUCT_TYPES.THERMAL,
    name: 'Jarro Térmico',
    shortName: 'Jarro Térmico',
    badge: 'Térmico • 21×9,5 cm',
    outerRadius: 4.2, // Cuerpo superior sublimable ~8.4 cm
    lowerRadius: 3.38, // Base angosta portavasos ~6.76 cm
    totalHeight: 16.5, // Con tapa térmica incluida
    bodyTopY: 15.2, // Donde apoya la tapa
    shoulderBottomY: 4.85,
    shoulderTopY: 5.75,
    printBottomY: 5.82, // Parte SUPERIOR (no la parte angosta de abajo)
    printTopY: 15.02, // 9.2 - 9.5 cm zona cilíndrica superior
    printWidthCm: 21.0,
    printHeightCm: 9.5,
    printAspect: 21.0 / 9.5,
    printCanvasWidth: 2520, // 120 px/cm
    printCanvasHeight: 1140, // 9.5 * 120 = 1140 px exactos
    guideDpiWidth: 2480, // 21 cm @ 300 DPI
    guideDpiHeight: 1122, // 9.5 cm @ 300 DPI
    defaultColorId: 'black',
    defaultColorMode: 'lid',
    colorModes: [],
    colorNote: 'El jarro térmico viene únicamente con tapa negra y cuerpo/asa blancos.',
    cameraPresets: [
      {
        id: 'classic',
        label: 'Vista Clásica',
        position: [-14.5, 6.2, 34.5],
        target: [0.6, -0.5, 0],
      },
      {
        id: 'front',
        label: 'Frente Diseño',
        position: [-36.0, 2.5, 0.01],
        target: [0, -0.5, 0],
      },
      {
        id: 'right',
        label: 'Costado Der.',
        position: [-2.0, 3.0, 36.0],
        target: [0.6, -0.5, 0],
      },
      {
        id: 'left',
        label: 'Costado Izq.',
        position: [-2.0, 3.0, -36.0],
        target: [0.6, -0.5, 0],
      },
      {
        id: 'handle',
        label: 'Asa y Margen',
        position: [31.5, 4.5, 16.5],
        target: [0.8, -0.4, 0],
      },
      {
        id: 'top',
        label: 'Tapa Superior',
        position: [-7.5, 29.0, 19.0],
        target: [0, 1.5, 0],
      },
    ],
  },
  [PRODUCT_TYPES.HOPPY]: {
    id: PRODUCT_TYPES.HOPPY,
    name: 'Hoppy Deportivo',
    shortName: 'Hoppy',
    badge: 'Hoppy • 16×8 cm',
    outerRadius: 4.0, // 8.0 cm de diámetro
    totalHeight: 23.0, // 23.0 cm de alto total con tapa y manija
    bodyTopY: 16.6, // Donde comienza el hombro negro de la tapa
    printBottomY: 4.3, // Banda horizontal centrada de 8.0 cm de alto
    printTopY: 12.3,
    printWidthCm: 16.0,
    printHeightCm: 8.0,
    printAspect: 16.0 / 8.0,
    printCanvasWidth: 1920, // 16 * 120 px/cm
    printCanvasHeight: 960, // 8 * 120 px/cm
    guideDpiWidth: 1890, // 16 cm @ 300 DPI
    guideDpiHeight: 945, // 8 cm @ 300 DPI
    defaultColorId: 'black',
    defaultColorMode: 'lid',
    colorModes: [],
    colorNote: 'Botella Hoppy blanca (23 × 8 cm) con tapa deportiva negra y pico rebatible.',
    cameraPresets: [
      {
        id: 'classic',
        label: 'Vista Clásica',
        position: [-36.0, 7.2, 24.5],
        target: [0, -0.3, 0],
      },
      {
        id: 'front',
        label: 'Frente Diseño',
        position: [-45.5, 2.5, 0.01],
        target: [0, -0.3, 0],
      },
      {
        id: 'right',
        label: 'Costado Der.',
        position: [-2.2, 3.2, 45.5],
        target: [0, -0.3, 0],
      },
      {
        id: 'left',
        label: 'Costado Izq.',
        position: [-2.2, 3.2, -45.5],
        target: [0, -0.3, 0],
      },
      {
        id: 'back',
        label: 'Atrás',
        position: [44.0, 4.0, 8.0],
        target: [0, -0.3, 0],
      },
      {
        id: 'top',
        label: 'Tapa y Pico',
        position: [-9.0, 34.0, 22.0],
        target: [0, 2.0, 0],
      },
    ],
  },
  [PRODUCT_TYPES.CANTEEN]: {
    id: PRODUCT_TYPES.CANTEEN,
    name: 'Cantimplora Infantil',
    shortName: 'Cantimplora',
    badge: 'Cantimplora • 21×9,5 cm',
    outerRadius: 4.0, // 8.0 cm de diámetro
    totalHeight: 13.5, // 13.5 cm de alto total con tapa y orejitas
    bodyTopY: 8.45, // Donde comienza el anillo de color
    printBottomY: 0.22,
    printTopY: 8.38,
    printWidthCm: 21.0,
    printHeightCm: 9.5,
    printAspect: 21.0 / 9.5,
    printCanvasWidth: 2520, // 21 * 120 px/cm
    printCanvasHeight: 1140, // 9.5 * 120 px/cm
    guideDpiWidth: 2480, // 21 cm @ 300 DPI
    guideDpiHeight: 1122, // 9.5 cm @ 300 DPI
    defaultColorId: 'celeste',
    defaultColorMode: 'lid',
    colorModes: [],
    colorNote: 'Cantimplora infantil blanca (13,5 × 8 cm) con tapa y asas en celeste o rosa.',
    cameraPresets: [
      {
        id: 'classic',
        label: 'Vista Clásica',
        position: [-27.5, 5.2, 16.5],
        target: [0, -0.2, 0],
      },
      {
        id: 'front',
        label: 'Frente Diseño',
        position: [-33.5, 2.2, 0.01],
        target: [0, -0.2, 0],
      },
      {
        id: 'right',
        label: 'Costado Der.',
        position: [-1.6, 2.6, 33.5],
        target: [0, -0.2, 0],
      },
      {
        id: 'left',
        label: 'Costado Izq.',
        position: [-1.6, 2.6, -33.5],
        target: [0, -0.2, 0],
      },
      {
        id: 'back',
        label: 'Atrás',
        position: [32.5, 3.5, 6.0],
        target: [0, -0.2, 0],
      },
      {
        id: 'top',
        label: 'Tapa Superior',
        position: [-6.5, 25.5, 17.5],
        target: [0, 1.0, 0],
      },
    ],
  },
};

export function getPrintCoverageRatio(outerRadius, printWidthCm) {
  const circumference = 2 * Math.PI * outerRadius;
  return printWidthCm / circumference;
}

export const CERAMIC_COLORS = [
  { id: 'white', name: 'Blanco (clásico)', hex: '#FFFFFF', isLight: true },
  { id: 'black', name: 'Negro', hex: '#18181A', isLight: false },
  { id: 'red', name: 'Rojo', hex: '#D62229', isLight: false },
  { id: 'blue', name: 'Azul', hex: '#1954B8', isLight: false },
  { id: 'yellow', name: 'Amarillo', hex: '#F7D117', isLight: true },
  { id: 'pastel-pink', name: 'Rosa Pastel', hex: '#F7B7C8', isLight: true },
  { id: 'sky-blue', name: 'Celeste', hex: '#5BC2E7', isLight: true },
  { id: 'apple-green', name: 'Verde Manzana', hex: '#6CC24A', isLight: true },
  { id: 'orange', name: 'Naranja', hex: '#F37021', isLight: false },
];

export const CANTEEN_LID_COLORS = [
  { id: 'celeste', name: 'Celeste', hex: '#38A8E8' },
  { id: 'rosa', name: 'Rosa', hex: '#EE8FC8' },
];

export const BG_PRESETS = [
  { id: 'muggy', name: 'Muggy Oficial', hex: '#F9DABC' },
  { id: 'crema', name: 'Crema Cálido', hex: '#F5DFC8' },
  { id: 'durazno', name: 'Durazno Suave', hex: '#F3D8BE' },
  { id: 'marfil', name: 'Marfil Estudio', hex: '#FFF6EC' },
];

export const BRAND_COLORS = {
  bg: '#F9DABC',
  wave: '#F3D4B5',
  magenta: '#FF008E',
  cyan: '#17C8FE',
  yellow: '#FEFD22',
  coffee: '#723604',
  ink: '#000000',
};

export const DEFAULT_TRANSFORM = {
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  fitMode: 'cover',
};
