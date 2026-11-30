import * as THREE from 'three';
import { bustSection, bustSurfaceZ } from './displayBustShape.js';

export const claspPosition = new THREE.Vector3(0, 4.75, -1.45 - bustSection(4.75).depth - 0.12);

// From each existing shoulder attachment, follow the side and rear of the display neck.
// These are world-space points: the front drape must not be applied a second time.
export function createNecklaceChainPath(attachment) {
  const side = Math.sign(attachment.x);
  const points = [];
  const start = attachment.clone();
  start.z += bustSurfaceZ(start.x, start.y) + 0.16;
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const y = THREE.MathUtils.lerp(start.y, claspPosition.y, t * t * (3 - 2 * t));
    const section = bustSection(y);
    const angle = Math.PI / 2 + (Math.PI / 2) * t;
    const point = new THREE.Vector3(
      side * (section.width + 0.12) * Math.sin(angle),
      y,
      -1.45 + (section.depth + 0.12) * Math.cos(angle),
    );
    // Preserve the exact existing attachment while smoothly joining the neck profile.
    const first = bustSection(start.y);
    point.x += (start.x - side * (first.width + 0.12)) * (1 - t) ** 3;
    point.z += (start.z + 1.45) * (1 - t) ** 3;
    points.push(point);
  }
  return new THREE.CatmullRomCurve3(points, false, 'centripetal');
}
