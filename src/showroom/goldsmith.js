import * as THREE from 'three';

export const turn = Math.PI * 2;

export function outline(angle, pear) {
  const y = Math.sin(angle);
  const x = Math.cos(angle) * (pear ? 0.92 * Math.sqrt(1 - 0.94 * y) : 1);
  return new THREE.Vector2(x, y);
}

// Closed, staggered tiers of triangular facets around a shallow table.
function stoneGeometry(pear) {
  const vertices = [];
  const count = 16;
  let last;
  for (const [radius, height, phase] of [
    [0, -0.68, 0],
    [1, -0.05, 0],
    [1, 0, 0],
    [0.79, 0.19, 0.5],
    [0.56, 0.31, 0],
    [0, 0.31, 0],
  ]) {
    const row = Array.from({ length: count }, (_, i) => {
      const point = outline((turn * (i + phase)) / count, pear);
      return [radius * point.x, radius * point.y, height];
    });
    if (last)
      for (let i = 0; i < count; i++) {
        const next = (i + 1) % count;
        if (last[i][2] !== -0.68) vertices.push(...last[i], ...last[next], ...row[i]);
        if (radius > 0) vertices.push(...row[i], ...last[next], ...row[next]);
      }
    last = row;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function setting(pear) {
  const path = new THREE.Shape(
    Array.from({ length: 48 }, (_, i) => outline((turn * i) / 48, pear)),
  );
  const rim = new THREE.ExtrudeGeometry(path, {
    depth: 0.22,
    bevelSegments: 4,
    bevelSize: 0.087,
    bevelThickness: 0.095,
  });
  rim.translate(0, 0, -0.36);
  return rim;
}

// Parts on the same die with the same finish share one instanced draw call.
export function workbench(materials) {
  const batches = new Map();
  const tools = new Map();
  const frame = new THREE.Matrix4();
  const part = new THREE.Object3D();
  function tool(name, make) {
    if (!tools.has(name)) tools.set(name, make());
    return tools.get(name);
  }
  function place(x, y, z, rx, ry, rz, build) {
    const previous = frame.clone();
    const rotation = new THREE.Euler(rx, ry, rz, 'YXZ');
    frame.multiply(new THREE.Matrix4().makeRotationFromEuler(rotation).setPosition(x, y, z));
    build();
    frame.copy(previous);
  }
  function add(geo, material, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    const key = geo.id + material;
    if (!batches.has(key)) batches.set(key, { geo, material, matrices: [] });
    part.position.set(x, y, z);
    part.rotation.set(rx, ry, rz, 'YXZ');
    part.scale.set(sx, sy, sz);
    part.updateMatrix();
    batches.get(key).matrices.push(frame.clone().multiply(part.matrix));
  }
  function bead(x, y, z, r, metal = 'gold', sy = r, sz = r, rz = 0) {
    const large = r > 0.039;
    const sphere = tool(
      large ? 'orb' : 'grain',
      () => new THREE.SphereGeometry(1, large ? 20 : 10, large ? 14 : 7),
    );
    add(sphere, metal, x, y, z, r, sy, sz, 0, 0, rz);
  }
  function hoop(x, y, z, r, wire, rx = 0, ry = 0, metal = 'gold') {
    const segments = r > 0.3 ? 100 : 24;
    const die = tool('loop' + r + ':' + wire, () => new THREE.TorusGeometry(r, wire, 9, segments));
    add(die, metal, x, y, z, 1, 1, 1, rx, ry);
  }
  function gem(x, y, z, w, h, angle = 0, color = 'polki', pear = false) {
    const depth = Math.min(w, h);
    add(
      tool('cup' + pear, () => setting(pear)),
      'recess',
      x,
      y,
      z,
      w * 1.1,
      h * 1.1,
      depth * 1.44,
      0,
      0,
      angle,
    );
    add(
      tool('edge' + pear, () => setting(pear)),
      'gold',
      x,
      y,
      z + depth * 0.104,
      w * 1.055,
      h * 1.055,
      depth,
      0,
      0,
      angle,
    );
    add(
      tool('cut' + pear, () => stoneGeometry(pear)),
      color,
      x,
      y,
      z,
      w,
      h,
      depth,
      0,
      0,
      angle,
    );
  }
  function wire(points, radius, closed = false, material = 'gold') {
    const curve = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
      closed,
    );
    const path = new THREE.TubeGeometry(curve, Math.max(24, points.length * 3), radius, 8, closed);
    add(path, material, 0, 0, 0, 1, 1, 1);
  }
  function build() {
    const group = new THREE.Group();
    for (const { geo, material, matrices } of batches.values()) {
      const mesh = new THREE.InstancedMesh(geo, materials[material], matrices.length);
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      group.add(mesh);
    }
    return group;
  }
  return { place, add, bead, hoop, gem, wire, build };
}
