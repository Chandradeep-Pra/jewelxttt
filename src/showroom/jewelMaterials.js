import * as THREE from 'three';

// A virtual light tent for macro views. The dark flags between the softboxes give
// polished settings a defined contour even against the warm shop lighting.
const vertexShader = /* glsl */ `
  varying vec3 viewPoint, viewNormal, localPoint, localEye;
  void main(){
    mat4 frame = modelViewMatrix;
    #ifdef USE_INSTANCING
      frame = frame * instanceMatrix;
    #endif
    vec4 pt = frame * vec4(position,1.);
    mat3 inv = inverse(mat3(frame));
    viewPoint = pt.xyz;
    viewNormal = normalize(transpose(inv) * normal);
    localPoint = position;
    localEye = inv * -pt.xyz;
    gl_Position = projectionMatrix * pt;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 viewPoint, viewNormal, localPoint, localEye;
  uniform vec3 pigment;
  float stripe(float d, float w){
    return 1. - smoothstep(w*.68,w,abs(d));
  }
  float studio(vec3 r){
    float side = abs(r.x);
    float key = stripe(r.x+.63,.19)*smoothstep(-.44,.25,r.y);
    float rim = stripe(r.x-.82,.1)+.75*stripe(r.x-.32,.055);
    float ceiling = stripe(r.y-.78,.21);
    float window = stripe(r.z-.89,.077)*stripe(r.y-.02,.39);
    return .05+.53*max(r.y,0.)+.24*side+key*2.3+rim*1.7+ceiling*2.8+
      window*1.6+.72*stripe(r.y+.68,.15)+.32*stripe(r.x+.2,.015);
  }
  void main(){
    vec3 n=normalize(viewNormal), v=normalize(-viewPoint),r=reflect(-v,n);
    float fresnel=pow(1.-abs(dot(n,v)),4.);
    float sun=studio(r);
    vec3 col;
    #if defined(GOLD)
      col=pigment*(.72*sun+.049+.15*max(0.,n.y));
      col+=vec3(1.,.89,.67)*(.29*max(sun-2.47,0.)+fresnel*.24);
      col*=.72+.28*smoothstep(-.5,.3,n.y);
    #elif defined(PEARL)
      col=pigment*(.19+.65*max(0.,dot(n,normalize(vec3(-.4,.73,.62))))+.22*fresnel)
        +vec3(.055,.042,.036)*sun+vec3(.98)*pow(max(dot(r,normalize(vec3(-.6,.69,.44))),0.),29.);
    #elif defined(DROP)
      vec3 inside=refract(-v,n,1./1.59);
      float depth=1.-abs(dot(n,v));
      float caustic=pow(max(0.,dot(inside,normalize(vec3(.24,.21,-1.)))),18.);
      col=pigment*(.065+.17*depth+.88*caustic+.04*sun);
      col+=vec3(.78,.9,.84)*(.2*max(0.,sun-2.48)+.08*fresnel);
    #else
      // Approximate the return from a brilliant cut's pavilion by bouncing the
      // refracted ray off its radial facets, then sampling the studio lighting.
      vec3 ray=refract(-v,n,1./2.15);
      vec3 p=localPoint;
      float flash=0.;
      #ifdef CUT
        vec3 eye=normalize(localEye);
        vec3 facet=normalize(cross(dFdx(localPoint),dFdy(localPoint)));
        vec3 t=refract(-eye,facet,1./2.15);
        vec2 q=p.xy+t.xy*(p.z+.55);
        for(int i=0;i<2;i++){
          float a=floor(atan(q.y,q.x)*2.54648+.5)*.392699;
          vec3 normal=normalize(vec3(cos(a),sin(a),-1.09));
          t=reflect(t,normal);
          q+=t.xy*(.5+.18*length(q));
        }
        flash=studio(normalize(t+.18*ray))*.53+.26*abs(sin(33.*t.z+6.*q.x));
      #else
        vec2 q=localPoint.xy+ray.xy*.12;
        float a=floor(atan(q.y,q.x)*1.91+.5)*.5236;
        vec3 pavilion=normalize(vec3(cos(a),sin(a),-1.12));
        vec3 t=reflect(ray,pavilion);
        flash=studio(normalize(t+.56*n))*.46+.12*abs(sin(44.*q.x+71.*q.y));
      #endif
      float brilliance=.107+.83*flash+.067*sun;
      col=pigment*(1.-exp(-brilliance)) + vec3(.52,.5,.47)*max(0.,sun-2.5)*.43+vec3(.19)*fresnel;
      col+=vec3(.068,.039,.023)*max(0.,pigment.r-.55);
    #endif
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }
`;

export function jewelMaterials() {
  const finish = (type, color) =>
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      defines: { [type]: 1 },
      uniforms: { pigment: { value: new THREE.Color(color) } },
    });
  return {
    gold: finish('GOLD', '#ffa537'),
    recess: finish('GOLD', '#8f4817'),
    pearl: finish('PEARL', '#fff1d4'),
    polki: finish('CUT', '#ffe3ca'),
    ruby: finish('CUT', '#bb0039'),
    leaf: finish('CUT', '#007052'),
    diamond: finish('POLKI', '#ffefdc'),
    drop: finish('DROP', '#008954'),
  };
}
