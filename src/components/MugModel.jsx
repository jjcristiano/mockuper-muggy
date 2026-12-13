import { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { PRODUCTS, PRODUCT_TYPES } from '../constants/mugConfig';
import {
  buildLathePart,
  buildPrintableSleeveGeometry,
  buildSweptHandleGeometry,
} from '../utils/mugGeometry';

export default function MugModel({
  wrapCanvas,
  textureVersion,
  ceramicColorHex,
  colorMode,
}) {
  const dims = PRODUCTS[PRODUCT_TYPES.MUG];
  const { outerRadius, wallThickness, totalHeight, printBottomY, printTopY } = dims;

  const geometries = useMemo(() => {
    const rOut = outerRadius;
    const rIn = outerRadius - wallThickness;
    const rRimMid = (rOut + rIn) / 2;
    const rimRadius = wallThickness / 2;

    // 1. Base inferior + bisel inferior (siempre blanco cerámico)
    const bottomPts = [
      new THREE.Vector2(0.0, 0.14),
      new THREE.Vector2(rOut - 0.85, 0.14),
      new THREE.Vector2(rOut - 0.65, 0.02),
      new THREE.Vector2(rOut - 0.52, 0.0),
      new THREE.Vector2(rOut - 0.25, 0.0),
      new THREE.Vector2(rOut - 0.08, 0.04),
      new THREE.Vector2(rOut - 0.015, 0.09),
      new THREE.Vector2(rOut, printBottomY),
    ];
    const bottomGeom = buildLathePart(bottomPts, 128);

    // 2. Borde superior exterior blanco
    const rimSteps = 10;
    const outerRimPts = [];
    for (let i = 0; i <= rimSteps; i++) {
      const angle = (i / rimSteps) * (Math.PI / 2);
      const rx = rRimMid + Math.cos(angle) * rimRadius;
      const ry = printTopY + Math.sin(angle) * (totalHeight - printTopY);
      outerRimPts.push(new THREE.Vector2(rx, ry));
    }
    const outerRimGeom = buildLathePart(outerRimPts, 128);

    // 3. Manga sublimable 21 x 10 cm
    const sleeveGeom = buildPrintableSleeveGeometry({
      outerRadius: rOut,
      printBottomY,
      printTopY,
      radialSegments: 128,
    });

    // 4. Interior + mitad interna del labio
    const interiorPts = [];
    for (let i = 0; i <= rimSteps; i++) {
      const angle = Math.PI / 2 + (i / rimSteps) * (Math.PI / 2);
      const rx = rRimMid + Math.cos(angle) * rimRadius;
      const ry = printTopY + Math.sin(angle) * (totalHeight - printTopY);
      interiorPts.push(new THREE.Vector2(rx, ry));
    }
    interiorPts.push(new THREE.Vector2(rIn, 1.35));
    interiorPts.push(new THREE.Vector2(rIn - 0.06, 1.0));
    interiorPts.push(new THREE.Vector2(rIn - 0.22, 0.76));
    interiorPts.push(new THREE.Vector2(rIn - 0.5, 0.63));
    interiorPts.push(new THREE.Vector2(0.0, 0.6));
    const interiorGeom = buildLathePart(interiorPts, 128);

    // 5. Asa clásica C-arc ovalada de taza real 11 oz (según TAZA.png)
    // El arranque queda en rOut - 0.22 (dentro del espesor de pared 0.36, sin atravesar el interior)
    const handleGeom = buildSweptHandleGeometry({
      controlPoints: [
        new THREE.Vector3(rOut - 0.22, 8.62, 0),
        new THREE.Vector3(rOut + 0.35, 8.62, 0),
        new THREE.Vector3(rOut + 1.85, 8.46, 0),
        new THREE.Vector3(rOut + 3.08, 7.12, 0),
        new THREE.Vector3(rOut + 3.46, 5.15, 0),
        new THREE.Vector3(rOut + 3.08, 3.18, 0),
        new THREE.Vector3(rOut + 1.85, 1.84, 0),
        new THREE.Vector3(rOut + 0.35, 1.68, 0),
        new THREE.Vector3(rOut - 0.22, 1.68, 0),
      ],
      halfThick: 0.45,
      halfWidth: 0.62,
      superellipseExp: 1.0, // Sección elíptica suave clásica
      flareAmount: 0.06,
      tubularSegments: 128,
      radialSegments: 48,
    });

    return { bottomGeom, outerRimGeom, sleeveGeom, interiorGeom, handleGeom };
  }, [outerRadius, wallThickness, totalHeight, printBottomY, printTopY]);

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

  const handleColor =
    colorMode === 'handle' || colorMode === 'both' ? ceramicColorHex : '#FFFFFF';
  const interiorColor =
    colorMode === 'interior' || colorMode === 'both' ? ceramicColorHex : '#FFFFFF';

  const ceramicProps = {
    roughness: 0.2,
    metalness: 0.0,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
    reflectivity: 0.55,
    envMapIntensity: 0.55,
  };

  // Brillo especular reducido sobre el área sublimada para que nunca tape el diseño
  const sleeveProps = {
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.26,
    clearcoatRoughness: 0.28,
    reflectivity: 0.32,
    envMapIntensity: 0.35,
  };

  return (
    <group position={[0, -totalHeight / 2, 0]}>
      <mesh geometry={geometries.bottomGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color="#FFFFFF" {...ceramicProps} />
      </mesh>

      <mesh geometry={geometries.outerRimGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color="#FFFFFF" {...ceramicProps} />
      </mesh>

      <mesh geometry={geometries.sleeveGeom} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#FFFFFF"
          map={wrapTexture}
          {...sleeveProps}
        />
      </mesh>

      <mesh geometry={geometries.interiorGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color={interiorColor} {...ceramicProps} />
      </mesh>

      <mesh geometry={geometries.handleGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color={handleColor} {...ceramicProps} />
      </mesh>
    </group>
  );
}
