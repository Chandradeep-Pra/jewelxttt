import * as THREE from 'three';

export function smoothSettingOutline(points) {
  // Start each mirrored loop at its uppermost point so the small rim stones line up too.
  const first = points.reduce((best, point, i) => (point.y > points[best].y ? i : best), 0);
  points = [...points.slice(first), ...points.slice(0, first)];
  const curve = new THREE.CatmullRomCurve3(
    points.map((point) => new THREE.Vector3(point.x, point.y, 0)),
    true,
    'centripetal',
  );
  const size = new THREE.Box2().setFromPoints(points).getSize(new THREE.Vector2()).length();
  return curve.getSpacedPoints(size > 0.65 ? 96 : 64).slice(0, -1);
}

export function offsetSettingOutline(outline, offset, z = 0) {
  return outline.map((point, index) => {
    const previous = outline[(index + outline.length - 1) % outline.length];
    const next = outline[(index + 1) % outline.length];
    const tangent = next.clone().sub(previous).normalize();
    return new THREE.Vector3(point.x + tangent.y * offset, point.y - tangent.x * offset, z);
  });
}

// A closed, rolled cross-section with a rounded crown, solid walls and an inner seat.
// This builds metal volume around the measured stone; photographed shadows never make holes.
export function createGoldSettingGeometry(outline) {
  const profile = new THREE.CatmullRomCurve3(
    [
      [0.002, 0.046],
      [0.006, 0.083],
      [0.02, 0.102],
      [0.039, 0.106],
      [0.057, 0.091],
      [0.067, 0.061],
      [0.064, -0.042],
      [0.049, -0.077],
      [0.016, -0.081],
      [-0.003, -0.054],
    ].map(([offset, z]) => new THREE.Vector3(offset, z, 0)),
    true,
    'centripetal',
  )
    .getSpacedPoints(24)
    .slice(0, -1);
  const vertices = [];
  const indices = [];
  const count = outline.length;
  for (const p of profile) {
    for (const vertex of offsetSettingOutline(outline, p.x, p.y))
      vertices.push(...vertex.toArray());
  }
  for (let ring = 0; ring < profile.length; ring++) {
    for (let i = 0; i < count; i++) {
      const a = ring * count + i;
      const b = ring * count + ((i + 1) % count);
      const c = ((ring + 1) % profile.length) * count + ((i + 1) % count);
      const d = ((ring + 1) % profile.length) * count + i;
      indices.push(a, d, b, b, d, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createGoldSettingBack(outline) {
  const shape = new THREE.Shape(
    offsetSettingOutline(outline, 0.042).map((p) => new THREE.Vector2(p.x, p.y)),
  );
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.009,
    bevelSegments: 3,
    curveSegments: 1,
    steps: 1,
  });
  geometry.translate(0, 0, -0.104);
  return geometry;
}
