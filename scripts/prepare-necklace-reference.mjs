import { readFile, writeFile } from 'node:fs/promises';

const source = JSON.parse(
  await readFile(new URL('../src/data/necklaceTrace.json', import.meta.url)),
);
const axis = source.imageSize[0] / 2;
const clone = (value) => structuredClone(value);
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function hull(points) {
  const sorted = points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const result = [];
    for (const p of list) {
      while (result.length > 1 && cross(result.at(-2), result.at(-1), p) <= 0) result.pop();
      result.push(p);
    }
    return result.slice(0, -1);
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}
function reflect(entry) {
  const result = clone(entry);
  result.center[0] = source.imageSize[0] - entry.center[0];
  result.bounds[0] = source.imageSize[0] - entry.bounds[0] - entry.bounds[2];
  if (entry.contour)
    result.contour = entry.contour.map(([x, y]) => [source.imageSize[0] - x, y]).reverse();
  return result;
}
function centre(entry) {
  const result = clone(entry);
  const offset = axis - entry.center[0];
  result.center[0] = axis;
  if (entry.contour) {
    const points = entry.contour.map(([x, y]) => [x + offset, y]);
    result.contour = hull([...points, ...points.map(([x, y]) => [2 * axis - x, y])]);
    const xs = result.contour.map((p) => p[0]),
      ys = result.contour.map((p) => p[1]);
    result.bounds = [
      Math.min(...xs),
      Math.min(...ys),
      Math.max(...xs) - Math.min(...xs),
      Math.max(...ys) - Math.min(...ys),
    ];
  } else result.bounds[0] += offset;
  return result;
}
function symmetric(entries) {
  // The brighter left half reveals small settings lost to shadow on the right. Reject the
  // one very thin reflection stripe that was segmented as a complete white stone.
  const left = entries
    .filter(
      (entry) =>
        entry.center[0] < axis - 12 && entry.area / (entry.bounds[2] * entry.bounds[3]) > 0.25,
    )
    .map(clone);
  const central = entries.filter((entry) => Math.abs(entry.center[0] - axis) <= 12).map(centre);
  return [...left, ...central, ...left.map(reflect)];
}
const gridDetails = {
  A1: 'Background only; no invented jewellery.',
  A2: 'Braided chain, ribbed gold ferrules, pearl rows and green collar beads; routed behind the bust.',
  A3: 'Mirrored chain and collars, central rear clasp.',
  A4: 'Background at the upper right; neighbouring whole links may cross this boundary.',
  B1: 'Rolled kundan rims, outer seed beads, oval suspension links and rounded drop caps.',
  B2: 'Inner shoulder edge: stepped settings and short rounded gold joins.',
  B3: 'Mirrored inner shoulder edge and gold joins.',
  B4: 'Mirrored shoulder settings, seed beads, suspension links and caps.',
  C1: 'Large teardrop motifs with double gold rails, small white rim stones and pearl links.',
  C2: 'Front teardrop clusters, leaf-shaped satellites, fine white rim stones and central rosette edge.',
  C3: 'Centred rosette and mirrored front clusters; engraved separators between rim stones.',
  C4: 'Mirrored outer clusters, pearl links, green drop caps and terminal gold beads.',
  D1: 'Background only; no invented jewellery.',
  D2: 'Lower fringe: seed pearls, oval link rings, green drop caps and round gold terminals.',
  D3: 'Mirrored lower fringe and the centred emerald drop.',
  D4: 'Background only; no invented jewellery.',
};
const design = {
  imageSize: source.imageSize,
  pixelsPerUnit: source.pixelsPerUnit,
  source: source.source,
  method:
    'Enlarged 4x4 inspection; left-side outlines mirrored for bilateral symmetry. Front details interpreted from visible reference.',
  symmetryAxis: axis,
  gridDetails,
  stones: symmetric(source.stones),
  drops: symmetric(source.drops),
  pearls: symmetric(source.pearls),
  chains: [source.chains[0], source.chains[0].map(([x, y]) => [2 * axis - x, y])],
};
await writeFile(
  new URL('../src/data/necklaceDesign.json', import.meta.url),
  JSON.stringify(design),
);
console.log(
  JSON.stringify({
    stones: design.stones.length,
    drops: design.drops.length,
    pearls: design.pearls.length,
    symmetryAxis: axis,
  }),
);
