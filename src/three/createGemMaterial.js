import * as THREE from 'three';
import {
  MeshBVH,
  MeshBVHUniformStruct,
  shaderStructs,
  shaderIntersectFunction,
} from 'three-mesh-bvh';

// Trace the stone's actual facets, including total internal reflection. This samples a studio
// environment at the exit ray; it is not a path tracer for the surrounding showroom or velvet.
export function createGemMaterial(mesh, environment) {
  const source = mesh.geometry.attributes.position;
  const positions = new Float32Array(source.count * 3);
  for (let i = 0; i < source.count; i++) {
    positions.set([source.getX(i), source.getY(i), source.getZ(i)], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(mesh.geometry.index.clone());
  const bvh = new MeshBVH(geometry, { maxLeafSize: 8 });
  const tree = new MeshBVHUniformStruct();
  tree.updateFrom(bvh);
  const green = mesh.material.name === 'Emerald_Green_Drops';
  const original = mesh.material;
  const material = new THREE.ShaderMaterial({
    name: `${original.name}_Internal_Refraction`,
    uniforms: {
      bvh: { value: tree },
      studio: { value: environment },
      localToWorld: { value: new THREE.Matrix4() },
      worldToLocal: { value: new THREE.Matrix4() },
      cameraWorld: { value: new THREE.Matrix4() },
      cameraDirection: { value: new THREE.Vector3() },
      tint: { value: new THREE.Color(green ? '#00884d' : '#ffffff') },
      indexOfRefraction: { value: green ? 1.57 : 2.2 },
      absorption: { value: green ? 7 : 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 worldPosition;
      varying vec3 worldNormal;
      uniform mat4 cameraWorld;
      void main() {
        worldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
        worldNormal = normalize(mat3(cameraWorld) * normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp isampler2D;
      precision highp usampler2D;
      ${shaderStructs}
      ${shaderIntersectFunction}
      uniform BVH bvh;
      uniform samplerCube studio;
      uniform mat4 localToWorld;
      uniform mat4 worldToLocal;
      uniform vec3 cameraDirection;
      uniform vec3 tint;
      uniform float indexOfRefraction;
      uniform float absorption;
      varying vec3 worldPosition;
      varying vec3 worldNormal;

      vec3 traceInterior(vec3 incoming, vec3 normal, out float travelled) {
        vec3 direction = refract(incoming, normal, 1.0 / indexOfRefraction);
        vec3 origin = (worldToLocal * vec4(worldPosition + direction * 0.0005, 1.0)).xyz;
        direction = normalize(mat3(worldToLocal) * direction);
        travelled = 0.0;
        for (int bounce = 0; bounce < 5; bounce++) {
          uvec4 face = uvec4(0u);
          vec3 hitNormal = vec3(0.0);
          vec3 barycentric = vec3(0.0);
          float side = 1.0;
          float distanceToHit = 0.0;
          if (!bvhIntersectFirstHit(bvh, origin, direction, face, hitNormal, barycentric,
              side, distanceToHit)) break;
          travelled += length(mat3(localToWorld) * (direction * distanceToHit));
          vec3 hit = origin + direction * distanceToHit;
          vec3 exitDirection = refract(direction, hitNormal, indexOfRefraction);
          if (dot(exitDirection, exitDirection) > 0.00001) {
            direction = exitDirection;
            break;
          }
          direction = reflect(direction, hitNormal);
          origin = hit + direction * 0.001;
        }
        return normalize(mat3(localToWorld) * direction);
      }

      void main() {
        vec3 incoming = normalize(cameraDirection);
        // White stones have cut faces. Use each actual triangle's plane rather than
        // interpolated normals, which can send near-critical rays back through the entry face.
        vec3 normal = normalize(cross(dFdx(worldPosition), dFdy(worldPosition)));
        if (dot(incoming, normal) > 0.0) normal = -normal;
        float distanceTravelled;
        vec3 exitRay = traceInterior(incoming, normal, distanceTravelled);
        vec3 lightReturn = textureCube(studio, exitRay).rgb;
        // Beer-Lambert absorption: thicker green drops transmit a deeper emerald colour.
        lightReturn *= pow(tint, vec3(absorption * distanceTravelled));
        float base = pow((indexOfRefraction - 1.0) / (indexOfRefraction + 1.0), 2.0);
        float fresnel = base + (1.0 - base) * pow(1.0 - max(dot(-incoming, normal), 0.0), 5.0);
        vec3 reflection = textureCube(studio, reflect(incoming, normal)).rgb;
        gl_FragColor = vec4(mix(lightReturn, reflection, fresnel), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  mesh.material = material;
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    material.uniforms.localToWorld.value.copy(mesh.matrixWorld);
    material.uniforms.worldToLocal.value.copy(mesh.matrixWorld).invert();
    material.uniforms.cameraWorld.value.copy(camera.matrixWorld);
    camera.getWorldDirection(material.uniforms.cameraDirection.value);
  };
  return {
    material,
    dispose() {
      tree.dispose();
      geometry.dispose();
    },
  };
}
