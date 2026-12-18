import * as THREE from 'three';

// Capture the empty room for the seated shot. Only the jewellery and its stand
// need redrawing during inspection, with the shelves behind the focal plane.
export function counterView(renderer, room) {
  const scene = new THREE.Scene();
  const backdrop = new THREE.WebGLRenderTarget(256, 160);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { room: { value: backdrop.texture }, spread: { value: new THREE.Vector2() } },
      depthTest: false,
      depthWrite: false,
      vertexShader: `
      varying vec2 coords;
      void main(){coords=uv;gl_Position=vec4(position.xy,1.,1.);}
    `,
      fragmentShader: `
      varying vec2 coords;
      uniform sampler2D room;
      uniform vec2 spread;
      void main(){
        vec3 tint=vec3(0.);
        for(int i=0;i<24;i++){
          float a=float(i)*2.4;
          vec2 offset=vec2(cos(a),sin(a))*sqrt(float(i)/24.);
          tint+=texture2D(room,coords+spread*offset).rgb;
        }
        gl_FragColor=vec4(tint/24.*(.56-.45*distance(coords,vec2(.5))),1.);
        #include <colorspace_fragment>
      }
    `,
    }),
  );
  plane.frustumCulled = false;
  plane.renderOrder = -5;
  scene.add(plane);
  let dirty = true;
  return {
    scene,
    invalidate() {
      dirty = true;
    },
    draw(camera, target = null) {
      if (dirty) {
        const w = Math.round(160 * camera.aspect);
        backdrop.setSize(w, 160);
        plane.material.uniforms.spread.value.set(1.9 / w, 1.9 / 160);
        renderer.setRenderTarget(backdrop);
        renderer.render(room, camera);
        dirty = false;
      }
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
    },
    dispose() {
      plane.material.dispose();
      plane.geometry.dispose();
      backdrop.dispose();
    },
  };
}
