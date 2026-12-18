import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import trace from '../data/necklaceDesign.json' with { type: 'json' };
import goldSupport from '../data/necklaceGoldSupport.json' with { type: 'json' };
import { bustSurfaceZ } from './displayBustShape.js';
import { createNecklaceChainPath, claspPosition } from './necklaceChainPath.js';
import { necklaceReferenceGrid, referenceRegionFor } from './necklaceReferenceGrid.js';
import {
  smoothSettingOutline,
  offsetSettingOutline,
  createGoldSettingGeometry,
  createGoldSettingBack,
} from './goldSettingGeometry.js';

// Contours and placements are measured in the source image's pixel coordinate system.
// All materials are relit in 3D; no source photograph is painted onto the mesh.
export function createNecklace() {
  const root = new THREE.Group();
  root.name = 'Ranasaria_Reference_Traced_Necklace';
  root.userData = {
    source: trace.source,
    provenance:
      'Symmetric reconstruction from enlarged 4x4 reference sections. Depth and unseen construction are interpreted.',
    units: 'Illustrative model units, not verified physical dimensions.',
    referencePixels: trace.imageSize,
    construction: 'Solid rounded front settings, owned by a shared 4x4 reference grid.',
    referenceGrid: necklaceReferenceGrid,
    symmetryAxis: 0,
  };
  const materials = {
    gold: new THREE.MeshStandardMaterial({
      name: 'Antique_22K_Gold_Study',
      color: '#ffda5e',
      metalness: 1,
      roughness: 0.19,
    }),
    backing: new THREE.MeshStandardMaterial({
      name: 'Recessed_Gold_Work',
      color: '#dca833',
      metalness: 1,
      roughness: 0.28,
    }),
    polki: new THREE.MeshPhysicalMaterial({
      name: 'White_Polki_Style_Stones',
      color: '#ffffff',
      roughness: 0.025,
      metalness: 0,
      transmission: 1,
      ior: 2.2,
      thickness: 0.3,
      clearcoat: 0,
      dispersion: 0.07,
    }),
    emerald: new THREE.MeshPhysicalMaterial({
      name: 'Emerald_Green_Drops',
      color: '#ffffff',
      roughness: 0.025,
      metalness: 0,
      transmission: 1,
      thickness: 0.4,
      ior: 1.57,
      attenuationColor: new THREE.Color('#007d45'),
      attenuationDistance: 0.8,
      clearcoat: 0,
      dispersion: 0.015,
    }),
    pearl: new THREE.MeshPhysicalMaterial({
      name: 'Ivory_Pearls',
      color: '#fff1d1',
      metalness: 0,
      roughness: 0.3,
      clearcoat: 0.35,
      sheen: 0.35,
      sheenColor: new THREE.Color('#ffe1b5'),
      sheenRoughness: 0.35,
    }),
  };
  const buckets = new Map();
  const sections = new Map(
    necklaceReferenceGrid.map((cell) => {
      const group = new THREE.Group();
      group.name = `Reference_${cell.id}`;
      group.userData = {
        ...cell,
        wholeOrnaments: true,
        detailPriority: 'visible front',
        closeupReview: trace.gridDetails[cell.id],
      };
      root.add(group);
      return [cell.id, group];
    }),
  );
  let activeRegion = 'C2';
  const sphere = new THREE.SphereGeometry(1, 24, 16);
  const granule = new THREE.SphereGeometry(1, 12, 8);
  const rimStone = new THREE.OctahedronGeometry(1, 0);
  const scale = trace.pixelsPerUnit;
  const centerX = trace.imageSize[0] / 2;
  const centerY = trace.imageSize[1] / 2;
  const vector = ([x, y], z = 0) =>
    new THREE.Vector3((x - centerX) / scale, (centerY - y) / scale, z);
  const contour = (points) =>
    points.map((p) => {
      const v = vector(p);
      return new THREE.Vector2(v.x, v.y);
    });

  function addGeometry(geometry, key, matrix = null, drape = true) {
    let copy = geometry.clone();
    if (copy.index) {
      const previous = copy;
      copy = copy.toNonIndexed();
      previous.dispose();
    }
    copy.deleteAttribute('uv');
    if (matrix) copy.applyMatrix4(matrix);
    if (drape) {
      const positions = copy.attributes.position;
      for (let i = 0; i < positions.count; i++) {
        positions.setZ(
          i,
          positions.getZ(i) + bustSurfaceZ(positions.getX(i), positions.getY(i)) + 0.16,
        );
      }
    }
    const bucketId = `${activeRegion}/${key}`;
    if (!buckets.has(bucketId)) buckets.set(bucketId, []);
    buckets.get(bucketId).push(copy);
  }

  function bead(point, radii, key = 'gold', drape = true) {
    const matrix = new THREE.Matrix4().makeScale(...radii);
    matrix.setPosition(point);
    addGeometry(key === 'gold' ? granule : sphere, key, matrix, drape);
  }

  function tube(points, radius = 0.025, key = 'gold', closed = false, drape = true) {
    if (points.length < 2) return;
    const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal');
    const geometry = new THREE.TubeGeometry(
      curve,
      Math.min(128, Math.max(20, points.length)),
      radius,
      12,
      closed,
    );
    addGeometry(geometry, key, null, drape);
    geometry.dispose();
  }

  // A continuous solid gallery beneath the individually sculpted settings. Its openings
  // come from real spacing between ornaments, never the darkness of a photographed pixel.
  for (const region of goldSupport.regions) {
    const shape = new THREE.Shape(contour(region.outer));
    for (const hole of region.holes) shape.holes.push(new THREE.Path(contour(hole)));
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.086,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.018,
      bevelSegments: 5,
      curveSegments: 1,
      steps: 1,
    });
    geometry.translate(0, 0, -0.105);
    const center = region.outer
      .reduce((sum, point) => sum.add(new THREE.Vector2(...point)), new THREE.Vector2())
      .divideScalar(region.outer.length);
    activeRegion = referenceRegionFor(center.toArray());
    addGeometry(geometry, 'gold');
    geometry.dispose();
  }

  function gemstone(entry, green = false) {
    const center = vector(entry.center);
    let points = contour(entry.contour).map((p) => p.sub(new THREE.Vector2(center.x, center.y)));
    if (THREE.ShapeUtils.isClockWise(points)) points.reverse();
    if (green) {
      const smooth = new THREE.CatmullRomCurve3(
        points.map((p) => new THREE.Vector3(p.x, p.y, 0)),
        true,
      );
      points = smooth
        .getSpacedPoints(36)
        .slice(0, -1)
        .map((p) => new THREE.Vector2(p.x, p.y));
    }
    const size = Math.min(entry.bounds[2], entry.bounds[3]) / scale;
    const depth = green ? 0.2 : Math.max(0.055, Math.min(0.21, size * 0.3));
    const profile = green
      ? [
          [0.05, -depth],
          [0.55, -depth * 0.8],
          [0.9, -depth * 0.4],
          [1, 0],
          [0.9, depth * 0.4],
          [0.55, depth * 0.8],
          [0.05, depth],
        ]
      : [
          [0.06, -depth],
          [1, 0],
          [0.86, depth * 0.45],
          [0.46, depth],
        ];
    const vertices = [];
    const indices = [];
    const n = points.length;
    for (const [ratio, z] of profile) {
      points.forEach((p) =>
        vertices.push(center.x + p.x * ratio, center.y + p.y * ratio, z + 0.05),
      );
    }
    for (let ring = 0; ring < profile.length - 1; ring++) {
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n;
        const a = ring * n + i,
          b = ring * n + next;
        const c = (ring + 1) * n + next,
          d = (ring + 1) * n + i;
        indices.push(a, b, c, a, c, d);
      }
    }
    const bottom = vertices.length / 3;
    vertices.push(center.x, center.y, 0.05 - depth);
    const top = vertices.length / 3;
    vertices.push(center.x, center.y, 0.05 + depth);
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      indices.push(
        next,
        i,
        bottom,
        (profile.length - 1) * n + i,
        (profile.length - 1) * n + next,
        top,
      );
    }
    let geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    if (!green) {
      const flat = geometry.toNonIndexed();
      geometry.dispose();
      geometry = flat;
    }
    geometry.computeVertexNormals();
    addGeometry(geometry, green ? 'emerald' : 'polki');
    geometry.dispose();

    if (!green) {
      const outline = smoothSettingOutline(points).map((p) =>
        p.add(new THREE.Vector3(center.x, center.y, 0)),
      );
      const setting = createGoldSettingGeometry(outline);
      addGeometry(setting, 'gold');
      setting.dispose();
      const backGeometry = createGoldSettingBack(outline);
      addGeometry(backGeometry, 'backing');
      backGeometry.dispose();
      if (Math.max(entry.bounds[2], entry.bounds[3]) > 42) {
        // Fine raised edging on the large front motifs, with smooth bead volumes.
        const border = offsetSettingOutline(outline, 0.082, 0.018);
        tube(border, 0.013, 'gold', true);
        border.filter((_, i) => i % 3 === 0).forEach((p) => bead(p, [0.018, 0.018, 0.022]));
        // C1–C4 close-ups show a second rail enclosing tiny white stones on the larger
        // teardrops, especially the central rosette. These are individual front-set gems.
        if (Math.max(entry.bounds[2], entry.bounds[3]) > 55) {
          const pave = offsetSettingOutline(outline, 0.099, 0.05);
          tube(pave, 0.028, 'gold', true);
          tube(offsetSettingOutline(outline, 0.128, 0.058), 0.013, 'gold', true);
          pave
            .filter((_, i) => i % 2 === 0)
            .forEach((p) => {
              const position = p.clone();
              position.z = 0.087;
              const matrix = new THREE.Matrix4().makeScale(0.017, 0.019, 0.015);
              matrix.setPosition(position);
              addGeometry(rimStone, 'polki', matrix);
            });
          pave
            .filter((_, i) => i % 2 === 1)
            .forEach((p) => {
              const position = p.clone();
              position.z = 0.077;
              bead(position, [0.009, 0.009, 0.012]);
            });
        }
      }
    }
  }

  trace.stones.forEach((stone) => {
    activeRegion = referenceRegionFor(stone.center);
    gemstone(stone);
  });
  trace.drops.forEach((drop) => {
    activeRegion = referenceRegionFor(drop.center);
    gemstone(drop, true);
  });
  // Short, rounded gold links connect nearby settings without cutting holes from shadow pixels.
  const settingEdges = trace.stones.map((stone) =>
    contour(stone.contour).map((p) => new THREE.Vector3(p.x, p.y, -0.035)),
  );
  const linked = new Set();
  trace.stones.forEach((stone, index) => {
    const center = vector(stone.center);
    const neighbours = trace.stones
      .map((other, j) => ({ j, distance: center.distanceTo(vector(other.center)) }))
      .filter((other) => other.j !== index && other.distance < 0.95)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 5);
    for (const { j } of neighbours) {
      const id = [index, j].sort((a, b) => a - b).join('/');
      if (linked.has(id)) continue;
      linked.add(id);
      let pair;
      let gap = Infinity;
      for (const a of settingEdges[index])
        for (const b of settingEdges[j]) {
          if (a.distanceTo(b) < gap) {
            gap = a.distanceTo(b);
            pair = [a, b];
          }
        }
      if (gap > 0.32 || gap < 0.085) continue;
      activeRegion = referenceRegionFor(stone.center);
      const middle = pair[0].clone().lerp(pair[1], 0.5);
      middle.z += 0.035;
      tube([pair[0], middle, pair[1]], 0.042);
      bead(middle, [0.045, 0.045, 0.035]);
    }
  });
  for (const pearl of trace.pearls) {
    activeRegion = referenceRegionFor(pearl.center);
    const center = vector(pearl.center, 0.03);
    bead(
      center,
      [(pearl.bounds[2] / scale) * 0.54, (pearl.bounds[3] / scale) * 0.54, 0.12],
      'pearl',
    );
    const nearest = settingEdges.flat().reduce((best, p) => {
      return !best || p.distanceTo(center) < best.distanceTo(center) ? p : best;
    }, null);
    if (nearest && nearest.distanceTo(center) < 0.9) {
      const direction = nearest.clone().sub(center).normalize();
      const radius = Math.max(pearl.bounds[2], pearl.bounds[3]) / scale / 2;
      const pearlCap = center.clone().addScaledVector(direction, radius * 0.9);
      const linkCenter = pearlCap.clone().lerp(nearest, 0.5);
      const across = new THREE.Vector3(-direction.y, direction.x, 0);
      const halfLength = Math.max(0.045, pearlCap.distanceTo(nearest) * 0.5);
      const link = Array.from({ length: 33 }, (_, i) => {
        const angle = (i / 32) * Math.PI * 2;
        return linkCenter
          .clone()
          .addScaledVector(direction, Math.cos(angle) * halfLength)
          .addScaledVector(across, Math.sin(angle) * 0.046);
      });
      tube(link, 0.017, 'gold', true);
      bead(pearlCap, [0.038, 0.038, 0.034]);
      // A small terminal ball at the exposed pearl end, visible in the B/C/D close-ups.
      bead(center.clone().addScaledVector(direction, -radius), [0.033, 0.033, 0.039]);
    }
  }
  for (const drop of trace.drops) {
    activeRegion = referenceRegionFor(drop.center);
    const center = vector(drop.center, 0.05);
    const nearest = trace.pearls.reduce((best, pearl) => {
      const p = vector(pearl.center, 0.05);
      return !best || p.distanceTo(center) < best.distanceTo(center) ? p : best;
    }, null);
    if (!nearest) continue;
    const direction = center.clone().sub(nearest).normalize();
    const extent = Math.max(drop.bounds[2], drop.bounds[3]) / scale / 2;
    const cap = center.clone().addScaledVector(direction, -extent * 0.9);
    const tip = center.clone().addScaledVector(direction, extent);
    tube([nearest, cap], 0.019);
    bead(cap, [0.055, 0.045, 0.055]);
    const capRing = new THREE.TorusGeometry(0.038, 0.012, 8, 20);
    capRing.translate(...cap.toArray());
    addGeometry(capRing, 'gold');
    capRing.dispose();
    bead(tip, [0.044, 0.044, 0.044]);
  }

  for (const chain of trace.chains) {
    activeRegion = referenceRegionFor(chain[0]);
    const curve = createNecklaceChainPath(vector(chain[0], -0.04));
    const frames = curve.computeFrenetFrames(180, false);
    for (let strand = 0; strand < 3; strand++) {
      const points = [];
      for (let i = 0; i <= 180; i++) {
        const t = i / 180;
        const p = curve.getPointAt(t);
        const phase = t * Math.PI * 80 + (strand * Math.PI * 2) / 3;
        p.addScaledVector(frames.normals[i], Math.sin(phase) * 0.023);
        p.addScaledVector(frames.binormals[i], Math.cos(phase) * 0.023);
        points.push(p);
      }
      tube(points, 0.023, 'gold', false, false);
    }
    const cuff = curve.getPoint(0.22);
    const tangent = curve.getTangent(0.22).normalize();
    const across = tangent
      .clone()
      .cross(new THREE.Vector3(0, 1, 0))
      .normalize();
    const around = tangent.clone().cross(across).normalize();
    // A2/A3: actual circumferential pearl rows, green collar beads and ribbed ferrules.
    for (let row = 0; row < 5; row++) {
      for (let beadIndex = 0; beadIndex < 12; beadIndex++) {
        const angle = (beadIndex / 12) * Math.PI * 2;
        const p = cuff
          .clone()
          .addScaledVector(tangent, (row - 2) * 0.055)
          .addScaledVector(across, Math.cos(angle) * 0.095)
          .addScaledVector(around, Math.sin(angle) * 0.095);
        bead(p, [0.034, 0.034, 0.04], row === 0 ? 'emerald' : 'pearl', false);
      }
    }
    for (const end of [-1, 1])
      for (let rib = 0; rib < 4; rib++) {
        const ferrule = new THREE.TorusGeometry(0.067, 0.014, 10, 24);
        const matrix = new THREE.Matrix4().makeRotationFromQuaternion(
          new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent),
        );
        matrix.setPosition(cuff.clone().addScaledVector(tangent, end * (0.16 + rib * 0.03)));
        addGeometry(ferrule, 'gold', matrix, false);
        ferrule.dispose();
      }
  }

  const clasp = new THREE.TorusGeometry(0.065, 0.022, 8, 18);
  activeRegion = 'A3';
  clasp.rotateX(Math.PI / 5);
  clasp.translate(...claspPosition.toArray());
  addGeometry(clasp, 'gold', null, false);
  clasp.dispose();

  for (const [bucketId, geometries] of buckets) {
    const [region, key] = bucketId.split('/');
    const source = mergeGeometries(geometries);
    const merged = mergeVertices(source);
    source.dispose();
    merged.computeVertexNormals();
    const normals = merged.attributes.normal;
    for (let i = 0; i < normals.count; i++) {
      if (Math.hypot(normals.getX(i), normals.getY(i), normals.getZ(i)) < 0.0001)
        normals.setXYZ(i, 0, 0, 1);
    }
    merged.normalizeNormals();
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, materials[key]);
    mesh.name = `${region}_${materials[key].name}`;
    mesh.castShadow = key !== 'polki' && key !== 'emerald';
    mesh.receiveShadow = true;
    sections.get(region).add(mesh);
    geometries.forEach((geometry) => geometry.dispose());
  }
  sphere.dispose();
  granule.dispose();
  rimStone.dispose();
  return root;
}
