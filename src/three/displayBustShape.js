// Jewellery-display form inspired by the supplied shop bust; dimensions are illustrative.
const profile = [
  [-5.3, 4.55, 1.05],
  [-5.1, 4.7, 1.2],
  [-3.8, 4.85, 1.4],
  [-1.4, 5.1, 1.65],
  [0.4, 5.15, 1.75],
  [1.15, 5.05, 1.7],
  [1.6, 4.6, 1.6],
  [2.1, 3.85, 1.45],
  [3.1, 2.85, 1.35],
  [4.1, 2.3, 1.3],
  [4.9, 2.25, 1.3],
  [5.15, 2.15, 1.25],
  [5.3, 1.95, 1.15],
];

// Monotone cubic interpolation keeps the profile smooth without bulging past its measurements.
function slope(index, axis) {
  const left = Math.max(0, index - 1);
  const right = Math.min(profile.length - 1, index + 1);
  const before =
    (profile[index][axis] - profile[left][axis]) / (profile[index][0] - profile[left][0] || 1);
  const after =
    (profile[right][axis] - profile[index][axis]) / (profile[right][0] - profile[index][0] || 1);
  if (index === 0) return after;
  if (index === profile.length - 1) return before;
  return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
}

export function bustSection(y) {
  for (let i = 1; i < profile.length; i++) {
    if (y > profile[i][0]) continue;
    const a = profile[i - 1],
      b = profile[i];
    const raw = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
    const t = raw;
    const interpolate = (axis) =>
      (2 * t ** 3 - 3 * t ** 2 + 1) * a[axis] +
      (t ** 3 - 2 * t ** 2 + t) * (b[0] - a[0]) * slope(i - 1, axis) +
      (-2 * t ** 3 + 3 * t ** 2) * b[axis] +
      (t ** 3 - t ** 2) * (b[0] - a[0]) * slope(i, axis);
    return { width: interpolate(1), depth: interpolate(2) };
  }
  return { width: profile.at(-1)[1], depth: profile.at(-1)[2] };
}

export function bustSurfaceZ(x, y) {
  const { width, depth } = bustSection(y);
  return -1.45 + depth * Math.sqrt(Math.max(0, 1 - (x / Math.max(width, 0.001)) ** 2));
}
