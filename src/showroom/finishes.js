import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

// One repeatable noise field for the grain, stone veins and variation in the polish.
function noiseMap() {
  const size = 256;
  const pixels = new Uint8Array(size * size);
  let seed = 7;
  for (let i = 0; i < pixels.length; i++) {
    seed = (seed * 16807) % 2147483647;
    pixels[i] = seed % 256;
  }
  const map = new THREE.DataTexture(pixels, size, size, THREE.RedFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

const stone = /* glsl */ `
  uniform sampler2D grain;
  float noise(vec2 uv) { return texture2D(grain,uv / 256.).r - .5; }
  float cloud(vec2 p) {
    return noise(p) + .5*noise(p*2.1) + .25*noise(p*4.3) + .125*noise(p*9.1)
      + .062*noise(p*18.5) + .03*noise(p*38.);
  }
  float veins(vec2 p) {
    p.x += p.y*.65;
    float a = cloud(p*1.8);
    float b = cloud(p*.8+a*.22);
    float vein = abs(b+.25*a);
    return a*.18 + b*.26 - .26*exp(-vein*35.) - .36*exp(-vein*160.);
  }
  float bell(float x) {return exp(-x*x);}
`;

// Keep material IDs in sync with the batched room shader.
export const finish = {
  matte: 0,
  brass: 1,
  timber: 2,
  stone: 3,
  light: 4,
  velvet: 5,
  crystal: 6,
  ceiling: 7,
  fluted: 8,
  leaf: 9,
};

export function createFinishes() {
  const grain = noiseMap();
  const room = new THREE.ShaderMaterial({
    uniforms: {
      grain: { value: grain },
      environment: { value: null },
      reflections: { value: false },
    },
    vertexShader: /* glsl */ `
      attribute vec4 surface;
      varying vec4 style;
      varying vec3 p,n;
      varying vec2 local;
      void main(){
        style=surface;
        local=uv;
        p=(instanceMatrix*vec4(position,1.)).xyz;
        n=normalize(transpose(inverse(mat3(instanceMatrix)))*normal);
        gl_Position = projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec4 style;
      varying vec3 p,n;
      varying vec2 local;
      uniform samplerCube environment;
      uniform bool reflections;
      ${stone}
      void main(){
        vec3 N=normalize(n);
        vec3 V=normalize(cameraPosition-p);
        vec3 R=reflect(-V,N);
        vec3 base=style.rgb;
        int kind=int(style.a+.5);
        vec2 uv=abs(N.y)>.65?p.xz:vec2(abs(N.x)>.7?p.z:p.x,p.y);
        float facing=clamp(dot(V,N),0.,1.);
        float x=abs(p.x), z=abs(p.z), y=p.y;
        float edge = min(5.5-x,6.6-z);
        float light = .44+.36*N.y+.08*N.z+.08*N.x;
        light *= .48+.52*smoothstep(.0,.72,y);
        light *= .68+.32*smoothstep(.0,.55,max(5.5-x,0.)+max(6.6-z,0.));
        light += .35*bell((y-2.5)*.95) + .23*bell((y-1.1)*2.);
        float sconce = abs(mod(p.z+1.5,3.)-1.5);
        light += 2.2*bell(sconce*2.)*bell((y-2.28)*1.7)*bell((x-5.06)*2.);
        light += 1.4*bell((x-2.67)*3.)*bell((y-2.3)*.9)*bell((z-6.)*2.);
        light += .88*bell((edge-.38)*4.)*bell((y-3.84)*4.);
        light += .67*bell((x-2.65)*2.)*bell((y-.84)*10.);
        // Recessed lighting under the rail and the soft shadow of the countertop.
        float pool=bell((mod(z-.09+.5,1.)-.5)*3.5);
        if(x>2.2 && x<3.5 && z<3.2){
          light *= .69+.44*pool;
          light *= 1.-.68*bell((y-.639)*12.)-.58*bell((y-.16)*22.);
          light += .34*bell((y-.21)*10.)*pool;
        }
        if(y<1. && x<2. && p.z< -4.)light*=.42+.72*bell((y-.73)*3.);
        vec3 tint=vec3(1.,.88,.77);
        if(kind==2 || kind==8){
          vec2 g=uv*vec2(26.,2.);
          float a=cloud(g*.19);
          float b=noise(g+vec2(a*3.,0.))*.32+noise(g*4.)*.12;
          base *= 1.+.5*a+b+.09*sin(g.x*3.+a*13.);
          if(kind==8){
            float flute=sin(uv.x*115.);
            base *= .55+.38*flute;
            base += vec3(.076,.037,.016)*pow(max(flute,0.),6.);
          }
        }
        if(kind==3){
          float m=veins(uv);
          base *= max(.22,1.+m);
          if(base.g>base.r)base+=vec3(.19,.16,.09)*max(-m-.19,0.);
        }
        if(kind==5){
          base*=.68+noise(uv*400.)*.2;
          base+=vec3(.07,.092,.076)*pow(1.-facing,3.);
          if(y<.55){
            light*=.76+.33*dot(N,normalize(vec3(-p.x,.7,-p.z)));
            light*=1.-.77*bell((y-.398)*38.);
            base+=vec3(.013,.027,.022)*pow(max(sin(44.*atan(N.z,N.x)),0.),3.)*(1.-abs(N.y));
          }else if(x>2.2 && x<3.5){
            float pad=length(vec2(x-2.85,mod(z+.41,1.)-.5));
            light*=1.-.68*bell((pad-.29)*28.)*bell((y-.875)*100.);
          }
        }
        if(kind==7){
          float r=length(p.xz);
          float spots=length(vec2(x-3.17,mod(p.z+1.5,3.)-1.5));
          light=.31+.4*bell(r*.58)+1.9*bell((r-1.52)*5.)+1.8*bell((edge-.98)*6.)+1.1*bell(spots*4.);
          base*=1.+.04*cloud(uv*4.);
        }
        if(kind==9){
          float v=abs(local.x-.5);
          float cuticle=.8+.1*sin((local.y-.19*v)*185.)+.6*bell(v*45.);
          base*=cuticle*(.26+1.3*local.y);
          light+=.66*pow(max(dot(R,normalize(vec3(-p.x,2.,-p.z))),0.),4.);
        }
        vec3 result = base*light*tint;
        if(kind==1 || kind==6){
          vec3 env=vec3(.32,.22,.12);
          if(reflections) env=textureCube(environment,R).rgb;
          float glint=bell((R.y-.37)*15.)+.55*bell((R.y+.68)*22.);
          glint+=pow(max(0.,sin(13.*R.x+5.*R.z)),26.)*.8;
          result=base*(.085*light+1.07*env+glint);
          if(kind==6){
            float fire=pow(abs(sin(37.*R.z+21.*R.x+local.y*5.)),9.);
            result=base*(.22+env*1.58+glint*1.5+fire*.9+.79*bell((local.y-.8)*7.));
          }
        }
        if(kind==4)result=base;
        gl_FragColor=vec4(result,1.);
        #include <colorspace_fragment>
      }
    `,
  });
  const glass = new THREE.ShaderMaterial({
    uniforms: { environment: { value: null } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 p,n;
      void main(){ p=(instanceMatrix*vec4(position,1.)).xyz; n=normalize(mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }
    `,
    fragmentShader: `
      varying vec3 p,n;
      uniform samplerCube environment;
      void main(){
        vec3 V=normalize(cameraPosition-p);
        vec3 R=reflect(-V,n);
        vec3 env=textureCube(environment,R).rgb;
        float f=pow(1.-abs(dot(V,n)),4.);
        gl_FragColor=vec4(env*vec3(.86,1.,1.)+vec3(.035,.068,.07),.21+.55*f);
        #include <colorspace_fragment>
      }
    `,
  });

  const floor = new Reflector(new THREE.PlaneGeometry(11.2, 13.4), {
    textureWidth: 768,
    textureHeight: 512,
    multisample: 0,
    shader: {
      uniforms: { ...Reflector.ReflectorShader.uniforms, grain: { value: null } },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 vUv;
        varying vec2 p;
        void main(){
          p=vec2(position.x,-position.y);
          vUv=textureMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        varying vec4 vUv;
        varying vec2 p;
        ${stone}
        float line(float v,float w){
          float aa=max(.001,fwidth(v)*.6);
          return 1.-smoothstep(w-aa,w+aa,abs(v));
        }
        float rectangle(vec2 pt, vec2 halfSize){
          return length(max(abs(pt)-halfSize,0.));
        }
        void main(){
          vec2 a=abs(p);
          float r=length(p);
          float m=veins(p*.72);
          float edge=min(5.5-a.x,6.6-a.y);
          float d=rectangle(vec2(a.x-2.85,p.y),vec2(.54,3.12));
          float desk=rectangle(p-vec2(0.,-4.82),vec2(1.96,.46));
          float chair=length(vec2(a.x-1.82,abs(p.y)-1.55));
          float pot=length(vec2(a.x-3.48,a.y-4.82));
          float shade=min(min(d,desk),edge-.38);
          float light=.45+.24*bell(p.x*.54)+.06*cloud(p*.89);
          light*=.22+.78*smoothstep(-.15,.82,shade);
          light*=1.-.74*bell(chair*1.95)-.7*bell(pot*1.9);
          vec3 stone=vec3(.82,.68,.52)*max(.25,1.+m*.85);
          vec2 tile=abs(fract(p/1.24+.5)-.5)*1.24;
          stone*=1.-.22*line(.62-max(tile.x,tile.y),.002);
          float band=max(a.x-1.27,a.y-3.82);
          float angle=atan(p.y,p.x);
          float petal=r-.69-.21*cos(12.*angle);
          float inlay=max(line(band,.046),line(r-1.11,.04));
          inlay=max(inlay,line(petal,.018)*.8);
          stone=mix(stone,vec3(.022,.074,.057)*(1.+m),inlay);
          float gold=max(line(abs(band)-.074,.01),line(abs(r-1.11)-.07,.009));
          gold=max(gold,line(r-.32-.14*cos(12.*angle),.013));
          stone=mix(stone,vec3(.76,.42,.12),gold);
          vec2 st=vUv.xy/vUv.w;
          st+=.0025*vec2(m,noise(p*30.));
          vec3 reflection=texture2D(tDiffuse,st).rgb*.4;
          vec2 blur=vec2(.002,.004);
          reflection+=.15*(texture2D(tDiffuse,st+blur).rgb+texture2D(tDiffuse,st-blur).rgb+
            texture2D(tDiffuse,st+vec2(blur.x,-blur.y)).rgb+texture2D(tDiffuse,st+vec2(-blur.x,blur.y)).rgb);
          float fresnel=clamp(length(cameraPosition.xz-p)*.055,.14,.45);
          vec3 result=mix(stone*light,reflection,fresnel+.08*inlay);
          result+=vec3(.72,.33,.085)*bell((shade-.058)*8.);
          result*=.16+.84*smoothstep(.235,.39,chair);
          result*=.13+.87*smoothstep(.308,.49,pot);
          result*=.34+.66*smoothstep(-.02,.09,shade);
          gl_FragColor=vec4(result,1.);
          #include <colorspace_fragment>
        }
      `,
    },
  });
  floor.material.uniforms.grain.value = grain;
  floor.rotation.x = -Math.PI / 2;
  return { room, glass, floor, grain };
}
