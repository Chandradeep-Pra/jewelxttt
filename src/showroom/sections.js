import { products } from '../data/catalogue';
// One station per stool, measured in metres from the centre of the floor.
export const stations = [
  { name: 'Rings', x: -1.82, z: 1.55, shapes: ['Torus', 'Octahedron', 'Cube'] },
  { name: 'Bangles', x: 1.82, z: 1.55, shapes: ['Cylinder', 'Torus', 'Sphere'] },
  { name: 'Necklaces', x: -1.82, z: -1.55, shapes: ['Octahedron', 'Sphere', 'Knot'] },
  { name: 'Earrings', x: 1.82, z: -1.55, shapes: ['Cube', 'Knot', 'Cylinder'] },
].map((station) => ({
  ...station,
  product: products.find((p) => p.category === station.name),
  count: station.shapes.length + 1,
}));
