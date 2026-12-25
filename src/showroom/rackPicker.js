import * as THREE from 'three';
import { stations } from './sections';

// Test simple display volumes, not every bead. Cases and cabinet glass are transparent.
export function rackPicker(canvas, label, samples, assignments) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const point = new THREE.Vector3();
  const stationByName = new Map(stations.map((station) => [station.name, station]));

  function pick(event, camera, rack) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      (2 * (event.clientX - rect.left)) / rect.width - 1,
      1 - (2 * (event.clientY - rect.top)) / rect.height,
    );
    raycaster.setFromCamera(pointer, camera);
    let closest = null,
      distance = Infinity;
    for (const sample of samples) {
      if (rack && (sample.rack !== rack || !sample.category)) continue;
      if (!raycaster.ray.intersectBox(sample.bounds, point)) continue;
      const d = point.distanceToSquared(camera.position);
      if (d < distance) {
        distance = d;
        closest = sample;
      }
    }
    return closest;
  }

  function hide() {
    label.hidden = true;
    canvas.classList.remove('has-sample');
  }

  function hover(event, camera, rack) {
    const sample = pick(event, camera, rack);
    if (!sample) return hide();
    const station = stationByName.get(sample.category);
    const text =
      (assignments
        ? (assignments[sample.category]?.name ?? sample.category)
        : station?.product.name) ?? 'View jewellery rack';
    if (label.textContent !== text) label.textContent = text;
    label.hidden = false;
    canvas.classList.add('has-sample');
    const left = THREE.MathUtils.clamp(
      event.clientX - label.offsetWidth / 2,
      8,
      canvas.clientWidth - label.offsetWidth - 8,
    );
    const top = event.clientY < 64 ? event.clientY + 18 : event.clientY - label.offsetHeight - 15;
    label.style.transform = 'translate3d(' + Math.round(left) + 'px,' + Math.round(top) + 'px,0)';
  }
  return { pick, hover, hide, stationFor: (sample) => stationByName.get(sample.category) };
}
