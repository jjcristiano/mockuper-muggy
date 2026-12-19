import { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { PRODUCTS, PRODUCT_TYPES } from '../constants/mugConfig';
import {
  buildLathePart,
  buildPrintableSleeveGeometry,
  buildSweptHandleGeometry,
} from '../utils/mugGeometry';

const CAP_RIB_ANGLES = Array.from({ length: 18 }, (_, i) => (i / 18) * Math.PI * 2);

export default function HoppyModel({ wrapCanvas, textureVersion }) {
  const dims = PRODUCTS[PRODUCT_TYPES.HOPPY];
  const {
    outerRadius,
    totalHeight,
    bodyTopY,
    printBottomY,
    printTopY,
  } = dims;

  const geometries = useMemo(() => {
    const r = outerRadius;

    // 1. Base y cuerpo inferior blanco (0 a printBottomY)
    const lowerPts = [
      new THREE.Vector2(0.0, 0.08),
      new THREE.Vector2(r - 0.55, 0.08),
      new THREE.Vector2(r - 0.35, 0.0),
      new THREE.Vector2(r - 0.14, 0.04),
      new THREE.Vector2(r - 0.03, 0.16),
      new THREE.Vector2(r, 0.38),
      new THREE.Vector2(r, printBottomY),
    ];
    const lowerBodyGeom = buildLathePart(lowerPts, 128);

    // 2. Banda cilíndrica sublimable (16 x 8 cm)
    const sleeveGeom = buildPrintableSleeveGeometry({
      outerRadius: r,
      printBottomY,
      printTopY,
      radialSegments: 128,
    });

    // 3. Cuerpo superior blanco (printTopY hasta el hombro negro)
    const upperBodyPts = [
      new THREE.Vector2(r, printTopY),
      new THREE.Vector2(r, bodyTopY - 0.25),
      new THREE.Vector2(r - 0.1, bodyTopY),
      new THREE.Vector2(r - 0.32, bodyTopY + 0.1),
    ];
    const upperBodyGeom = buildLathePart(upperBodyPts, 128);

    // 4. Hombro y cuello negro de la tapa deportiva
    const shoulderPts = [
      new THREE.Vector2(r - 0.12, bodyTopY - 0.08),
      new THREE.Vector2(r + 0.02, bodyTopY + 0.04),
      new THREE.Vector2(r + 0.04, bodyTopY + 0.28),
      new THREE.Vector2(r - 0.16, bodyTopY + 0.72),
      new THREE.Vector2(r - 0.55, bodyTopY + 1.22),
      new THREE.Vector2(2.96, bodyTopY + 1.62),
      new THREE.Vector2(2.96, bodyTopY + 1.82),
    ];
    const shoulderGeom = buildLathePart(shoulderPts, 128);

    // 5. Tapa roscada negra (base de rosca + cubierta superior)
    const capBottomY = bodyTopY + 1.75; // 18.35
    const capTopY = 20.02;
    const capPts = [
      new THREE.Vector2(2.94, capBottomY - 0.04),
      new THREE.Vector2(3.08, capBottomY + 0.04),
      new THREE.Vector2(3.08, capTopY - 0.28),
      new THREE.Vector2(2.9, capTopY - 0.06),
      new THREE.Vector2(2.52, capTopY),
      new THREE.Vector2(2.25, capTopY - 0.14),
      new THREE.Vector2(0.0, capTopY - 0.16),
    ];
    const capGeom = buildLathePart(capPts, 128);

    // 6. Asa/manija superior curva de transporte (alcanza ~23.0 cm de alto)
    const loopGeom = buildSweptHandleGeometry({
      controlPoints: [
        new THREE.Vector3(-2.35, 19.65, 0),
        new THREE.Vector3(-2.22, 20.78, 0),
        new THREE.Vector3(-1.05, 22.35, 0),
        new THREE.Vector3(0.45, 22.84, 0),
        new THREE.Vector3(1.85, 22.25, 0),
        new THREE.Vector3(2.45, 21.05, 0),
        new THREE.Vector3(2.38, 19.68, 0),
      ],
      halfThick: 0.22,
      halfWidth: 0.5,
      superellipseExp: 0.68,
      flareAmount: 0.08,
      tubularSegments: 100,
      radialSegments: 36,
    });

    return {
      lowerBodyGeom,
      sleeveGeom,
      upperBodyGeom,
      shoulderGeom,
      capGeom,
      loopGeom,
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

  const bodyMatProps = {
    roughness: 0.25,
    metalness: 0.05,
    clearcoat: 0.5,
    clearcoatRoughness: 0.16,
    reflectivity: 0.5,
    envMapIntensity: 0.52,
  };

  const sleeveProps = {
    roughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.24,
    clearcoatRoughness: 0.28,
    reflectivity: 0.32,
    envMapIntensity: 0.35,
  };

  const blackCapProps = {
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.22,
    clearcoatRoughness: 0.32,
    envMapIntensity: 0.48,
  };

  const whiteSpoutProps = {
    roughness: 0.3,
    metalness: 0.0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.48,
  };

  return (
    <group position={[0, -totalHeight / 2, 0]}>
      {/* Cuerpo inferior blanco */}
      <mesh geometry={geometries.lowerBodyGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color="#FFFFFF" {...bodyMatProps} />
      </mesh>

      {/* Banda horizontal sublimable 16 x 8 cm */}
      <mesh geometry={geometries.sleeveGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color="#FFFFFF" map={wrapTexture} {...sleeveProps} />
      </mesh>

      {/* Cuerpo superior blanco */}
      <mesh geometry={geometries.upperBodyGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color="#FFFFFF" {...bodyMatProps} />
      </mesh>

      {/* Hombro y tapa roscada negra */}
      <mesh geometry={geometries.shoulderGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color="#18181A" {...blackCapProps} />
      </mesh>
      <mesh geometry={geometries.capGeom} castShadow receiveShadow>
        <meshPhysicalMaterial color="#18181A" {...blackCapProps} />
      </mesh>

      {/* Estrías verticales de agarre en la tapa negra */}
      {CAP_RIB_ANGLES.map((angle, idx) => (
        <mesh
          key={idx}
          position={[Math.cos(angle) * 3.06, 19.04, Math.sin(angle) * 3.06]}
          rotation={[0, -angle, 0]}
          castShadow
        >
          <boxGeometry args={[0.16, 1.18, 0.22]} />
          <meshPhysicalMaterial color="#18181A" {...blackCapProps} />
        </mesh>
      ))}

      {/* Manija curva superior (orientada en YZ para el perfil clásico deportivo) */}
      <group rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={geometries.loopGeom} castShadow receiveShadow>
          <meshPhysicalMaterial color="#18181A" {...blackCapProps} />
        </mesh>
      </group>

      {/* Soporte central negro del pico */}
      <mesh position={[0.12, 20.18, 0.08]} rotation={[0, 0, -0.14]} castShadow>
        <boxGeometry args={[1.05, 0.72, 1.2]} />
        <meshPhysicalMaterial color="#18181A" {...blackCapProps} />
      </mesh>

      {/* Pico rebatible blanco */}
      <group position={[-0.18, 21.18, 1.12]} rotation={[0.42, 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.56, 2.05, 0.74]} />
          <meshPhysicalMaterial color="#FFFFFF" {...whiteSpoutProps} />
        </mesh>
        {/* Pestaña lateral del pico */}
        <mesh position={[0, -0.15, 0.44]} castShadow>
          <boxGeometry args={[0.42, 0.18, 0.34]} />
          <meshPhysicalMaterial color="#FFFFFF" {...whiteSpoutProps} />
        </mesh>
      </group>
    </group>
  );
}
