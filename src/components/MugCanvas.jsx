import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import MugModel from './MugModel';
import ThermalJarModel from './ThermalJarModel';
import HoppyModel from './HoppyModel';
import CantimploraModel from './CantimploraModel';
import { PRODUCTS, PRODUCT_TYPES } from '../constants/mugConfig';

function CameraRig({ productType, cameraRequest, autoRotate, controlsRef }) {
  const { camera } = useThree();
  const presets = PRODUCTS[productType].cameraPresets;

  const animState = useRef({
    active: false,
    targetPos: new THREE.Vector3(...presets[0].position),
    targetLook: new THREE.Vector3(...presets[0].target),
  });

  useEffect(() => {
    if (!cameraRequest) return;
    const preset = presets.find((p) => p.id === cameraRequest.presetId) || presets[0];
    animState.current.targetPos.set(...preset.position);
    animState.current.targetLook.set(...preset.target);
    animState.current.active = true;
  }, [cameraRequest, presets]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (animState.current.active) {
      const factor = 1 - Math.exp(-8 * delta);
      camera.position.lerp(animState.current.targetPos, factor);
      controls.target.lerp(animState.current.targetLook, factor);
      controls.update();

      if (
        camera.position.distanceTo(animState.current.targetPos) < 0.06 &&
        controls.target.distanceTo(animState.current.targetLook) < 0.06
      ) {
        camera.position.copy(animState.current.targetPos);
        controls.target.copy(animState.current.targetLook);
        controls.update();
        animState.current.active = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.075}
      enablePan
      panSpeed={0.7}
      rotateSpeed={0.85}
      zoomSpeed={0.9}
      minDistance={13}
      maxDistance={75}
      minPolarAngle={0.05}
      maxPolarAngle={Math.PI - 0.05}
      autoRotate={autoRotate}
      autoRotateSpeed={1.6}
      onStart={() => {
        animState.current.active = false;
      }}
    />
  );
}

function CanvasBridge({ onCanvasReady }) {
  const { gl } = useThree();
  useEffect(() => {
    if (gl?.domElement && onCanvasReady) {
      onCanvasReady(gl.domElement);
    }
  }, [gl, onCanvasReady]);
  return null;
}

export default function MugCanvas({
  productType,
  wrapCanvas,
  textureVersion,
  selectedColorHex,
  colorMode,
  canteenLidHex,
  cameraRequest,
  autoRotate,
  onCanvasReady,
}) {
  const controlsRef = useRef(null);
  const product = PRODUCTS[productType] || PRODUCTS[PRODUCT_TYPES.MUG];
  const floorY = -product.totalHeight / 2 - 0.01;

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
      }}
      camera={{
        position: product.cameraPresets[0].position,
        fov: 35,
        near: 0.5,
        far: 150,
      }}
    >
      <CanvasBridge onCanvasReady={onCanvasReady} />

      <ambientLight intensity={0.78} color="#fffaf3" />
      <directionalLight
        position={[-14, 18, 16]}
        intensity={0.85}
        color="#fffdf8"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[16, 10, -10]} intensity={0.45} color="#ffeedd" />
      <directionalLight position={[0, -12, 8]} intensity={0.25} color="#fff4e8" />

      <Environment resolution={256} frames={1}>
        <group rotation={[-Math.PI / 4, 0, 0]}>
          <Lightformer
            form="rect"
            intensity={0.85}
            color="#ffffff"
            scale={[18, 10, 1]}
            position={[0, 12, 4]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.7}
            color="#fffcf7"
            scale={[6, 16, 1]}
            position={[-14, 3, 7]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.6}
            color="#ffe6ce"
            scale={[6, 14, 1]}
            position={[14, 2, 5]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="ring"
            intensity={0.45}
            color="#fff7ee"
            scale={12}
            position={[0, 4, -14]}
            target={[0, 0, 0]}
          />
        </group>
      </Environment>

      {productType === PRODUCT_TYPES.THERMAL ? (
        <ThermalJarModel
          wrapCanvas={wrapCanvas}
          textureVersion={textureVersion}
        />
      ) : productType === PRODUCT_TYPES.HOPPY ? (
        <HoppyModel
          wrapCanvas={wrapCanvas}
          textureVersion={textureVersion}
        />
      ) : productType === PRODUCT_TYPES.CANTEEN ? (
        <CantimploraModel
          wrapCanvas={wrapCanvas}
          textureVersion={textureVersion}
          lidColorHex={canteenLidHex}
        />
      ) : (
        <MugModel
          wrapCanvas={wrapCanvas}
          textureVersion={textureVersion}
          ceramicColorHex={selectedColorHex}
          colorMode={colorMode}
        />
      )}

      <ContactShadows
        position={[0, floorY, 0]}
        opacity={0.38}
        scale={24}
        blur={2.1}
        far={14}
        resolution={512}
        color="#4a260a"
      />

      <CameraRig
        productType={productType}
        cameraRequest={cameraRequest}
        autoRotate={autoRotate}
        controlsRef={controlsRef}
      />
    </Canvas>
  );
}
