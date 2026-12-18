import { makeDesign } from './designs';
import { jewelMaterials } from './jewelMaterials';
import * as THREE from 'three';
import { stations } from './sections';

// Keep the section and seating invitation together as the camera moves.
export function stationMarkers(elements) {
  const anchors = stations.map(({ x, z }, i) => ({
    world: new THREE.Vector3(x, 0.81, z),
    screen: new THREE.Vector3(),
    element: elements[i],
  }));
  return (camera, width, height) => {
    const compact = width <= 710 || height <= 540;
    const size = compact ? 44 : 52;
    const invitation = width <= 460 ? 76 : compact ? 106 : 120;
    const length = compact ? Math.min(210, width / 2 - 12) : 250;
    const placed = [];
    const margin = compact ? 6 : 14;
    for (const item of anchors) {
      item.screen.copy(item.world).project(camera);
    }
    const direction = height <= 540 ? -1 : 1;
    const order = [...anchors].sort((a, b) => direction * (b.screen.y - a.screen.y));
    for (const { screen, world, element } of order) {
      const { x, y, z } = screen;
      const visible = z > 0 && z < 1 && Math.abs(x) < 1 + size / width && Math.abs(y) < 1;
      element.hidden = !visible;
      if (!visible) continue;
      const anchorX = ((1 + x) * width) / 2;
      const anchorY = ((1 - y) * height) / 2;
      // Turn the label inward at the edges to keep the invitation over the stool.
      const left = anchorX < width / 2;
      const flip = Math.min(anchorX, width - anchorX) < length / 2 && world.z > 0;
      const labelFirst = left !== flip;
      element.classList.toggle('reverse', !labelFirst);
      const x0 = THREE.MathUtils.clamp(
        anchorX - (labelFirst ? length - invitation / 2 : invitation / 2),
        margin,
        width - length - margin,
      );
      const bottom = height - (height <= 540 ? 75 : 94);
      let y0 = THREE.MathUtils.clamp(anchorY - size / 2, margin, bottom - size);
      for (const other of placed) {
        if (Math.abs(other.x - x0) < length + 5 && Math.abs(other.y - y0) < size + 9)
          y0 = other.y + direction * (size + 9);
      }
      if (y0 + size > bottom || y0 < margin) {
        element.hidden = true;
        continue;
      }
      placed.push({ x: x0, y: y0 });
      element.style.width = length + 'px';
      element.style.setProperty('--invitation-width', invitation + 'px');
      element.style.transform = `translate3d(${Math.round(x0)}px,${Math.round(y0)}px,0)`;
    }
  };
}

export function createDisplay(scene, environment) {
  const group = new THREE.Group();
  const jewels = jewelMaterials();
  const designs = new Map();
  const carousel = new THREE.Group();
  group.add(carousel);
  function prepare(category) {
    if (!designs.has(category)) {
      const design = makeDesign(category, jewels);
      const [size, tilt, yaw] = {
        Rings: [0.386, -0.35, -0.49],
        Bangles: [0.54, 0.32, 0.2],
        Necklaces: [0.55, -0.04, 0],
        Earrings: [0.49, 0, 0.024],
      }[category];
      const frame = new THREE.Group();
      frame.add(design);
      design.rotation.set(tilt, yaw, 0, 'YXZ');
      design.updateMatrixWorld();
      // Compute bounds after turning the individual parts. Rotating one large
      // bounding box leaves tilted pieces suspended above the plinth.
      const bounds = new THREE.Box3(),
        vertex = new THREE.Vector3(),
        matrix = new THREE.Matrix4();
      for (const part of design.children) {
        const points = part.geometry.attributes.position;
        for (let instance = 0; instance < part.count; instance++) {
          part.getMatrixAt(instance, matrix);
          matrix.premultiply(part.matrixWorld);
          for (let i = 0; i < points.count; i++)
            bounds.expandByPoint(vertex.fromBufferAttribute(points, i).applyMatrix4(matrix));
        }
      }
      const centre = bounds.getCenter(new THREE.Vector3());
      design.position.set(-centre.x, -bounds.min.y, -centre.z);
      frame.scale.setScalar(size / (bounds.max.x - bounds.min.x));
      designs.set(category, frame);
    }
  }
  const metal = new THREE.MeshStandardMaterial({
    color: 0xffda5e,
    metalness: 0.85,
    roughness: 0.18,
    envMap: environment,
    envMapIntensity: 1.4,
  });
  const emerald = new THREE.MeshStandardMaterial({
    color: 0x078961,
    metalness: 0.38,
    roughness: 0.15,
    envMap: environment,
    envMapIntensity: 1.6,
    flatShading: true,
  });
  const cushion = new THREE.MeshStandardMaterial({ color: 0x09332c, roughness: 1 });
  const shade = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 point;
      void main(){
        point=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 point;
      void main(){
        float radius=dot(point,point);
        gl_FragColor=vec4(.003,.008,.005,.58*exp(-radius*18.)+.39*exp(-radius*160.));
      }`,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.33), shade);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.001;
  const shapes = {
    Torus: new THREE.TorusGeometry(0.166, 0.045, 40, 80),
    Octahedron: new THREE.OctahedronGeometry(0.236),
    Cube: new THREE.BoxGeometry(0.283, 0.283, 0.283),
    Cylinder: new THREE.CylinderGeometry(0.16, 0.16, 0.32, 40),
    Sphere: new THREE.SphereGeometry(0.195, 48, 32),
    Knot: new THREE.TorusKnotGeometry(0.123, 0.038, 120, 16),
  };
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.015, 80), metal);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.318, 0.075, 80), cushion);
  foot.position.y = 0.008;
  pad.position.y = 0.052;
  const key = new THREE.DirectionalLight(0xfff3da, 3.1);
  key.position.set(-2, 4, 2);
  const fill = new THREE.HemisphereLight(0xfff5e8, 0xc28956, 1.2);
  group.add(foot, pad, key, fill);
  group.visible = false;
  scene.add(group);

  function placeholder(shape) {
    const material = ['Octahedron', 'Cube', 'Knot'].includes(shape) ? emerald : metal;
    const piece = new THREE.Mesh(shapes[shape], material);
    piece.rotation.set(0.13, shape === 'Torus' ? 0.37 : 0.6, shape === 'Cylinder' ? 0.42 : 0.09);
    piece.updateMatrix();
    const points = piece.geometry.attributes.position;
    const vertex = new THREE.Vector3();
    let lowest = Infinity;
    for (let i = 0; i < points.count; i++) {
      lowest = Math.min(lowest, vertex.fromBufferAttribute(points, i).applyMatrix4(piece.matrix).y);
    }
    piece.position.y = -lowest;
    return piece;
  }

  // Only the pieces travel. The plinth, room, lighting and perspective stay fixed.
  let position = 0;
  let target = 0;
  let slide = null;
  function arrange() {
    const count = carousel.children.length;
    for (const [i, slot] of carousel.children.entries()) {
      const offset = THREE.MathUtils.euclideanModulo(i - position + count / 2, count) - count / 2;
      const distance = Math.abs(offset);
      slot.visible = distance < 1;
      if (!slot.visible) continue;
      // Recede along a shallow arc as the other piece reaches the centre.
      slot.position.set(offset * 0.54, 0.09, -0.18 * distance * distance);
      slot.scale.setScalar(1 - THREE.MathUtils.smootherstep(distance, 0.08, 1));
    }
  }

  return {
    prepare,
    show(station) {
      carousel.clear();
      position = target = 0;
      slide = null;
      group.visible = Boolean(station);
      if (!station) return;
      group.position.set(Math.sign(station.x) * 2.86, 1.165, station.z);
      group.rotation.y = (-Math.sign(station.x) * Math.PI) / 2;
      prepare(station.name);
      const pieces = [designs.get(station.name), ...station.shapes.map(placeholder)];
      for (const piece of pieces) {
        const slot = new THREE.Group();
        const pivot = new THREE.Group();
        pivot.add(piece);
        slot.add(pivot, shadow.clone());
        carousel.add(slot);
      }
      arrange();
    },
    slide(by) {
      target += by;
      slide = { from: position, start: null };
    },
    update(now, reducedMotion) {
      if (!slide) return false;
      slide.start ??= now;
      const progress = reducedMotion ? 1 : THREE.MathUtils.smootherstep(now - slide.start, 0, 400);
      position = THREE.MathUtils.lerp(slide.from, target, progress);
      if (progress === 1) {
        target = position = THREE.MathUtils.euclideanModulo(target, carousel.children.length);
        slide = null;
      }
      arrange();
      return Boolean(slide);
    },
    rotate(angle) {
      const index = THREE.MathUtils.euclideanModulo(target, carousel.children.length);
      carousel.children[index].children[0].rotation.y += angle;
    },
    dispose() {
      scene.remove(group);
      const geometries = new Set();
      for (const design of designs.values())
        design.traverse((obj) => {
          if (!obj.isMesh) return;
          geometries.add(obj.geometry);
          obj.dispose();
        });
      for (const geometry of geometries) geometry.dispose();
      for (const material of Object.values(jewels)) material.dispose();
      for (const item of [
        ...Object.values(shapes),
        foot.geometry,
        pad.geometry,
        shadow.geometry,
        shade,
        metal,
        emerald,
        cushion,
      ])
        item.dispose();
    },
  };
}
