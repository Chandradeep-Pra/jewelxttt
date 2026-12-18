import * as THREE from 'three';

const { lerp, smootherstep } = THREE.MathUtils;

// Move through the real room. Cache the expensive close-up once per trip so the
// thousands of small stones don't have to be drawn on every frame of the turn.
export function seatTransition(renderer, room, counter) {
  const camera = new THREE.PerspectiveCamera();
  const moving = new THREE.WebGLRenderTarget(1, 1);
  const closeup = new THREE.WebGLRenderTarget(1, 1);
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: {
        moving: { value: moving.texture },
        closeup: { value: closeup.texture },
        focus: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader: `
        varying vec2 coords;
        void main(){ coords=uv; gl_Position=vec4(position.xy,0.,1.); }
      `,
      fragmentShader: `
        varying vec2 coords;
        uniform sampler2D moving,closeup;
        uniform float focus;
        void main(){
          gl_FragColor=vec4(mix(texture2D(moving,coords).rgb, texture2D(closeup,coords).rgb,focus),1.);
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  quad.frustumCulled = false;
  const size = new THREE.Vector2();
  let dirty = true;

  function prepare(seated) {
    renderer.getDrawingBufferSize(size);
    const scale = Math.min(1, Math.sqrt(850000 / (size.x * size.y)));
    moving.setSize(Math.round(size.x * scale), Math.round(size.y * scale));
    closeup.setSize(size.x, size.y);
    counter.draw(seated, closeup);
    dirty = false;
  }

  function draw(start, seated, t) {
    if (dirty) prepare(seated);
    // Approach down the aisle before turning to face the selected counter.
    const advance = smootherstep(t, 0, 0.88);
    const turn = smootherstep(t, 0.04, 0.94);
    const settle = smootherstep(t, 0.26, 0.94);
    camera.copy(start);
    camera.position.lerp(seated.position, advance);
    camera.position.x = lerp(start.position.x, seated.position.x, smootherstep(t, 0.12, 0.9));
    camera.position.y = lerp(start.position.y, seated.position.y, settle);
    camera.quaternion.slerp(seated.quaternion, turn);
    camera.fov = lerp(start.fov, seated.fov, settle);
    const view = seated.view;
    if (view?.enabled) {
      camera.setViewOffset(
        view.fullWidth,
        view.fullHeight,
        view.offsetX * settle,
        view.offsetY * settle,
        view.width,
        view.height,
      );
    } else camera.updateProjectionMatrix();
    renderer.setRenderTarget(moving);
    renderer.render(room, camera);
    renderer.setRenderTarget(null);
    quad.material.uniforms.focus.value = smootherstep(t, 0.73, 1);
    renderer.render(quad, camera);
  }

  return {
    draw,
    invalidate() {
      dirty = true;
    },
    dispose() {
      moving.dispose();
      closeup.dispose();
      quad.geometry.dispose();
      quad.material.dispose();
    },
  };
}
