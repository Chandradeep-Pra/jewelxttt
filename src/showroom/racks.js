import * as THREE from 'three';
import { finish } from './finishes';

const green = [finish.velvet, 0x063b31];
const wine = [finish.velvet, 0x651828];
const ivory = [finish.velvet, 0xffe6bb];
const gold = [finish.crystal, 0xffd455];
const trim = [finish.brass, 0xe9ae43];
const ruby = [finish.crystal, 0xc51036];
const emerald = [finish.crystal, 0x00905a];
const pearl = [finish.crystal, 0xfff4da];

// A single turned velvet form, shared by the large bridal sets and smaller chokers.
const profile = [
  [0, 0],
  [0.22, 0],
  [0.29, 0.16],
  [0.48, 0.56],
  [0.5, 0.66],
  [0.45, 0.71],
  [0.24, 0.82],
  [0.21, 0.87],
  [0.21, 1],
  [0, 1],
];
function strand(low) {
  const points = [];
  for (let i = -12; i <= 12; i++) {
    const t = i / 12;
    const y = low + (0.915 - low) * t * t;
    const j = profile.findIndex(([, h]) => h >= y);
    const [a, b] = profile[j - 1],
      [c, d] = profile[j];
    const r = THREE.MathUtils.lerp(a, c, (y - b) / (d - b));
    const x = t * (0.308 - 0.102 * Math.abs(t) ** 3);
    points.push(new THREE.Vector3(x, y, Math.sqrt(Math.max(0, r * r - x * x)) + 0.024));
  }
  return {
    points,
    chain: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, 0.019, 5, false),
  };
}

export function stockRacks({ box, place, custom, sample: register }) {
  let rack = null;
  function sample(category, width, height, depth) {
    register(category, width, height, depth, rack);
  }
  // The room batches each of these shapes once, irrespective of the number of racks.
  const bust = new THREE.LatheGeometry(
    profile.map(([x, y]) => new THREE.Vector2(x, y)),
    18,
  );
  const bead = new THREE.IcosahedronGeometry(1, 0);
  const roll = new THREE.CylinderGeometry(1, 1, 1, 12);
  const loop = new THREE.TorusGeometry(1, 0.1, 5, 20);
  const long = strand(0.3),
    short = strand(0.55);
  function necklace(size, cloth, gem, layered) {
    const w = size * 0.83,
      depth = w * 0.46;
    sample('Necklaces', w, size + 0.05, depth);
    box(trim, 0, 0.015, 0, w * 0.69, 0.03, depth * 0.83);
    box(cloth, 0, 0.036, 0, w * 0.73, 0.025, depth * 0.9);
    custom(bust, cloth, 0, 0.048, 0, w, size, depth);
    function set(row, accent) {
      custom(row.chain, gold, 0, 0.048, 0, w, size, depth);
      for (let i = 4; i <= 20; i += 2) {
        const p = row.points[i];
        const x = p.x * w,
          y = 0.048 + p.y * size,
          z = p.z * depth + 0.008;
        const r = w * (i === 12 ? 0.096 : 0.045);
        custom(bead, gold, x, y - r * 0.36, z, r, 1.15 * r, r * 0.55);
        if (i === 12 || i % 4 === 0)
          custom(bead, accent, x, y - r * 0.45, z + r * 0.4, r * 0.56, r * 0.73, r * 0.33);
        if (layered || i === 12)
          custom(bead, pearl, x, y - 1.7 * r, z, r * 0.42, r * 0.5, r * 0.39);
      }
    }
    set(layered || cloth === wine ? long : short, gem);
    if (layered) set(short, pearl);
  }

  function bangles(cloth, accent) {
    sample('Bangles', 0.48, 0.31, 0.19);
    box(trim, 0, 0.014, 0, 0.36, 0.028, 0.17);
    box(cloth, 0, 0.037, 0, 0.37, 0.024, 0.18);
    box(trim, 0, 0.118, 0, 0.032, 0.15, 0.04);
    custom(roll, cloth, 0, 0.208, 0, 0.075, 0.46, 0.075, 0, 0, Math.PI / 2);
    for (let i = -5; i <= 5; i++) {
      const r = i % 3 === 0 ? 0.095 : 0.086;
      custom(
        roll,
        Math.abs(i) === 2 ? accent : gold,
        i * 0.037,
        0.208,
        0,
        r,
        i % 3 === 0 ? 0.032 : 0.019,
        r,
        0,
        0,
        Math.PI / 2,
      );
    }
  }

  function jhumkas(cloth, gem) {
    sample('Earrings', 0.265, 0.34, 0.13);
    box(cloth, 0, 0.018, 0, 0.225, 0.036, 0.13);
    box(trim, 0, 0.173, 0, 0.014, 0.3, 0.015);
    box(cloth, 0, 0.307, 0, 0.26, 0.054, 0.04);
    for (const x of [-0.072, 0.072]) {
      custom(bead, gold, x, 0.305, 0.03, 0.032, 0.035, 0.016);
      custom(bead, gem, x, 0.305, 0.044, 0.018, 0.022, 0.01);
      box(gold, x, 0.25, 0.03, 0.013, 0.085, 0.014);
      custom(bead, gold, x, 0.195, 0.03, 0.055, 0.051, 0.04);
      custom(roll, gold, x, 0.17, 0.03, 0.054, 0.014, 0.043);
      for (const dx of [-0.035, 0, 0.035])
        custom(bead, pearl, x + dx, 0.148, 0.036, 0.012, 0.017, 0.012);
    }
  }

  for (const side of [-1, 1]) {
    place(side * 5.5, 0, 0, (-side * Math.PI) / 2, () => {
      for (const x of [-4.5, -1.5, 1.5, 4.5]) {
        rack = { side, z: side * x };
        place(x, 1.0875, 0.16, 0, () => sample(null, 1.8, 2.18, 0.02));
        const alternate = Math.abs(x) > 3;
        const cloth = alternate ? wine : green;
        const stone = alternate ? emerald : ruby;
        for (const i of [-1, 0, 1]) {
          const angle = side * 0.22 - i * 0.1;
          place(x + i * 0.54, 2.1775, 0.303, angle, () =>
            necklace(i ? 0.44 : 0.65, i ? cloth : green, i ? stone : ruby, !i),
          );
          place(x + i * 0.55, 1.0875, 0.32, angle, () =>
            bangles(i ? cloth : green, i ? stone : emerald),
          );
        }
        for (const i of [-1, 1]) {
          place(x + i * 0.64, 1.6175, 0.31, side * 0.28, () => jhumkas(cloth, stone));
          place(x + i * 0.216, 1.6175, 0.31, side * 0.23, () =>
            necklace(0.349, i === side ? green : ivory, stone, alternate),
          );
        }
      }
    });

    // A pair of small sets flank the central sign, also visible in portrait.
    rack = null;
    place(side * 1.45, 1.0825, -4.77, -side * 0.15, () => necklace(0.42, green, emerald, true));
    place(side * 1.04, 1.0825, -4.77, 0, () => jhumkas(wine, ruby));

    // Low trays fit below the glass and leave the seated 3D plinth clear.
    for (const z of [-1.59, 1.59]) {
      for (const offset of [-1, 0, 1]) {
        place(side * 2.85, 0.906, z + offset, 0, () => {
          if (offset === 0) {
            sample('Bangles', 0.48, 0.145, 0.48);
            for (let j = 0; j < 4; j++)
              custom(
                loop,
                j === 2 ? ruby : gold,
                0,
                0.022 + j * 0.033,
                0,
                0.173,
                0.173,
                0.173,
                Math.PI / 2,
              );
          } else {
            sample('Rings', 0.45, 0.19, 0.38);
            box(green, 0, 0.028, 0, 0.38, 0.056, 0.23);
            for (const x of [-0.124, 0, 0.124]) {
              custom(loop, gold, x, 0.094, 0, 0.052, 0.052, 0.052, -0.3);
              custom(bead, x === 0 ? ruby : emerald, x, 0.148, -0.016, 0.036, 0.026, 0.031);
            }
          }
        });
      }
    }
  }
  for (const geo of [bust, bead, roll, loop, long.chain, short.chain]) geo.dispose();
}
