import { polkiNecklace } from './polki';
import * as THREE from 'three';
import { turn, outline, workbench } from './goldsmith';

const { sin, cos, PI } = Math;
function repeat(count, draw) {
  for (let i = 0; i < count; i++) draw((turn * i) / count, i);
}

function gulabi({ bead, place, hoop, gem, wire }) {
  // The shank is perpendicular to the face. Two rows of granulation
  // run all the way round its raised borders.
  hoop(0, 0, 0, 0.81, 0.113, PI / 2, 0, 'recess');
  for (const side of [-1, 1]) {
    hoop(0, 0.11 * side, 0, 0.817, 0.031, PI / 2);
    repeat(100, (a) => bead(0.846 * sin(a), 0.099 * side, 0.846 * cos(a), 0.023));
    wire(
      [
        [side * 0.76, 0, 0.32],
        [side * 0.7, 0.1, 0.53],
        [side * 0.62, 0.19, 0.67],
        [side * 0.43, 0.23, 0.8],
      ],
      0.065,
    );
    wire(
      [
        [side * 0.76, 0, 0.32],
        [side * 0.7, -0.1, 0.53],
        [side * 0.62, -0.19, 0.67],
        [side * 0.43, -0.23, 0.8],
      ],
      0.065,
    );
  }
  repeat(32, (a) =>
    place(0.917 * sin(a), 0, 0.917 * cos(a), 0, a, 0, () => {
      bead(0, 0, 0, 0.024);
      for (const j of [-1, 1]) bead(j * 0.045, 0, 0, 0.016, 'gold', 0.061, 0.014, j * 0.56);
    }),
  );
  place(0, 0, 0.908, 0, 0, 0, () => {
    bead(0, 0, -0.09, 0.68, 'recess', 0.76, 0.116);
    gem(0, 0, 0.108, 0.375, 0.465);
    repeat(42, (a) => bead(0.463 * cos(a), 0.565 * sin(a), 0.11, 0.033));
    repeat(10, (a) => {
      const t = a + PI / 2;
      gem(0.634 * cos(t), 0.725 * sin(t), 0.078, 0.151, 0.182, a, 'polki', true);
      const b = t + PI / 10;
      for (const [r, delta, s] of [
        [0.616, 0, 0.03],
        [0.687, 0.04, 0.038],
        [0.687, -0.04, 0.038],
        [0.744, 0, 0.025],
      ]) {
        bead(r * cos(b + delta), (r + 0.093) * sin(b + delta), 0.064, s);
      }
    });
  });
}

function bangles({ place, bead, gem, hoop, add }) {
  // Each annular band has an open core, an inner liner, a chased outer
  // ribbon and two beaded guard wires. The three bands form one set.
  function band(y, h, n, wide) {
    const section = [
      [0.92, -h],
      [0.983, -h],
      [1, -h + 0.018],
      [1, h - 0.018],
      [0.983, h],
      [0.92, h],
      [0.906, h - 0.016],
      [0.906, -h + 0.016],
      [0.92, -h],
    ];
    const body = new THREE.LatheGeometry(
      section.map(([x, v]) => new THREE.Vector2(x, v)),
      128,
    );
    add(body, 'recess', 0, y, 0, 1, 1, 1);
    for (const side of [-1, 1]) {
      const edge = y + side * (h - 0.022);
      hoop(0, edge, 0, 0.994, 0.019, PI / 2);
      hoop(0, edge, 0, 0.916, 0.021, PI / 2);
      hoop(0, y + side * (h - 0.057), 0, 1, 0.009, PI / 2);
      repeat(128, (a) => bead(1.009 * sin(a), edge, 1.009 * cos(a), 0.023));
    }
    repeat(n, (a, i) =>
      place(sin(a), y, cos(a), 0, a, 0, () => {
        const ruby = i % 2 === 0;
        const petal = wide ? 0.046 : 0.021;
        const radius = wide ? 0.126 : 0.054;
        const count = wide ? 12 : 8;
        repeat(count, (b) => {
          bead(radius * cos(b), radius * sin(b), 0.015, petal, 'gold', petal * 0.62, 0.021, b);
          if (wide) bead(0.142 * cos(b), 0.142 * sin(b), 0.028, 0.022, 'recess', 0.006, 0.01, b);
        });
        gem(0, 0, 0.067, wide ? 0.049 : 0.039, wide ? 0.049 : 0.039, 0, ruby ? 'leaf' : 'ruby');
        if (wide) {
          repeat(8, (b) =>
            gem(0.089 * cos(b), 0.089 * sin(b), 0.056, 0.031, 0.031, 0, ruby ? 'ruby' : 'leaf'),
          );
          for (const j of [-1, 1]) {
            for (const k of [-1, 1]) {
              bead(j * 0.148, k * 0.111, 0.018, 0.043, 'gold', 0.015, 0.02, j * k * 0.8);
              bead(j * 0.175, k * 0.077, 0.023, 0.011, 'gold', 0.04, 0.015, j * k * 0.24);
              bead(j * 0.171, k * 0.132, 0.019, 0.013);
            }
            for (let m = -5; m <= 5; m++) bead(j * 0.19, m * 0.027, 0.011, 0.012);
          }
        }
      }),
    );
  }
  band(-0.292, 0.218, 16, true);
  band(0.072, 0.127, 32, false);
  band(0.35, 0.127, 32, false);
}

function jhumkas({ place, add, hoop, bead, gem, wire }) {
  const dome = new THREE.SphereGeometry(0.491, 56, 28, 0, turn, 0, PI / 2);
  const scallop = Array.from({ length: 56 }, (_, i) => {
    const p = outline((turn * i) / 56, true);
    return [p.x * 0.268, p.y * 0.354 + 0.653, 0];
  });
  for (const side of [-1, 1])
    place(side * 0.576, 0, 0, 0, -side * 0.083, 0, () => {
      wire(scallop, 0.025, true);
      for (const [x, y] of [
        [0, 0.88],
        [0, 0.392],
        [0.161, 0.69],
        [-0.161, 0.69],
        [0.19, 0.56],
        [-0.19, 0.56],
        [0.123, 0.446],
        [-0.123, 0.446],
      ]) {
        const dx = x,
          dy = y - 0.615;
        bead(
          x / 2,
          0.615 + dy / 2,
          -0.018,
          Math.hypot(dx, dy) * 0.53,
          'gold',
          0.014,
          0.019,
          Math.atan2(dy, dx),
        );
      }
      repeat(40, (a) => {
        const p = outline(a, true);
        bead(p.x * 0.292, 0.653 + p.y * 0.382, 0, 0.022);
      });
      gem(0, 0.615, 0.025, 0.098, 0.132, 0, 'polki', true);
      gem(0, 0.88, 0.014, 0.055, 0.083, 0, 'polki', true);
      for (const j of [-1, 1]) {
        for (const [x, y, angle] of [
          [0.091, 0.795, 0.49],
          [0.161, 0.69, 0.43],
          [0.19, 0.56, 1.23],
          [0.123, 0.446, 2.28],
        ]) {
          gem(x * j, y, 0.013, 0.056, 0.073, -j * angle, 'polki', true);
        }
      }
      gem(0, 0.392, 0.014, 0.048, 0.066, PI, 'polki', true);
      bead(0, 0.7, -0.131, 0.013, 'gold', 0.013, 0.15);
      bead(0, 0.7, -0.245, 0.047, 'gold', 0.036, 0.022);
      hoop(0, 0.218, 0, 0.065, 0.014);
      gem(0, 0.218, 0.018, 0.047, 0.047);
      const base = -0.553,
        H = 0.69;
      add(dome, 'recess', 0, base, 0, 1, H / 0.491, 1);
      // Tiers follow the slope of the bell so the gemstone cups sit flush.
      for (const [t, count, w, h] of [
        [0.153, 22, 0.055, 0.082],
        [0.465, 16, 0.061, 0.08],
        [0.747, 14, 0.033, 0.047],
      ]) {
        const angle = (t * PI) / 2;
        const r = 0.496 * cos(angle),
          y = base + H * sin(angle);
        const lean = -Math.atan((0.491 / H) * Math.tan(angle));
        repeat(count, (a) =>
          place(r * sin(a), y, r * cos(a), lean, a, 0, () => {
            gem(0, 0, 0.014, w, h, 0, 'polki', true);
            if (count === 22) {
              for (const sign of [-1, 1]) bead(0.068, sign * 0.042, 0.007, 0.01);
              bead(0.068, 0, 0.013, 0.014);
            }
            if (count === 16) {
              bead(0.079, 0.01, 0.015, 0.013);
              for (const j of [-1, 1])
                bead(0.081, j * 0.049, 0.018, 0.011, 'gold', 0.029, 0.014, j * 0.48);
            }
          }),
        );
      }
      for (const t of [0, 0.265, 0.296, 0.339, 0.608, 0.838]) {
        const angle = (t * PI) / 2;
        const r = 0.503 * cos(angle),
          y = base + H * sin(angle);
        hoop(0, y, 0, r, 0.012, PI / 2);
        repeat(Math.round((105 * r) / 0.5), (a) =>
          bead((r + 0.006) * sin(a), y, (r + 0.006) * cos(a), 0.015),
        );
      }
      repeat(12, (a) =>
        place(0, 0, 0, 0, a, 0, () => bead(0, 0.098, 0.158, 0.031, 'gold', 0.058, 0.046)),
      );
      repeat(24, (a) =>
        place(0, base, 0.0, 0, a, 0, () => {
          hoop(0, -0.045, 0.489, 0.042, 0.009);
          hoop(0, -0.093, 0.494, 0.026, 0.008, 0, PI / 2);
          bead(0, -0.119, 0.493, 0.039, 'gold', 0.016, 0.039);
          bead(0, -0.172, 0.49, 0.056, 'pearl');
          bead(0, -0.236, 0.49, 0.018);
        }),
      );
    });
}

export function makeDesign(category, materials) {
  const bench = workbench(materials);
  const design = { Necklaces: polkiNecklace, Rings: gulabi, Bangles: bangles, Earrings: jhumkas };
  design[category](bench);
  return bench.build();
}
