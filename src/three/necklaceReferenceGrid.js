import trace from '../data/necklaceTrace.json' with { type: 'json' };

export const necklaceReferenceGrid = Array.from({ length: 16 }, (_, index) => {
  const row = Math.floor(index / 4);
  const column = index % 4;
  return {
    id: `${String.fromCharCode(65 + row)}${column + 1}`,
    sourcePixels: [
      Math.round((column * trace.imageSize[0]) / 4),
      Math.round((row * trace.imageSize[1]) / 4),
      Math.round(((column + 1) * trace.imageSize[0]) / 4),
      Math.round(((row + 1) * trace.imageSize[1]) / 4),
    ],
  };
});

// Whole ornaments belong to the cell containing their measured centre. Their geometry can
// cross a cell boundary: cropping meshes at that boundary would split settings and cause seams.
export function referenceRegionFor([x, y]) {
  const column = Math.max(0, Math.min(3, Math.floor((x / trace.imageSize[0]) * 4)));
  const row = Math.max(0, Math.min(3, Math.floor((y / trace.imageSize[1]) * 4)));
  return `${String.fromCharCode(65 + row)}${column + 1}`;
}
