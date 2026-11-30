import * as THREE from 'three';
import { bustSection } from './displayBustShape.js';

export function createDisplayBust() {
  const points = [],
    uvs = [],
    indices = [];
  const rows = 140,
    columns = 96;
  for (let row = 0; row <= rows; row++) {
    const y = -5.3 + (row / rows) * 10.6;
    const { width, depth } = bustSection(y);
    for (let column = 0; column <= columns; column++) {
      const theta = (column / columns) * Math.PI * 2;
      points.push(Math.sin(theta) * width, y, -1.45 + Math.cos(theta) * depth);
      uvs.push(column / columns, row / rows);
      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column,
          b = a + columns + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  // Closed top and base give this the solid neck-and-shoulder form of a shop display.
  for (const top of [false, true]) {
    const center = points.length / 3;
    points.push(0, top ? 5.3 : -5.3, -1.45);
    uvs.push(0.5, top ? 1 : 0);
    const offset = top ? rows * (columns + 1) : 0;
    for (let column = 0; column < columns; column++) {
      const a = offset + column;
      indices.push(...(top ? [center, a, a + 1] : [center, a + 1, a]));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  // A scalar microfibre height field, not a painted lighting effect or photograph.
  const size = 128;
  const fibres = new Uint8Array(size * size);
  let seed = 731;
  for (let i = 0; i < fibres.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    fibres[i] = 96 + (seed >>> 26);
  }
  const bump = new THREE.DataTexture(fibres, size, size, THREE.RedFormat);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(45, 28);
  bump.magFilter = THREE.LinearFilter;
  bump.minFilter = THREE.LinearMipmapLinearFilter;
  bump.generateMipmaps = true;
  bump.needsUpdate = true;
  const material = new THREE.MeshPhysicalMaterial({
    name: 'Dark_Navy_Velvet_Display',
    color: '#061126',
    metalness: 0,
    roughness: 0.98,
    sheen: 1,
    sheenColor: new THREE.Color('#36547f'),
    sheenRoughness: 0.7,
    bumpMap: bump,
    bumpScale: 0.014,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Navy_Velvet_Jewellery_Bust';
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}
