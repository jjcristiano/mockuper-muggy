import { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { PRODUCTS, PRODUCT_TYPES } from '../constants/mugConfig';
import {
  buildLathePart,
  buildPrintableSleeveGeometry,
  buildSweptHandleGeometry,
} from '../utils/mugGeometry';

function darkenHex(hex, factor = 0.78) {
  const clean = (hex || '#38A8E8').replace('#', '');
  const r = Math.round(parseInt(clean.slice(0, 2), 16) * factor);
  const g = Math.round(parseInt(clean.slice(2, 4), 16) * factor);
  const b = Math.round(parseInt(clean.slice(4, 6), 16) * factor);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b
    .toString(16)
    .padStart(2, '0')}`;
}

export default function CantimploraModel({
  wrapCanvas,
  textureVersion,
  lidColorHex = '#38A8E8',
}) {
  const dims = PRODUCTS[PRODUCT_TYPES.CANTEEN];
  const {
    outerRadius,
    totalHeight,
    bodyTopY,
    printBottomY,
    printTopY,
  } = dims;

  const geometries = useMemo(() => {
    const r = outerRadius;

    // 1. Base inferior blanca redondeada (0 a printBottomY)
    const lowerPts = [
      new THREE.Vector2(0.0, 0.08),
      new THREE.Vector2(r - 0.55, 0.08),
      new THREE.Vector2(r - 0.34, 0.0),
      new THREE.Vector2(r - 0.14, 0.04),
      new THREE.Vector2(r - 0.03, 0.12),
      new THREE.Vector2(r, printBottomY),
    ];
    const lowerBodyGeom = buildLathePart(lowerPts, 128);

    // 2. Manga cilíndrica sublimable (21 x 9,5 cm)
    const sleeveGeom = buildPrintableSleeveGeometry({
      outerRadius: r,
      printBottomY,
      printTopY,
      radialSegments: 128,
    });

    // 3. Pequeño borde superior blanco bajo el collar de la tapa
    const neckPts = [
      new THREE.Vector2(r, printTopY),
      new THREE.Vector2(r, bodyTopY + 0.08),
      new THREE.Vector2(r - 0.18, bodyTopY + 0.16),
    ];
    const upperNeckGeom = buildLathePart(neckPts, 128);

    // 4. Anillo/collar de color (del que nacen las dos asas laterales)
    const collarBottomY = bodyTopY; // 8.45
    const collarTopY = 9.72;
    const collarPts = [
      new THREE.Vector2(r - 0.16, collarBottomY),
      new THREE.Vector2(r + 0.1, collarBottomY),
      new THREE.Vector2(r + 0.24, collarBottomY + 0.16),
      new THREE.Vector2(r + 0.26, collarTopY - 0.22),
      new THREE.Vector2(r + 0.14, collarTopY),
      new THREE.Vector2(r - 0.14, collarTopY + 0.04),
      new THREE.Vector2(r - 0.2, collarTopY - 0.04),
    ];
    const collarGeom = buildLathePart(collarPts, 128);

    // 5. Cúpula redondeada de la tapa (9.68 a 13.02 cm)
    const domeBaseY = 9.68;
    const domeHeight = 3.34; // Llega a 13.02; las orejitas llegan a 13.50
    const domeRadius = r - 0.12;
    const domePts = [];
    const domeSteps = 22;
    for (let i = 0; i <= domeSteps; i++) {
      const a = (i / domeSteps) * (Math.PI / 2);
      const rx = Math.cos(a) * domeRadius;
      const ry = domeBaseY + Math.sin(a) * domeHeight;
      domePts.push(new THREE.Vector2(rx, ry));
    }
    const domeGeom = buildLathePart(domePts, 128);

    // 6. Asa lateral ergonómica abierta para niños (se instancia a izq. y der.)
    const sideHandleGeom = buildSweptHandleGeometry({
      controlPoints: [
        new THREE.Vector3(r + 0.08, 9.12, 0),
        new THREE.Vector3(r + 0.95, 9.16, 0),
        new THREE.Vector3(r + 1.92, 8.5, 0),
        new THREE.Vector3(r + 2.26, 6.95, 0),
        new THREE.Vector3(r + 1.95, 5.38, 0),
        new THREE.Vector3(r + 1.25, 4.48, 0),
        new THREE.Vector3(r + 0.88, 4.28, 0),
      ],
      halfThick: 0.26,
      halfWidth: 0.42,
      superellipseExp: 0.82,
      flareAmount: 0.12,
      tubularSegments: 96,
      radialSegments: 36,
    });

    return {
      lowerBodyGeom,
      sleeveGeom,
      upperNeckGeom,
      collarGeom,
      domeGeom,
      sideHandleGeom,
    };
  }, [outerRadius, bodyTopY, printBottomY, printTopY]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  const wrapTexture = useMemo(() => {
    if (!wrapCanvas) return null;
    const tex = new THREE.CanvasTexture(wrapCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 16;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }, [wrapCanvas]);

  useEffect(() => {
    if (wrapTexture) {
      wrapTexture.needsUpdate = true;
    }
  }, [wrapTexture, textureVersion]);

  useEffect(() => {
    return () => {
      if (wrapTexture) wrapTexture.dispose();
    };
  }, [wrapTexture]);

  const detailColorHex = useMemo(() => darkenHex(lidColorHex, 0.82), [lidColorHex]);

  const whiteBodyProps = {
    roughness: 0.24,
    metalness: 0.0,
    clearcoat: 0.48,
    clearcoatRoughness: 0.18,
    reflectivity: 0.5,
    envMapIntensity: 0.5,
  };

  const sleeveProps = {
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.24,
    clearcoatRoughness: 0.28,
    reflectivity: 0.32,
    envMapIntensity: 0.35,
  };

  const lidPolymerProps = {
    roughness: 0.26,
    metalness: 0.0,
    clearcoat: 0.52,
    clearcoatRoughness: 0.16,
    reflectivity: 0.52,
    envMapIntensity: 0.55,
  };

  return (
    <group position={[0, -totalHeight / 2, 0]}>
      {/* Base blanca */}
      <mesh geometry={geometries.lowerBodyGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color="#FFFFFF" {...whiteBodyProps} />
      </mesh>

      {/* Área cilíndrica sublimable 21 x 9,5 cm */}
      <mesh geometry={geometries.sleeveGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color="#FFFFFF" map={wrapTexture} {...sleeveProps} />
      </mesh>

      {/* Cuello superior blanco */}
      <mesh geometry={geometries.upperNeckGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color="#FFFFFF" {...whiteBodyProps} />
      </mesh>

      {/* Anillo y cúpula de color (celeste o rosa) */}
      <mesh geometry={geometries.collarGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color={lidColorHex} {...lidPolymerProps} />
      </mesh>
      <mesh geometry={geometries.domeGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color={lidColorHex} {...lidPolymerProps} />
      </mesh>

      {/* Orejitas redondeadas (alcanzan 13.5 cm totales) */}
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[-0.18, 12.52, side * 2.5]}
          rotation={[side * 0.5, 0.1 * side, 0]}
        >
          <mesh scale={[0.42, 0.94, 0.94]} castShadow receiveShadow>
            <sphereGeometry args={[0.92, 32, 24]} />
            <meshPhysicalMaterial color={lidColorHex} {...lidPolymerProps} />
          </mesh>
          <mesh position={[-0.24, -0.04, 0]} scale={[0.24, 0.56, 0.56]}>
            <sphereGeometry args={[0.88, 24, 18]} />
            <meshPhysicalMaterial color={detailColorHex} {...lidPolymerProps} />
          </mesh>
        </group>
      ))}

      {/* Trompita frontal (hacia -X, alineada con el Frente Diseño) */}
      <group position={[-3.48, 11.02, 0]} rotation={[0, 0, -0.22]}>
        <mesh scale={[0.68, 0.88, 1.38]} castShadow receiveShadow>
          <sphereGeometry args={[1.0, 36, 28]} />
          <meshPhysicalMaterial color={lidColorHex} {...lidPolymerProps} />
        </mesh>
        {/* Orificios nasales */}
        {[-0.42, 0.42].map((zOff, i) => (
          <mesh key={i} position={[-0.6, 0.06, zOff]} scale={[0.16, 0.24, 0.16]}>
            <sphereGeometry args={[0.95, 20, 16]} />
            <meshPhysicalMaterial color={detailColorHex} {...lidPolymerProps} />
          </mesh>
        ))}
      </group>

      {/* Ojitos sutiles al ras de la cúpula */}
      {[-1.12, 1.12].map((zOff, i) => (
        <mesh
          key={i}
          position={[-2.42, 12.04, zOff]}
          rotation={[0, (i === 0 ? -1 : 1) * 0.42, -0.58]}
          scale={[0.12, 0.2, 0.18]}
        >
          <sphereGeometry args={[1.0, 20, 16]} />
          <meshPhysicalMaterial color={detailColorHex} {...lidPolymerProps} />
        </mesh>
      ))}

      {/* Dos asas laterales en celeste o rosa (+Z y -Z) */}
      <group rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={geometries.sideHandleGeom} castShadow receiveShadow>
          <meshPhysicalMaterial color={lidColorHex} {...lidPolymerProps} />
        </mesh>
      </group>
      <group rotation={[0, -Math.PI / 2, 0]}>
        <mesh geometry={geometries.sideHandleGeom} castShadow receiveShadow>
          <meshPhysicalMaterial color={lidColorHex} {...lidPolymerProps} />
        </mesh>
      </group>
    </group>
  );
}
