import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createDisplayBust } from './createDisplayBust.js';
import { createGemMaterial } from './createGemMaterial.js';

const MODEL_URL = '/assets/models/rajwada-marwari-necklace.glb?v=10';

export function createNecklaceViewer(container, { onReady, onError, onInteraction }) {
  let disposed = false;
  let frame = 0;
  let model;
  let active = false;
  let ready = false;
  let autoRotate = false;
  let hovered = false;
  let lastTime = 0;
  let lightMode = 'warm';
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const gemResources = [];
  const abort = new AbortController();
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    // This on-demand viewer retains its last frame while idle and during browser captures.
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor('#15251e', 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute(
    'aria-label',
    'Interactive Marwari necklace. Drag to rotate, pinch or scroll to zoom. Use arrow keys to rotate, plus and minus to zoom, and Home to reset.',
  );
  renderer.domElement.setAttribute('aria-describedby', 'model-interaction-help');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  // Transmission can only refract the WebGL scene, not a CSS background behind an alpha canvas.
  scene.background = new THREE.Color('#e9e0d2');
  // A square 12.54-unit reference frame maps the 1254px source at 100px per model unit.
  const camera = new THREE.OrthographicCamera(-6.27, 6.27, 6.27, -6.27, 0.1, 120);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.09;
  controls.enablePan = false;
  controls.rotateSpeed = 0.65;
  controls.zoomSpeed = 0.7;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = Math.PI - 0.12;
  controls.minZoom = 0.65;
  controls.maxZoom = 4;
  controls.addEventListener('start', interaction);
  controls.addEventListener('change', requestRender);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = new THREE.Scene();
  studio.background = new THREE.Color('#292c29');
  const cardGeometry = new THREE.PlaneGeometry(1, 1);
  const cardMaterials = [];
  const cards = [
    { position: [-5, 2, 3], size: [1.3, 8], power: 9 },
    { position: [5, 1, 2], size: [2.5, 7], power: 5 },
    { position: [0, 7, 1], size: [8, 3], power: 4 },
    { position: [1, 1, 7], size: [0.45, 5], power: 12 },
    { position: [-2, -5, 2], size: [5, 2], power: 1.2 },
  ];
  // A jewellery light tent: broad panels soften metal, narrow strips reveal gemstone facets.
  for (const { position, size, power } of cards) {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(power, power * 0.98, power * 0.94),
      side: THREE.DoubleSide,
    });
    cardMaterials.push(material);
    const card = new THREE.Mesh(cardGeometry, material);
    card.position.set(...position);
    card.scale.set(...size, 1);
    card.lookAt(0, 0, 0);
    studio.add(card);
  }
  const environment = pmrem.fromScene(studio, 0.015);
  // The clear stones see a brighter diffuse enclosure; metal retains dark reflection contrast.
  studio.background = new THREE.Color('#949b97');
  const gemEnvironment = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
  const capture = new THREE.CubeCamera(0.1, 100, gemEnvironment);
  capture.update(renderer, studio);
  cardGeometry.dispose();
  cardMaterials.forEach((material) => material.dispose());
  pmrem.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = 1;

  const key = new THREE.SpotLight('#fff0d5', 160, 0, 0.6, 0.7, 2);
  key.position.set(4, 7, 7);
  key.castShadow = true;
  // The model and light stay fixed during camera orbit. Reuse their depth map until
  // geometry/visibility changes, rather than drawing the dense gold again on every frame.
  key.shadow.autoUpdate = false;
  key.shadow.needsUpdate = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.035;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#f7f6ed', 0.8);
  fill.position.set(-5, 2, 5);
  scene.add(fill);
  const rim = new THREE.DirectionalLight('#f3debb', 1.5);
  rim.position.set(1, 5, -4);
  scene.add(rim);
  // A gentle neutral jewellery light adds glints to the green drops without lifting the velvet.
  const emeraldFill = new THREE.DirectionalLight('#f0fff6', 5);
  emeraldFill.position.set(-3, 1, 5);
  emeraldFill.layers.set(1);
  scene.add(emeraldFill);

  const groundGeometry = new THREE.PlaneGeometry(80, 80);
  const groundMaterial = new THREE.ShadowMaterial({ color: '#000000', opacity: 0.25 });
  const ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  geometries.add(groundGeometry);
  materials.add(groundMaterial);

  const center = new THREE.Vector3();
  let fitDistance = 18;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const interactionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function interaction() {
    if (autoRotate) {
      autoRotate = false;
    }
    onInteraction?.();
    requestRender();
  }

  function reset(view = 'front') {
    if (!ready) return;
    controls.target.set(0, 0, 0);
    const direction = view === 'back' ? -1 : 1;
    camera.position.set(0, 0, fitDistance * direction);
    if (view === 'side') camera.position.set(fitDistance, 0, 0);
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    controls.minDistance = fitDistance * 0.28;
    controls.maxDistance = fitDistance * 1.7;
    controls.update();
    requestRender();
  }

  function resize() {
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height) return;
    const aspect = width / height;
    const halfHeight = 6.27 / Math.min(aspect, 1);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    requestRender();
  }

  function requestRender() {
    if (disposed || frame || document.hidden || !active) return;
    frame = requestAnimationFrame(render);
  }

  function render(time) {
    frame = 0;
    if (disposed || document.hidden || !active) return;
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    if (autoRotate && ready && !interactionQuery.matches) {
      const offset = camera.position.clone().sub(controls.target);
      offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, delta * 0.18);
      camera.position.copy(controls.target).add(offset);
    }
    const desired = (lightMode === 'warm' ? 160 : 140) * (hovered ? 1.35 : 1);
    key.intensity = THREE.MathUtils.lerp(
      key.intensity,
      desired,
      interactionQuery.matches ? 1 : 0.12,
    );
    const changed = controls.update(delta);
    renderer.render(scene, camera);
    container.dataset.rendered = ready ? 'true' : 'loading';
    if (autoRotate || changed || Math.abs(key.intensity - desired) > 0.1) requestRender();
  }

  function zoom(direction) {
    interaction();
    camera.zoom = THREE.MathUtils.clamp(
      camera.zoom * (direction > 0 ? 1.2 : 1 / 1.2),
      controls.minZoom,
      controls.maxZoom,
    );
    camera.updateProjectionMatrix();
    controls.update();
    requestRender();
  }

  function rotate(direction) {
    interaction();
    const offset = camera.position.clone().sub(controls.target);
    offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, (direction * Math.PI) / 12);
    camera.position.copy(controls.target).add(offset);
    controls.update();
    requestRender();
  }

  function keydown(event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      rotate(event.key === 'ArrowLeft' ? -1 : 1);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      interaction();
      const offset = camera.position.clone().sub(controls.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      spherical.phi = THREE.MathUtils.clamp(
        spherical.phi + (event.key === 'ArrowUp' ? -0.12 : 0.12),
        0.12,
        Math.PI - 0.12,
      );
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));
      controls.update();
      requestRender();
    } else if (['+', '=', '-', '_'].includes(event.key)) {
      event.preventDefault();
      zoom(event.key === '+' || event.key === '=' ? 1 : -1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      interaction();
      reset();
    }
  }

  function pointermove(event) {
    if (event.pointerType !== 'mouse' || !model) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObject(model, true).length > 0;
    if (hovered !== hit) {
      hovered = hit;
      renderer.domElement.style.cursor = hit ? 'grab' : 'default';
      requestRender();
    }
  }

  const signal = abort.signal;
  renderer.domElement.addEventListener('keydown', keydown, { signal });
  renderer.domElement.addEventListener('pointermove', pointermove, { signal });
  renderer.domElement.addEventListener(
    'pointerleave',
    () => {
      hovered = false;
      requestRender();
    },
    { signal },
  );
  renderer.domElement.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      onError?.('The 3D graphics session was interrupted. Reload the viewer to try again.');
    },
    { signal },
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      lastTime = 0;
      requestRender();
    },
    { signal },
  );
  const motionChange = () => {
    if (interactionQuery.matches) {
      autoRotate = false;
      onInteraction?.();
    }
    requestRender();
  };
  interactionQuery.addEventListener('change', motionChange);
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  const intersection = new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    lastTime = 0;
    requestRender();
  });
  intersection.observe(container);
  resize();

  const collectResources = (object) =>
    object.traverse((child) => {
      if (!child.isMesh) return;
      geometries.add(child.geometry);
      for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
        materials.add(material);
        Object.values(material).forEach((value) => {
          if (value?.isTexture) textures.add(value);
        });
      }
    });
  const bust = createDisplayBust();
  collectResources(bust);
  scene.add(bust);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader
    .loadAsync(MODEL_URL)
    .then((gltf) => {
      if (disposed) {
        gltf.scene.traverse((child) => {
          if (child.isMesh) {
            child.geometry.dispose();
            (Array.isArray(child.material) ? child.material : [child.material]).forEach(
              (material) => material.dispose(),
            );
          }
        });
        return;
      }
      model = gltf.scene;
      const configuredEmeraldMaterials = new Set();
      model.traverse((child) => {
        if (child.isMesh) {
          const isGem = child.material.transmission > 0;
          if (child.material.name === 'White_Polki_Style_Stones') {
            materials.add(child.material);
            gemResources.push(createGemMaterial(child, gemEnvironment.texture));
          } else if (isGem) {
            child.layers.enable(1);
            if (!configuredEmeraldMaterials.has(child.material)) {
              configuredEmeraldMaterials.add(child.material);
              child.material.envMapIntensity = 3;
              child.material.roughness = 0.045;
              child.material.attenuationDistance *= 2;
              // A small diffuse contribution models light scattered by inclusions; retain
              // predominantly clear transmission, with no emissive/self-lit gemstone effect.
              child.material.transmission = 0.96;
              child.material.color.set('#b2f5d0');
            }
          }
          child.castShadow = !isGem;
          child.receiveShadow = true;
        }
      });
      collectResources(model);
      scene.add(model);
      const box = new THREE.Box3().setFromObject(model);
      box.getCenter(center);
      ground.position.y = box.min.y - 0.4;
      key.target.position.copy(center);
      key.shadow.needsUpdate = true;
      resize();
      ready = true;
      reset();
      container.dataset.modelLoaded = 'true';
      onReady?.();
    })
    .catch(() => {
      if (!disposed)
        onError?.('The necklace model could not load. Reload the viewer to try again.');
    });

  return {
    zoom,
    rotate,
    reset,
    setBustVisible(value) {
      bust.visible = value;
      key.shadow.needsUpdate = true;
      requestRender();
    },
    setAutoRotate(value) {
      autoRotate = value && !interactionQuery.matches;
      requestRender();
      return autoRotate;
    },
    setLighting(value) {
      lightMode = value;
      key.color.set(value === 'warm' ? '#fff0d5' : '#ffffff');
      rim.color.set(value === 'warm' ? '#f3debb' : '#e8f1ff');
      requestRender();
    },
    dispose() {
      disposed = true;
      abort.abort();
      cancelAnimationFrame(frame);
      observer.disconnect();
      intersection.disconnect();
      interactionQuery.removeEventListener('change', motionChange);
      controls.dispose();
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      textures.forEach((texture) => texture.dispose());
      gemResources.forEach((resource) => resource.dispose());
      environment.dispose();
      gemEnvironment.dispose();
      key.shadow.map?.dispose();
      key.shadow.mapPass?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
