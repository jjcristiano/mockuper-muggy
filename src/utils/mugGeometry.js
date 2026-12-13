import * as THREE from 'three';

/**
 * Construye una geometría Lathe limpia centrada en el eje Y con phiStart = PI/2 (+X).
 */
export function buildLathePart(points, radialSegments = 128, phiStart = Math.PI / 2) {
  const geom = new THREE.LatheGeometry(points, radialSegments, phiStart, Math.PI * 2);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Construye la manga cilíndrica exterior sublimable con UVs exactas:
 * u=0 y u=1 coinciden en el centro del asa (+X), u=0.5 está opuesto al asa (-X).
 */
export function buildPrintableSleeveGeometry({
  outerRadius,
  printBottomY,
  printTopY,
  radialSegments = 128,
}) {
  const pts = [];
  const vSteps = 12;
  for (let i = 0; i <= vSteps; i++) {
    const t = i / vSteps;
    pts.push(new THREE.Vector2(outerRadius, printBottomY + t * (printTopY - printBottomY)));
  }

  const geom = new THREE.LatheGeometry(pts, radialSegments, Math.PI / 2, Math.PI * 2);
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  const cols = radialSegments + 1;
  const rows = vSteps + 1;

  for (let col = 0; col < cols; col++) {
    const u = col / radialSegments;
    for (let row = 0; row < rows; row++) {
      const idx = col * rows + row;
      if (idx < pos.count) {
        const y = pos.getY(idx);
        const v = (y - printBottomY) / (printTopY - printBottomY);
        uv.setXY(idx, u, v);
      }
    }
  }
  uv.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Barre una sección transversal superelíptica/elíptica a lo largo de una curva en el plano XY.
 * Calcula normales analíticas continuas para evitar costuras en los reflejos especulares.
 */
export function buildSweptHandleGeometry({
  controlPoints,
  halfThick = 0.44,
  halfWidth = 0.62,
  superellipseExp = 1.0,
  flareAmount = 0.14,
  tubularSegments = 128,
  radialSegments = 48,
}) {
  const curve = new THREE.CatmullRomCurve3(controlPoints, false, 'catmullrom', 0.5);
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const binormal = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const normal = new THREE.Vector3().crossVectors(binormal, tangent).normalize();

    const endDist = Math.min(t, 1 - t);
    const flare = 1 + flareAmount * Math.pow(Math.max(0, 1 - endDist * 9), 2);
    const a = halfThick * flare;
    const b = halfWidth * flare;

    for (let j = 0; j <= radialSegments; j++) {
      const theta = (j / radialSegments) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const rx = Math.sign(cosT) * Math.pow(Math.abs(cosT), superellipseExp) * a;
      const rz = Math.sign(sinT) * Math.pow(Math.abs(sinT), superellipseExp) * b;

      positions.push(p.x + normal.x * rx, p.y + normal.y * rx, p.z + rz);

      // Normal analítica suave en sección elíptica/superelíptica
      const nxLocal =
        Math.sign(cosT) * Math.pow(Math.max(Math.abs(cosT), 1e-4), 2 - superellipseExp) / a;
      const nzLocal =
        Math.sign(sinT) * Math.pow(Math.max(Math.abs(sinT), 1e-4), 2 - superellipseExp) / b;

      const nVec = new THREE.Vector3(
        normal.x * nxLocal,
        normal.y * nxLocal,
        nzLocal
      ).normalize();
      normals.push(nVec.x, nVec.y, nVec.z);
      uvs.push(t, j / radialSegments);
    }
  }

  const ringStride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      // Orientación CCW hacia afuera (coincidente con las normales analíticas)
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  return geom;
}
