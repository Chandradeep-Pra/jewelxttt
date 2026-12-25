import { seatTransition } from './seatTransition';
import { rackPicker } from './rackPicker';
import { stations } from './sections';
import { counterView } from './counterView';
import * as THREE from 'three';
import { createRoom } from './room';
import { createDisplay, stationMarkers } from './display';

const { clamp } = THREE.MathUtils;

export function visit(
  canvas,
  monogram,
  onFail,
  markers,
  { onFirstFrame, label, travelTo, focusRack, assignments },
) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) throw new Error('WebGL unavailable');
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true });
  const camera = new THREE.PerspectiveCamera(57, 1, 0.035, 32);
  const { scene, dispose, environment, samples } = createRoom(renderer, monogram);
  const picker = rackPicker(canvas, label, samples, assignments);
  let rack = null;
  const rackView = camera.clone();
  const movingView = camera.clone();
  const counter = counterView(renderer, scene);
  const display = createDisplay(counter.scene, environment);
  const positionMarkers = stationMarkers(markers);
  const transition = seatTransition(renderer, scene, counter);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let trip = null;
  // Prepare one design at a time while the visitor is still at the entrance.
  let warmup,
    next = 0;
  function prepareNext() {
    if (trip || sitting || next === stations.length || !window.requestIdleCallback) return;
    warmup = requestIdleCallback(() => {
      if (trip || sitting) return;
      display.prepare(stations[next++].name);
      prepareNext();
    });
  }
  const seated = new THREE.PerspectiveCamera(48, 1, 0.03, 32);
  let sitting = false;
  let firstFrame = true;
  const controller = new AbortController();
  const { signal } = controller;
  let yaw = 0,
    pitch = 0,
    drag = null,
    frame = 0,
    previous = 0;
  const keys = new Set();

  const pressed = (key) => Number(keys.has(key));
  function draw(now) {
    frame = 0;
    if (trip) {
      const { entering, done, isRack } = trip;
      const duration = entering ? 700 : 560;
      // Don't skip the approach after a shader upload or a backgrounded tab.
      if (trip.last !== null) trip.elapsed += Math.min(50, now - trip.last);
      trip.last = now;
      if (trip.elapsed < duration && !reducedMotion.matches) {
        const t = trip.elapsed / duration;
        if (isRack) {
          const blend = THREE.MathUtils.smootherstep(entering ? t : 1 - t, 0, 1);
          movingView.copy(camera);
          movingView.position.lerp(rackView.position, blend);
          movingView.quaternion.slerp(rackView.quaternion, blend);
          movingView.fov = THREE.MathUtils.lerp(camera.fov, rackView.fov, blend);
          movingView.updateProjectionMatrix();
          renderer.render(scene, movingView);
        } else transition.draw(rack ? rackView : camera, seated, entering ? t : 1 - t);
        request();
        return;
      }
      trip = null;
      if (isRack && !entering) rack = null;
      if (!isRack && !entering) seat(null);
      done();
      if (!entering) prepareNext();
    }
    if (sitting) {
      const moving = display.update(now, reducedMotion.matches);
      counter.draw(seated);
      if (moving) request();
      return;
    }
    if (rack) {
      renderer.render(scene, rackView);
      return;
    }
    const dt = Math.min((now - previous) / 1000, 0.06);
    previous = now;
    yaw += (pressed('ArrowLeft') - pressed('ArrowRight')) * dt * 1.56;
    pitch = clamp(pitch + (pressed('ArrowUp') - pressed('ArrowDown')) * dt * 1.08, -1.15, 1.15);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    try {
      renderer.render(scene, camera);
      positionMarkers(camera, canvas.clientWidth, canvas.clientHeight);
    } catch {
      onFail();
      return;
    }
    if (firstFrame) {
      firstFrame = false;
      onFirstFrame();
    }
    if (keys.size) request();
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function stop() {
    picker.hide();
    keys.clear();
    drag = null;
  }
  function reset() {
    stop();
    camera.position.set(0, 1.59, 5.5);
    pitch = -0.025;
    yaw = 0;
    request();
  }
  function frameDisplay(width, height) {
    const side = width >= 540 && width / height >= 1.2;
    seated.clearViewOffset();
    seated.aspect = width / height;
    const minimum = side ? 0.535 : 0.48;
    const halfHeight = side ? 0.445 : 0.556;
    seated.fov = THREE.MathUtils.radToDeg(
      2 * Math.atan(Math.max(halfHeight, minimum / seated.aspect)),
    );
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
    transition.invalidate();
  }
  let lastWidth, lastHeight;
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(2400000 / (width * height)));
    if (width === lastWidth && height === lastHeight && renderer.getPixelRatio() === ratio) return;
    lastWidth = width;
    lastHeight = height;
    renderer.setDrawingBufferSize(width, height, ratio);
    camera.aspect = width / height;
    camera.fov = clamp(105 - 26 * camera.aspect, 49, 93);
    camera.updateProjectionMatrix();
    rackView.aspect = camera.aspect;
    rackView.fov = THREE.MathUtils.radToDeg(
      2 * Math.atan(Math.max(1.27, 1.02 / camera.aspect) / 2.18),
    );
    rackView.updateProjectionMatrix();
    picker.hide();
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
        trip ||
        rack ||
        sitting ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        !/^Arrow(Up|Down|Left|Right)$/.test(e.code)
      )
        return;
      e.preventDefault();
      picker.hide();
      keys.add(e.code);
      request();
    },
    { signal },
  );
  window.addEventListener('keyup', (e) => keys.delete(e.code), { signal });
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (trip || drag || e.button !== 0) return;
      picker.hide();
      canvas.setPointerCapture(e.pointerId);
      drag = {
        x: e.clientX,
        y: e.clientY,
        id: e.pointerId,
        moved: false,
        sample: sitting ? null : picker.pick(e, rack ? rackView : camera, rack),
      };
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!drag && !trip && !sitting && e.pointerType !== 'touch') {
        picker.hover(e, rack ? rackView : camera, rack);
        return;
      }
      if (drag?.id !== e.pointerId) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
      drag.moved = true;
      const speed = 2.45 / Math.max(400, canvas.clientHeight);
      if (sitting) {
        display.rotate((e.clientX - drag.x) * speed * 2.4);
        drag.x = e.clientX;
        request();
        return;
      }
      if (rack) return;
      yaw += (e.clientX - drag.x) * speed;
      pitch = clamp(pitch + (e.clientY - drag.y) * speed, -1.15, 1.15);
      drag.x = e.clientX;
      drag.y = e.clientY;
      request();
    },
    { signal },
  );
  canvas.addEventListener('pointerleave', picker.hide, { signal });
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (drag?.id !== e.pointerId) return;
      const { sample, moved } = drag;
      drag = null;
      if (
        !sample ||
        moved ||
        trip ||
        sitting ||
        sample !== picker.pick(e, rack ? rackView : camera, rack)
      )
        return;
      if (sample.rack && !rack) focusRack(sample.rack);
      else travelTo(picker.stationFor(sample));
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
  function seat(station) {
    stop();
    sitting = Boolean(station);
    display.show(station);
    if (station) {
      counter.invalidate();
      seated.position.set(station.x, 1.49, station.z);
      seated.lookAt(Math.sign(station.x) * 2.86, 1.465, station.z);
    }
    request();
  }
  reset();
  resize();
  return {
    reset,
    prepareNext,
    focusRack(nextRack, done) {
      if (trip || sitting) return;
      stop();
      if (warmup !== undefined) cancelIdleCallback(warmup);
      if (nextRack) {
        rack = nextRack;
        rackView.position.set(rack.side * 2.85, 2.06, rack.z);
        rackView.lookAt(rack.side * 5.5, 2.06, rack.z);
      }
      trip = { entering: Boolean(nextRack), isRack: true, done, last: null, elapsed: 0 };
      request();
    },
    slide(by) {
      if (!sitting || trip) return;
      display.slide(by);
      request();
    },
    travel(station, done) {
      if (trip) return;
      stop();
      if (warmup !== undefined) cancelIdleCallback(warmup);
      if (station) seat(rack ? { ...station, x: rack.side * 1.82, z: rack.z } : station);
      transition.invalidate();
      trip = { entering: Boolean(station), done, last: null, elapsed: 0 };
      request();
    },
    rotate(by) {
      if (sitting && !trip) {
        display.rotate(by);
        request();
      }
    },
    dispose() {
      picker.hide();
      if (warmup !== undefined) cancelIdleCallback(warmup);
      transition.dispose();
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
