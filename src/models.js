import * as T from 'three';
const materials = new Map();
function mesh(geometry, color, x=0,y=0,z=0) {
  if (!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,flatShading:true}));
  const m = new T.Mesh(geometry,materials.get(color));
  m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; return m;
}
const ball=(r,c,x,y,z)=>mesh(new T.IcosahedronGeometry(r,1),c,x,y,z);
const box=(w,h,d,c,x,y,z)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z);
export function plantModel(type) {
  const group = new T.Group();
  if (type === 'nut') {
    const body=ball(.40,0xc7934a,0,.42,0);body.scale.set(.9,1.3,.8);group.add(body);
    for (const x of [-.11,.11]) group.add(ball(.045,0x35271d,x,.53,.30));
    return group;
  }
  group.add(mesh(new T.CylinderGeometry(.065,.10,.52,6),0x447e33,0,.29,0));
  for (const side of [-1,1]) {
    const leaf=ball(.20,0x71ac42,side*.17,.14,0);leaf.scale.set(1.3,.24,.65);group.add(leaf);
  }
  if (type === 'sunflower') {
    for (let i=0;i<9;i++) {
      const a=i*Math.PI*2/9;
      group.add(ball(.13,0xf3c84d,Math.cos(a)*.24,.72+Math.sin(a)*.24,.02));
    }
    group.add(ball(.21,0xa66a32,0,.72,.07));
  } else {
    group.add(ball(.25,0x77bd49,0,.66,0));
    const muzzle=mesh(new T.CylinderGeometry(.12,.15,.25,8),0x559c3f,.24,.65,0);
    muzzle.rotation.z=Math.PI/2;group.add(muzzle,ball(.09,0x32652d,.38,.65,0));
  }
  return group;
}
export function zombieModel(type) {
  const g=new T.Group();
  g.add(box(.32,.42,.25,0x6d5147,0,.52,0),ball(.20,0x91a978,0,.89,0));
  const legs=new T.Group();
  for(const s of [-1,1]) {
    const leg=box(.12,.32,.13,0x485566,s*.09,.16,0);legs.add(leg);
    const arm=box(.30,.10,.10,0x91a978,-.18,.61,s*.17);g.add(arm);
  }
  g.add(legs);g.userData.legs=legs;
  for(const z of [-.08,.08])g.add(ball(.035,0xf4f0d7,-.16,.92,z));
  if(type==='cone')g.add(mesh(new T.ConeGeometry(.22,.38,7),0xe78239,0,1.18,0));
  if(type==='bucket')g.add(mesh(new T.CylinderGeometry(.23,.19,.26,8),0x9aa9af,0,1.10,0));
  return g;
}
export function shotModel(){return ball(.075,0xa5de52,0,0,0);}
export function disposeModel(model){model.traverse(obj=>{if(obj.isMesh)obj.geometry.dispose();});}

export function mowerModel(){
  const g=new T.Group();
  g.add(box(.56,.16,.50,0xc84136,0,.19,0),box(.23,.18,.27,0x555d52,-.04,.34,0));
  for(const x of [-.20,.20])for(const z of [-.25,.25]){
    const wheel=mesh(new T.CylinderGeometry(.13,.13,.08,8),0x272d27,x,.13,z);
    wheel.rotation.x=Math.PI/2;g.add(wheel);
  }
  const handle=box(.055,.48,.055,0x777e70,-.31,.38,0);
  handle.rotation.z=-.42;g.add(handle,box(.07,.06,.36,0x39463d,-.40,.58,0));
  return g;
}
