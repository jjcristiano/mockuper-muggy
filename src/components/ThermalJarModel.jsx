import { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { PRODUCTS, PRODUCT_TYPES } from '../constants/mugConfig';
import {
  buildLathePart,
  buildPrintableSleeveGeometry,
  buildSweptHandleGeometry,
} from '../utils/mugGeometry';

export default function ThermalJarModel({
  wrapCanvas,
  textureVersion,
}) {
  const dims = PRODUCTS[PRODUCT_TYPES.THERMAL];
  const {
    outerRadius,
    lowerRadius,
    totalHeight,
    bodyTopY,
    shoulderBottomY,
    shoulderTopY,
    printBottomY,
    printTopY,
  } = dims;

  const geometries = useMemo(() => {
    const rUp = outerRadius;
    const rLow = lowerRadius;

    // 1. Base inferior angosta + hombro inclinado de transición (no sublimable, siempre blanco)
    const lowerPts = [
      new THREE.Vector2(0.0, 0.12),
      new THREE.Vector2(rLow - 0.35, 0.12),
      new THREE.Vector2(rLow - 0.18, 0.0),
      new THREE.Vector2(rLow - 0.06, 0.04),
      new THREE.Vector2(rLow, 0.25),
      new THREE.Vector2(rLow + 0.08, shoulderBottomY),
      // Curva S suave en el hombro desde la base angosta hasta el cilindro superior
      new THREE.Vector2(rLow + (rUp - rLow) * 0.22, shoulderBottomY + 0.25),
      new THREE.Vector2(rLow + (rUp - rLow) * 0.72, shoulderTopY - 0.2),
      new THREE.Vector2(rUp, shoulderTopY),
      new THREE.Vector2(rUp, printBottomY),
    ];
    const lowerBodyGeom = buildLathePart(lowerPts, 128);

    // 2. Manga cilíndrica SUPERIOR sublimable (21 x 9,5 cm)
    const sleeveGeom = buildPrintableSleeveGeometry({
      outerRadius: rUp,
      printBottomY,
      printTopY,
      radialSegments: 128,
    });

    // 3. Pequeño cuello superior blanco bajo la tapa
    const upperNeckPts = [
      new THREE.Vector2(rUp, printTopY),
      new THREE.Vector2(rUp, bodyTopY),
      new THREE.Vector2(rUp - 0.18, bodyTopY + 0.08),
    ];
    const upperNeckGeom = buildLathePart(upperNeckPts, 128);

    // 4. Tapa térmica (negra clásica por defecto en JARRO TERMICO.webp)
    const lidRimOut = rUp + 0.14;
    const lidTopY = totalHeight - 0.22;
    const lidPts = [
      new THREE.Vector2(rUp - 0.16, bodyTopY - 0.06),
      new THREE.Vector2(lidRimOut, bodyTopY - 0.02),
      new THREE.Vector2(lidRimOut + 0.03, bodyTopY + 0.22),
      new THREE.Vector2(rUp + 0.02, lidTopY - 0.18),
      new THREE.Vector2(rUp - 0.15, lidTopY),
      new THREE.Vector2(rUp - 0.45, lidTopY + 0.02),
      new THREE.Vector2(rUp - 0.58, lidTopY - 0.24),
      new THREE.Vector2(0.0, lidTopY - 0.28),
    ];
    const lidGeom = buildLathePart(lidPts, 128);

    // 5. Asa ergonómica tipo D del jarro térmico (unida exclusivamente al cuerpo superior)
    const handleGeom = buildSweptHandleGeometry({
      controlPoints: [
        new THREE.Vector3(rUp - 0.22, 14.08, 0),
        new THREE.Vector3(rUp + 0.55, 14.08, 0),
        new THREE.Vector3(rUp + 2.25, 13.98, 0),
        new THREE.Vector3(rUp + 3.08, 12.85, 0),
        new THREE.Vector3(rUp + 3.22, 10.45, 0),
        new THREE.Vector3(rUp + 3.05, 8.05, 0),
        new THREE.Vector3(rUp + 2.22, 6.85, 0),
        new THREE.Vector3(rUp + 0.55, 6.72, 0),
        new THREE.Vector3(rUp - 0.22, 6.72, 0),
      ],
      halfThick: 0.4,
      halfWidth: 0.64,
      superellipseExp: 0.72,
      flareAmount: 0.04,
      tubularSegments: 120,
      radialSegments: 44,
    });

    return { lowerBodyGeom, sleeveGeom, upperNeckGeom, lidGeom, handleGeom };
  }, [
    outerRadius,
    lowerRadius,
    totalHeight,
    bodyTopY,
    shoulderBottomY,
    shoulderTopY,
    printBottomY,
    printTopY,
  ]);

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

  // El jarro térmico es siempre tapa negra clásica y cuerpo/asa blancos
  const lidColor = '#18181A';
  const handleColor = '#FFFFFF';

  const polymerBodyProps = {
    roughness: 0.26,
    metalness: 0.0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
    reflectivity: 0.5,
    envMapIntensity: 0.5,
  };

  const sleeveProps = {
    roughness: 0.36,
    metalness: 0.0,
    clearcoat: 0.22,
    clearcoatRoughness: 0.32,
    reflectivity: 0.3,
    envMapIntensity: 0.35,
  };

  const lidMatProps = {
    roughness: 0.5,
    metalness: 0.0,
    clearcoat: 0.12,
    clearcoatRoughness: 0.38,
    envMapIntensity: 0.45,
  };

  return (
    <group position={[0, -totalHeight / 2, 0]}>
      {/* Parte inferior angosta + hombro blanco */}
      <mesh geometry={geometries.lowerBodyGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color="#FFFFFF" {...polymerBodyProps} />
      </mesh>

      {/* Área superior sublimable 21 x 9,5 cm */}
      <mesh geometry={geometries.sleeveGeom} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#FFFFFF"
          map={wrapTexture}
          {...sleeveProps}
        />
      </mesh>

      {/* Cuello blanco bajo la tapa */}
      <mesh geometry={geometries.upperNeckGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color="#FFFFFF" {...polymerBodyProps} />
      </mesh>

      {/* Asa D del jarro térmico */}
      <mesh geometry={geometries.handleGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color={handleColor} {...polymerBodyProps} />
      </mesh>

      {/* Tapa térmica + pestaña dosificadora */}
      <mesh geometry={geometries.lidGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color={lidColor} {...lidMatProps} />
      </mesh>
      <mesh
        position={[-outerRadius + 0.55, totalHeight - 0.18, 0]}
        rotation={[0, 0, -0.18]}
        castShadow
      >
        <boxGeometry args={[0.92, 0.26, 1.35]} />
        <meshPhysicalMaterial color={lidColor} {...lidMatProps} />
      </mesh>
    </group>
  );
}
