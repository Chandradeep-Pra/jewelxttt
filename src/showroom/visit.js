import { counterView } from './counterView';
import * as THREE from 'three';
import { createRoom } from './room';
import { createDisplay, stationMarkers } from './display';

const { clamp } = THREE.MathUtils;

function accessible(x, z) {
  const a = Math.abs(x),
    b = Math.abs(z);
  if (a > 4.56 || b > 5.78 || (z < -4.02 && a < 2.29)) return false;
  if (a > 2.02 && a < 3.69 && b < 3.44) return false;
  if (Math.hypot(a - 1.82, b - 1.55) < 0.56) return false;
  return Math.hypot(a - 3.48, b - 4.82) > 0.68;
}

export function visit(canvas, lotus, onFail, markers) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) throw new Error('WebGL unavailable');
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true });
  const camera = new THREE.PerspectiveCamera(57, 1, 0.035, 32);
  const { scene, dispose, environment } = createRoom(renderer, lotus);
  const counter = counterView(renderer, scene);
  const display = createDisplay(counter.scene, environment);
  const positionMarkers = stationMarkers(markers);
  const seated = new THREE.PerspectiveCamera(48, 1, 0.03, 32);
  let sitting = false;
  let inspecting = false;
  const controller = new AbortController();
  const { signal } = controller;
  let yaw = 0,
    pitch = 0,
    drag = null,
    frame = 0,
    previous = 0,
    stickX = 0,
    stickY = 0;
  const keys = new Set();
  const position = camera.position;
  const pressed = (key) => Number(keys.has(key));
  function draw(now) {
    frame = 0;
    if (sitting) {
      counter.draw(seated);
      return;
    }
    const dt = Math.min((now - previous) / 1000, 0.06);
    previous = now;
    yaw += (pressed('ArrowLeft') - pressed('ArrowRight')) * dt * 1.56;
    pitch = clamp(pitch + (pressed('ArrowUp') - pressed('ArrowDown')) * dt * 1.08, -1.15, 1.15);
    const forward = pressed('KeyW') - pressed('KeyS') - stickY;
    const right = pressed('KeyD') - pressed('KeyA') + stickX;
    const distance = (dt * 2.2) / Math.max(1, Math.hypot(forward, right));
    const x = position.x + (right * Math.cos(yaw) - forward * Math.sin(yaw)) * distance;
    const z = position.z - (forward * Math.cos(yaw) + right * Math.sin(yaw)) * distance;
    if (accessible(x, position.z)) position.x = x;
    if (accessible(position.x, z)) position.z = z;
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    renderer.render(scene, camera);
    positionMarkers(camera, canvas.clientWidth, canvas.clientHeight);
    if (keys.size || stickX || stickY) request();
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function stop() {
    keys.clear();
    stickX = stickY = 0;
    drag = null;
  }
  function reset() {
    stop();
    position.set(0, 1.59, 5.5);
    pitch = -0.025;
    yaw = 0;
    request();
  }
  function frameDisplay(width, height) {
    const side = width >= 540 && width / height >= 1.2;
    seated.clearViewOffset();
    seated.aspect = width / height;
    const minimum = inspecting ? (side ? 0.535 : 0.48) : 0.43;
    const halfHeight = inspecting && !side ? 0.556 : 0.445;
    seated.fov = THREE.MathUtils.radToDeg(
      2 * Math.atan(Math.max(halfHeight, minimum / seated.aspect)),
    );
    if (inspecting)
      seated.setViewOffset(
        width,
        height,
        side ? width * 0.14 : 0,
        side ? 0 : height * 0.1,
        width,
        height,
      );
    seated.updateProjectionMatrix();
    counter.invalidate();
  }
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2400000 / (width * height))));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = clamp(105 - 26 * camera.aspect, 49, 93);
    camera.updateProjectionMatrix();
    frameDisplay(width, height);
    request();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  window.addEventListener('blur', stop, { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        sitting ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        !/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)
      )
        return;
      e.preventDefault();
      keys.add(e.code);
      request();
    },
    { signal },
  );
  window.addEventListener('keyup', (e) => keys.delete(e.code), { signal });
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if ((sitting && !inspecting) || drag || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (drag?.id !== e.pointerId) return;
      const speed = 2.45 / Math.max(400, canvas.clientHeight);
      if (inspecting) {
        display.rotate((e.clientX - drag.x) * speed * 2.4);
        drag.x = e.clientX;
        request();
        return;
      }
      yaw += (e.clientX - drag.x) * speed;
      pitch = clamp(pitch + (e.clientY - drag.y) * speed, -1.15, 1.15);
      drag.x = e.clientX;
      drag.y = e.clientY;
      request();
    },
    { signal },
  );
  canvas.addEventListener(
    'lostpointercapture',
    (e) => {
      if (drag?.id === e.pointerId) drag = null;
    },
    { signal },
  );
  canvas.addEventListener('webglcontextlost', onFail, { signal });
  reset();
  resize();
  return {
    reset,
    seat(station, index) {
      stop();
      sitting = Boolean(station);
      inspecting = sitting && index === 0;
      display.show(station, index);
      if (station) {
        frameDisplay(canvas.clientWidth, canvas.clientHeight);
        seated.position.set(station.x, 1.49, station.z);
        seated.lookAt(Math.sign(station.x) * 2.86, 1.465, station.z);
      }
      request();
    },
    rotate(by) {
      if (inspecting) {
        display.rotate(by);
        request();
      }
    },
    move(x, y) {
      stickX = x;
      stickY = y;
      request();
    },
    dispose() {
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      display.dispose();
      counter.dispose();
      dispose();
      renderer.dispose();
    },
  };
}
