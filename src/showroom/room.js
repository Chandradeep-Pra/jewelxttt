import * as THREE from 'three';
import { finish, createFinishes } from './finishes';
import { createPanels } from './panels';

const {matte,brass,timber,stone,light,velvet,crystal,ceiling,fluted}=finish;
const gold=[brass,0xffc570], bronze=[brass,0xae7544], walnut=[timber,0x66321c],
  dark=[timber,0x321c15], ribbed=[fluted,0x713c24], plaster=[matte,0xe5c39f],
  marble=[stone,0xffedd2], jade=[stone,0x17483b], upholstery=[velvet,0x19604f],
  lamp=[light,0xffedba], white=[light,0xfff9e5], glass=[-1,0], black=[matte,0x130e09];
const tau=Math.PI*2;
const sides=[-1,1];

// Compose each fixture in local metres, then batch repeated shapes across the whole room.
function joinery(scene,materials){
  const cube=new THREE.BoxGeometry(), cylinder=new THREE.CylinderGeometry(1,1,1,40),
    prism=new THREE.CylinderGeometry(1,.72,1,5,1,false).toNonIndexed(),
    panel=new THREE.PlaneGeometry();
  prism.computeVertexNormals();
  const batches=new Map();
  const matrix=new THREE.Matrix4();
  const part=new THREE.Object3D();
  function place(x,y,z,angle,build){
    const previous=matrix.clone();
    matrix.multiply(new THREE.Matrix4().makeRotationY(angle).setPosition(x,y,z));
    build();
    matrix.copy(previous);
  }
  function add(geometry,style,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    part.position.set(x,y,z);
    part.scale.set(w,h,d);
    part.rotation.set(rx,ry,rz);
    part.updateMatrix();
    const transform=matrix.clone().multiply(part.matrix);
    const key=style===glass?'glass':style.isMaterial?style:geometry;
    if(!batches.has(key))batches.set(key,{geometry,mat:style===glass?materials.glass:style.isMaterial?style:materials.room,transforms:[],colors:[]});
    const batch=batches.get(key);
    batch.transforms.push(transform);
    if(batch.mat===materials.room){
      const [type,hex]=style;
      const color=new THREE.Color(hex);
      batch.colors.push(color.r,color.g,color.b,type);
    }
  }
  function build(){
    for(const {geometry,mat,transforms,colors} of batches.values()){
      const shape=geometry.clone();
      if(colors.length)shape.setAttribute('surface',new THREE.InstancedBufferAttribute(new Float32Array(colors),4));
      const mesh=new THREE.InstancedMesh(shape,mat,transforms.length);
      transforms.forEach((m,i)=>mesh.setMatrixAt(i,m));
      scene.add(mesh);
    }
    for(const shape of [cube,cylinder,prism,panel])shape.dispose();
  }
  return {place,build,
    box:(...args)=>add(cube,...args),
    round:(...args)=>add(cylinder,...args),
    facet:(...args)=>add(prism,...args),
    picture:(style,x,y,z,w,h,rx=0,ry=0)=>add(panel,style,x,y,z,w,h,1,rx,ry),
    custom:add,
  };
}

function architecture({box,place,picture,round},{jali,alcove,sign,halo}){
  box([ceiling,0xffe4c2],0,4.55,0,11.2,.1,13.4);
  for(const side of sides){
    place(side*5.5,0,0,-side*Math.PI/2,()=>{
      box(plaster,0,2.2,0,13.2,4.4,.14);
      box(dark,0,.52,.27,13.2,1.04,.55);
      box(marble,0,1.05,.33,13.2,.075,.68);
      for(const x of [-4.5,-1.5,1.5,4.5]){
        box(walnut,x,2.3,.095,2.73,2.61,.08);
        picture(alcove,x,2.34,.145,2.05,2.62);
        for(const y of [1.58,2.14]){
          box(bronze,x,y,.29,1.8,.052,.36);
          box(lamp,x,y-.026,.37,1.78,.012,.14);
          box(marble,x,y+.025,.29,1.79,.026,.35);
        }
        for(const i of sides){
          box(ribbed,x+i*1.16,2.29,.16,.21,2.46,.12);
          box(gold,x+i*1.28,2.27,.18,.019,2.51,.09);
          box(walnut,x+i*.66,.55,.56,1.27,.86,.04);
          box(bronze,x+i*.66,.81,.602,.26,.025,.055);
        }
        box(gold,x,3.62,.14,2.69,.025,.064);
        box(glass,x,2.25,.49,1.84,2.32,.007);
      }
      for(const x of [-6,-3,0,3,6]){
        box(dark,x,2.22,.21,.32,2.8,.34);
        box(gold,x,2.27,.4,.18,.99,.065);
        for(let j=-2;j<=2;j++){
          round(white,x+j*.044,2.27,.49,.018,.66-.07*Math.abs(j),.018);
        }
        box(gold,x,2.27,.52,.245,.094,.04);
        picture(halo,x,2.31,.55,1.6,2.2);
      }
    });
    place(0,0,side*6.6,side>0?Math.PI:0,()=>{
      box(walnut,0,2.2,0,11,4.4,.18);
      box(ribbed,0,2.15,.125,5.68,4.3,.16);
      if(side<0)picture(sign,0,2.08,.24,5.42,4.06);
      else{
        for(const i of sides){
          box(bronze,i*1.04,1.74,.26,2.08,3.48,.11);
          box(jade,i*1.04,1.72,.33,1.96,3.35,.04);
          picture(jali,i*1.04,1.91,.36,1.62,2.78);
          round(gold,i*.24,1.34,.49,.035,1.26,.035);
          for(const y of [.8,1.88])box(gold,i*.24,y,.42,.05,.05,.16);
        }
      }
      for(const i of sides){
        box(gold,i*2.82,2.08,.25,.065,4.16,.12);
        box(lamp,i*2.88,2.08,.232,.036,4.16,.04);
        for(const x of [3.46,4.6]){
          picture(jali,i*x,2.04,.21,.96,3.25);
          for(const j of sides)box(bronze,i*x+j*.5,2.04,.258,.043,3.34,.13);
          for(const y of [.39,3.69])box(gold,i*x,y,.25,1.01,.044,.12);
        }
      }
    });
    for(const [x,z,w,d] of [[side*5.5,0,13.2,Math.PI/2],[0,side*6.6,11,0]]){
      place(x,0,z,d,()=>{
        box(dark,0,3.95,0,w,.38,1.23);
        box(gold,0,3.78,0,w,.06,1.33);
        box(lamp,0,4.13,0,w,.064,1.32);
        box([ceiling,0xf2d6b6],0,4.27,0,w,.23,1.94);
        box(gold,0,4.17,0,w,.032,1.98);
        box(lamp,0,4.39,0,w,.028,1.92);
        box(lamp,0,.094,0,w,.029,1.16);
      });
    }
    for(let i=-2;i<=2;i++){
      const x=side*3.17,z=i*3;
      round(bronze,x,4.48,z,.127,.045,.127);
      round(white,x,4.45,z,.087,.022,.087);
      picture(halo,x,4.42,z,1.35,1.35,Math.PI/2);
    }
  }
}

function counter({box,round}){
  box(dark,0,.35,0,1.04,.65,3.04);
  box(lamp,0,.108,0,1.08,.025,3.085);
  box(gold,0,.151,0,1.12,.052,3.12);
  box(ribbed,0,.417,0,1.1,.48,3.09);
  box(gold,0,.65,0,1.12,.044,3.11);
  box(marble,0,.71,0,1.16,.088,3.15);
  box(bronze,0,.768,0,1.105,.038,3.094);
  box(upholstery,0,.792,0,1.072,.029,3.04);
  for(const i of sides){
    for(const j of sides){
      box(gold,i*.546,.4,j*1.54,.044,.51,.049);
      box(gold,i*.542,.965,j*1.538,.024,.383,.024);
      box(gold,i*.54,.409,j*.51,.02,.47,.025);
    }
    box(glass,i*.54,.961,0,.008,.36,3.06);
    box(glass,0,.961,i*1.536,1.071,.36,.008);
    box(gold,i*.542,1.145,0,.023,.031,3.097);
    box(white,i*.521,1.138,0,.009,.009,3.05);
    box(gold,0,1.145,i*1.538,1.1,.031,.021);
  }
  box(glass,0,1.159,0,1.07,.01,3.054);
  for(const z of [-1,0,1]){
    box(bronze,0,.819,z,.83,.026,.86);
    box([velvet,0xfceacf],0,.852,z,.815,.048,.846);
    round([velvet,0xfff1dc],0,.886,z,.294,.04,.294);
  }
}

function furniture(parts){
  const {box,round,place}=parts;
  box(dark,0,.5,-4.82,3.78,.95,.85);
  box(lamp,0,.114,-4.82,3.82,.027,.87);
  box(gold,0,.152,-4.82,3.92,.056,.93);
  box(ribbed,0,.57,-4.82,3.9,.79,.91);
  box(jade,0,.58,-4.34,2.82,.79,.07);
  box(gold,0,.962,-4.82,3.99,.05,1.01);
  box(marble,0,1.034,-4.82,4.04,.097,1.05);
  for(const i of sides){
    box(gold,i*1.42,.56,-4.296,.023,.78,.032);
    for(const j of sides){
      place(i*2.85,0,j*1.59,0,()=>counter(parts));
      place(i*1.82,0,j*1.55,0,()=>{
        round(gold,0,.06,0,.26,.092,.26);
        round(upholstery,0,.257,0,.275,.33,.275);
        round(gold,0,.41,0,.28,.025,.28);
        round(upholstery,0,.466,0,.29,.096,.29);
      });
    }
  }
}

function chandelier({round,facet,picture,box},{halo}){
  round(gold,0,4.48,0,1.52,.055,1.52);
  round(lamp,0,4.436,0,1.46,.041,1.46);
  round(walnut,0,4.404,0,1.4,.036,1.4);
  round(gold,0,4.35,0,.36,.12,.36);
  round(gold,0,3.97,0,.043,.76,.043);
  for(let ring=0;ring<4;ring++){
    const r=1.14-ring*.272,y=3.85-ring*.222;
    round(gold,0,y,0,r,.073,r);
    round(lamp,0,y-.047,0,r-.026,.025,r-.026);
    const count=Math.round(86*r);
    for(let i=0;i<count;i++){
      const a=tau*i/count,x=Math.cos(a)*r,z=Math.sin(a)*r;
      const h=.32+.072*Math.cos(a*16)+.046*Math.sin(a*9);
      facet([crystal,i%4===0?0xfff6e2:i%3===0?0xdaab73:0xffd598],x,y-h/2-.024,z,.034,h,.034,0,a*7);
      facet(white,x,y-h-.05,z,.021,.042,.021);
      if(i%8===0){
        picture(halo,x,y-.145,z,.63,.63,0,-a+Math.PI/2);
        if(ring===0)box(gold,x,4.13,z,.012,.56,.012);
      }
    }
  }
  round(gold,0,2.853,0,.1,.078,.1);
  facet(white,0,2.745,0,.058,.15,.058);
}

function foliage(parts){
  const {round,custom,place}=parts;
  const blade=new THREE.PlaneGeometry(1,1,4,14);
  const pos=blade.attributes.position;
  for(let i=0;i<pos.count;i++){
    const t=pos.getY(i)+.5;
    const width=Math.sin(Math.PI*t)**.7;
    pos.setXYZ(i,pos.getX(i)*width,t-.66*t*t,t*t-.14*width*Math.abs(pos.getX(i)));
  }
  blade.computeVertexNormals();
  for(const i of sides)for(const j of sides){
    place(i*3.48,0,j*4.82,i+j,()=>{
      round(bronze,0,.31,0,.33,.59,.33);
      round(gold,0,.602,0,.35,.044,.35);
      round(black,0,.628,0,.328,.022,.328);
      for(let k=0;k<37;k++){
        const t=k/37, angle=k*2.399;
        place(0,0,0,angle,()=>{
          const style=[finish.leaf,[0x395329,0x4e652f,0x273c1b,0x667237][k%4]];
          round([matte,0x2e3919],0,.78,.12*t,.009,.56,.009,.24*t);
          custom(blade,style,0,.98,.17*t,.11+.12*t,3.92-3.28*t,.29+.67*t,.24-.39*t,0,.12*Math.sin(k));
        });
      }
    });
  }
  blade.dispose();
}

export function createRoom(renderer,lotus){
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x362011);
  const materials=createFinishes();
  materials.room.side=THREE.DoubleSide;
  const panels=createPanels(lotus);
  const parts=joinery(scene,materials);
  architecture(parts,panels);
  furniture(parts);
  chandelier(parts,panels);
  foliage(parts);
  parts.build();
  // Capture the lit architecture once for brass and glazing. Only the floor needs a live reflection.
  const probe=new THREE.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const camera=new THREE.CubeCamera(.05,25,probe);
  camera.position.set(0,1.36,.7);
  materials.glass.visible=false;
  camera.update(renderer,scene);
  materials.glass.visible=true;
  materials.room.uniforms.environment.value=probe.texture;
  materials.room.uniforms.reflections.value=true;
  materials.glass.uniforms.environment.value=probe.texture;
  scene.add(materials.floor);
  return {scene,dispose(){
    scene.traverse(obj=>{
      if(!obj.isMesh)return;
      obj.geometry.dispose();
      if(obj.isInstancedMesh)obj.dispose();
    });
    materials.floor.dispose();
    materials.grain.dispose();
    materials.room.dispose();
    materials.glass.dispose();
    probe.dispose();
    for(const panel of Object.values(panels)){panel.map.dispose();panel.dispose();}
  }};
}
