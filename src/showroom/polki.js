import gallery from '../data/necklaceGoldSupport.json';
import * as THREE from 'three';
import trace from '../data/necklaceDesign.json';
import {
  createGoldSettingGeometry,
  createGoldSettingBack,
  offsetSettingOutline,
  smoothSettingOutline,
} from '../three/goldSettingGeometry';
import { turn } from './goldsmith';

// Fit a low, irregular rose cut into each of the measured settings.
// The cut is shallow with off-centre tables rather than identical conical stones.
function roseCut(loop, depth, seed) {
  const vertices = [];
  const count = 16;
  const rim = new THREE.CatmullRomCurve3(loop, true).getSpacedPoints(count).slice(0, -1);
  const centre = new THREE.Vector3(0.017 * Math.sin(seed), 0.016 * Math.cos(seed), 0.104 + depth);
  const table = rim.map((p, i) =>
    p
      .clone()
      .lerp(rim[(i + 1) % count], 0.31)
      .multiplyScalar(0.5 + 0.055 * Math.sin(i * 7 + seed))
      .add(centre),
  );
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    const a = rim[i].clone().setZ(0.089),
      b = rim[j].clone().setZ(0.089);
    for (const p of [a, b, table[i], b, table[j], table[i], table[i], table[j], centre])
      vertices.push(...p.toArray());
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function polkiNecklace({ add, bead, wire, hoop, place, gem }) {
  const point = ([u, v]) => [(u - 627) / 100, (627 - v) / 100];
  const height = (x, y) => 0.36 - 0.046 * x * x - 0.088 * y;
  const position = ([x, y]) => [x, y, height(x, y)];
  // Bend the openwork gallery to the same curve as the stone seats.
  for (const region of gallery.regions) {
    const contour = (loop) => loop.map((p) => new THREE.Vector2(...point(p)));
    const path = new THREE.Shape(contour(region.outer));
    for (const hole of region.holes) path.holes.push(new THREE.Path(contour(hole)));
    const sheet = new THREE.ExtrudeGeometry(path, {
      depth: 0.082,
      bevelSize: 0.019,
      bevelThickness: 0.025,
      bevelSegments: 3,
    });
    const nodes = sheet.getAttribute('position');
    for (let k = 0; k < nodes.count; k++) {
      nodes.setZ(k, nodes.getZ(k) + height(nodes.getX(k), nodes.getY(k)) - 0.145);
    }
    sheet.computeVertexNormals();
    add(sheet, 'recess', 0, 0, 0, 1, 1, 1);
    wire(
      region.outer.map((p) => position(point(p))),
      0.023,
      true,
    );
  }
  // Discrete gold boxes, articulated bridges and a second grain-set border on the pendant.
  const seats = trace.stones.map(({ center, bounds, contour }, i) => {
    const [x, y] = point(center);
    const coords = contour.map((p) =>
      new THREE.Vector2(...point(p)).sub(new THREE.Vector2(x, y)).multiplyScalar(1.08),
    );
    if (THREE.ShapeUtils.isClockWise(coords)) coords.reverse();
    const rim = smoothSettingOutline(coords).filter((_, j) => j % 2 === 0);
    const size = Math.max(bounds[2], bounds[3]);
    place(x, y, height(x, y), -0.088, 0.091 * x, 0, () => {
      add(createGoldSettingGeometry(rim), 'gold', 0, 0, 0, 1, 1, 1);
      add(createGoldSettingBack(rim), 'recess', 0, 0, 0, 1, 1, 1);
      add(roseCut(rim, Math.min(0.112, size * 0.0016), i), 'diamond', 0, 0, 0, 1, 1, 1);
      if (size > 39) {
        wire(
          offsetSettingOutline(rim, 0.078, 0.04).map((p) => p.toArray()),
          0.016,
          true,
        );
        if (Math.abs(x) < 0.01 && size > 60) {
          const row = offsetSettingOutline(rim, 0.115, 0.068);
          wire(
            row.map((p) => p.toArray()),
            0.043,
            true,
          );
          row.forEach((p, k) =>
            k % 2 ? bead(p.x, p.y, 0.104, 0.015) : gem(p.x, p.y, 0.115, 0.034, 0.032),
          );
        }
      }
    });
    return { x, y, r: (bounds[2] + bounds[3]) / 400 };
  });
  for (const [i, a] of seats.entries()) {
    for (const b of seats.slice(i + 1)) {
      const gap = Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
      if (gap > 0.39) continue;
      const x = (a.x + b.x) * 0.5,
        y = (a.y + b.y) * 0.5;
      bead(
        x,
        y,
        height(x, y) - 0.058,
        Math.hypot(a.x - b.x, a.y - b.y) * 0.55,
        'recess',
        0.086,
        0.065,
        Math.atan2(b.y - a.y, b.x - a.x),
      );
      if (gap > 0.12) bead(x, y, height(x, y) + 0.025, 0.038);
    }
  }
  // Positions of the main pearl fringe measured independently from the green drops.
  const fringe = [
    [191, 497],
    [186, 548],
    [169, 603],
    [190, 629],
    [184, 672],
    [212, 709],
    [248, 750],
    [269, 784],
    [301, 804],
    [329, 837],
    [364, 869],
    [400, 893],
    [431, 925],
    [475, 938],
    [516, 955],
    [573, 1005],
  ];
  for (const side of [-1, 1]) {
    for (const centre of fringe) {
      const [left, y] = point(centre),
        x = side * Math.abs(left);
      const radius = 0.18 - 0.007 * y;
      const seat = seats.reduce((a, b) =>
        Math.hypot(a.x - x, a.y - y) < Math.hypot(b.x - x, b.y - y) ? a : b,
      );
      const dx = seat.x - x,
        dy = seat.y - y;
      const z = height(x, y);
      bead(x, y, z + 0.06, radius, 'pearl');
      bead(
        x + dx * 0.5,
        y + dy * 0.5,
        z - 0.03,
        Math.hypot(dx, dy) * 0.52,
        'gold',
        0.029,
        0.03,
        Math.atan2(dy, dx),
      );
      hoop(x + dx * 0.44, y + dy * 0.44, z + 0.05, 0.071, 0.022);
      bead(x - dx * 0.32, y - dy * 0.32, z + 0.04, 0.041);
    }
  }
  const profile = [
    [0.002, -1],
    [0.38, -0.92],
    [0.75, -0.72],
    [0.97, -0.39],
    [1, -0.06],
    [0.92, 0.25],
    [0.67, 0.54],
    [0.28, 0.88],
    [0.02, 1],
  ];
  const drop = new THREE.LatheGeometry(
    new THREE.SplineCurve(profile.map((p) => new THREE.Vector2(...p))).getPoints(23),
    32,
  );
  for (const item of trace.drops) {
    const [x, y] = point(item.center);
    const angle = Math.atan2(x, 3.2 - y);
    const length = item.bounds[3] / 211 + 0.042;
    const width = item.bounds[2] / 207;
    place(x, y, height(x, y), 0, 0, angle, () => {
      add(drop, 'drop', 0, 0, 0, width, length, width);
      bead(0, -length, 0, 0.053);
      bead(0, length * 0.87, 0, 0.073, 'gold', 0.035, 0.073);
      hoop(0, length + 0.043, 0, 0.06, 0.019);
      bead(0, length + 0.147, 0, 0.072, 'pearl');
      bead(0, length + 0.22, 0, 0.045);
      bead(0, length + 0.25, -0.052, 0.02, 'gold', 0.204, 0.02);
    });
  }
  // Twisted cable, graduated pearl cuffs and clasp, laid in the same arc as the photograph.
  for (const chain of trace.chains) {
    const path = new THREE.CatmullRomCurve3(
      chain.map((p) => new THREE.Vector3(...position(point(p)))),
    );
    const steps = 120;
    const frames = path.computeFrenetFrames(steps, false);
    for (let j = 0; j < 3; j++) {
      const strand = [];
      for (let i = 0; i <= steps; i++) {
        const a = turn * (i / 6 + j / 3);
        strand.push(
          path
            .getPointAt(i / steps)
            .addScaledVector(frames.normals[i], 0.033 * Math.sin(a))
            .addScaledVector(frames.binormals[i], 0.033 * Math.cos(a))
            .toArray(),
        );
      }
      wire(strand, 0.031);
    }
    for (let i = 18; i < 40; i += 2) {
      const r = 0.169 - (i - 18) * 0.005;
      for (let k = 0; k < 12; k++) {
        const a = (turn * k) / 12;
        const p = path
          .getPointAt(i / steps)
          .addScaledVector(frames.normals[i], r * Math.sin(a))
          .addScaledVector(frames.binormals[i], r * Math.cos(a));
        bead(p.x, p.y, p.z, 0.044, i < 21 ? 'leaf' : i < 34 ? 'pearl' : 'gold');
      }
    }
    hoop(...path.getPointAt(0.05).toArray(), 0.126, 0.038);
  }
  bead(0, 4.75, -0.055, 0.088, 'leaf');
}
