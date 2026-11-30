import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { createNecklace } from '../src/three/createNecklace.js';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, weld, prune, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

// GLTFExporter uses this small browser API to encode binary buffers; no image conversion occurs.
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    try {
      this.result = await blob.arrayBuffer();
      this.onloadend?.();
    } catch (error) {
      this.onerror?.(error);
    }
  }
};

const model = createNecklace();
const directory = new URL('../public/assets/models/', import.meta.url);
await mkdir(directory, { recursive: true });
const destination = new URL('rajwada-marwari-necklace.glb', directory);
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
async function encode(object) {
  const binary = await new GLTFExporter().parseAsync(object, { binary: true, onlyVisible: true });
  const document = await io.readBinary(new Uint8Array(binary));
  await document.transform(
    dedup(),
    weld(),
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: 'high' }),
  );
  return { optimized: await io.writeBinary(document), originalBytes: binary.byteLength };
}
const { optimized, originalBytes } = await encode(model);
await writeFile(destination, optimized);
const regionDirectory = new URL('necklace-regions/', directory);
await mkdir(regionDirectory, { recursive: true });
const regions = [];
for (const section of model.children) {
  let triangles = 0;
  section.traverse((child) => {
    if (child.isMesh)
      triangles += (child.geometry.index?.count ?? child.geometry.attributes.position.count) / 3;
  });
  const cell = { ...section.userData, triangles, model: null };
  if (triangles) {
    const { optimized: regionBytes } = await encode(section);
    const filename = `${section.userData.id}.glb`;
    await writeFile(new URL(filename, regionDirectory), regionBytes);
    cell.model = `/assets/models/necklace-regions/${filename}`;
    cell.bytes = regionBytes.length;
  }
  regions.push(cell);
}
await writeFile(
  new URL('reference-grid.json', regionDirectory),
  JSON.stringify(
    {
      source: '/assets/necklace.png',
      sourceSize: model.userData.referencePixels,
      construction:
        'Complete ornaments retain shared coordinates across region boundaries. Empty cells contain no fabricated jewellery.',
      regions,
    },
    null,
    2,
  ),
);
let triangles = 0;
model.traverse((object) => {
  if (!object.isMesh) return;
  triangles += (object.geometry.index?.count ?? object.geometry.attributes.position.count) / 3;
  object.geometry.dispose();
  object.material.dispose();
});
console.log(
  JSON.stringify({
    file: fileURLToPath(destination),
    bytes: optimized.byteLength,
    originalBytes,
    triangles,
    populatedRegions: regions.filter((region) => region.model).length,
  }),
);
