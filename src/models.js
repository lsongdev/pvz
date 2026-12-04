import * as T from 'three';
const materials=new Map();
function mesh(geometry,color,x=0,y=0,z=0){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,flatShading:true}));
  const m=new T.Mesh(geometry,materials.get(color));
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m;
}
const ball=(r,c,x=0,y=0,z=0)=>mesh(new T.IcosahedronGeometry(r,1),c,x,y,z);
const box=(w,h,d,c,x=0,y=0,z=0)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z);
function oval(r,c,x,y,z,sx,sy,sz){
  const m=ball(r,c,x,y,z);m.scale.set(sx,sy,sz);return m;
}
function pivot(parent,x,y,z){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}
// The lane axis is X: plants face +X, zombies face -X.
// Keep a small camera-facing component so expressions remain readable.
function face(parent,direction,x=0,y=0,z=0){
  const g=pivot(parent,x,y,z);
  g.rotation.y=direction*Math.PI*0.39;
  g.name='face';
  return g;
}
function eyes(parent,x,y,z,spacing=.11){
  for(const side of [-1,1]){
    parent.add(oval(.071,0xfff9df,x+side*spacing,y,z, .82,1.15,.62));
    parent.add(ball(.028,0x263320,x+side*spacing,y+.004,z+.043));
  }
}
export function plantModel(type){
  const g=new T.Group();
  if(type==='nut'){
    const body=oval(.40,0xc7934a,0,.43,0,.87,1.18,.78);g.add(body);
    const features=face(g,1,0,.43,0);
    eyes(features,0,.06,.265,.105);
    features.add(oval(.048,0x704022,0,-.09,.275,1.3,.50,.35));
    const cracks=[];
    for(const [x,y,z,angle] of [[-.20,.63,.24,-.55],[-.17,.54,.27,.65],[.19,.39,.25,.4],[.16,.30,.24,-.6]]){
      const crack=box(.026,.12,.026,0x764522,x,y,z);crack.rotation.z=angle;
      crack.visible=false;g.add(crack);cracks.push(crack);
    }
    g.userData.cracks=cracks;return g;
  }
  g.add(mesh(new T.CylinderGeometry(.065,.105,.52,7),0x427b35,0,.28,0));
  const leaves=[];
  for(const side of [-1,1]){
    const leaf=pivot(g,side*.08,.14,0);
    const blade=oval(.20,side<0?0x76ad42:0x5c9e39,side*.14,0,0,1.35,.24,.68);
    blade.rotation.z=side*.18;leaf.add(blade);leaves.push(leaf);
  }
  const head=pivot(g,0,.64,0);g.userData.head=head;g.userData.leaves=leaves;
  if(type==='sunflower'){
    const features=face(head,1);
    for(let i=0;i<10;i++){
      const a=i*Math.PI*2/10;
      const petal=oval(.15,i%2?0xf9cd42:0xffdf62,Math.cos(a)*.23,Math.sin(a)*.23,0,1.12,.76,.58);
      petal.rotation.z=a;features.add(petal);
    }
    features.add(oval(.22,0xa96a31,0,0,.07,1,1,.65));
    eyes(features,0,.035,.206,.080);
    features.add(oval(.048,0x603e24,0,-.08,.211,1,.55,.35));
  }else{
    head.add(oval(.255,0x77bd49,0,0,0,1.03,1,.94));
    const muzzle=mesh(new T.CylinderGeometry(.135,.16,.29,10),0x559c3f,.23,0,0);
    muzzle.rotation.z=-Math.PI/2;head.add(muzzle);
    const rim=mesh(new T.TorusGeometry(.117,.032,5,12),0x81c853,.383,0,0);
    rim.rotation.y=Math.PI/2;head.add(rim);
    const hole=mesh(new T.CircleGeometry(.10,12),0x244e28,.384,0,0);
    hole.rotation.y=Math.PI/2;head.add(hole);
    // Do not rotate the cannon: its muzzle and projectile remain on +X.
    const features=face(head,1);
    eyes(features,0,.14,.195,.065);
    head.add(oval(.095,0x4c9239,-.22,.13,-.04,1.3,.4,.7));
  }
  return g;
}
export function zombieModel(type){
  const g=new T.Group(),body=pivot(g,0,0,0);
  body.add(box(.32,.43,.25,0x72594d,0,.55,0));
  const chest=pivot(body,0,0,0);chest.rotation.y=-Math.PI/2;
  chest.add(box(.11,.34,.018,0xd3c6a9,0,.56,.161));
  const tie=box(.055,.20,.025,0xae4c40,0,.53,.177);tie.rotation.z=-.12;chest.add(tie);
  const head=pivot(body,-.035,.85,0);
  head.add(oval(.21,0x94ab79,0,.025,0,1,1.12,.92));
  const features=face(head,-1);
  features.add(oval(.105,0x849b67,0,-.09,.09,1.05,.69,.88));
  eyes(features,0,.07,.17,.075);
  features.add(oval(.061,0x3e4430,0,-.065,.185,1.12,.58,.48));
  features.add(box(.047,.031,.023,0xe5ddbe,-.025,-.045,.211));
  if(type==='cone'){
    head.add(mesh(new T.ConeGeometry(.22,.38,8),0xe78239,0,.39,0));
    head.add(mesh(new T.CylinderGeometry(.24,.24,.045,8),0xf5a84e,0,.21,0));
  }
  if(type==='bucket'){
    head.add(mesh(new T.CylinderGeometry(.20,.24,.27,10),0xaebbc1,0,.29,0));
    head.add(mesh(new T.CylinderGeometry(.244,.244,.045,10),0x78878c,0,.17,0));
    head.add(mesh(new T.CylinderGeometry(.205,.205,.035,10),0xd6e0e0,0,.43,0));
  }
  const legs=[],arms=[];
  for(const side of [-1,1]){
    const leg=pivot(body,0,.33,side*.095);
    leg.add(box(.13,.25,.13,0x495b71,0,-.12,0),box(.21,.105,.145,0x403d36,-.045,-.265,0));
    legs.push(leg);
    const arm=pivot(body,-.015,.65,side*.17);
    arm.add(box(.24,.12,.12,0x72594d,-.10,0,0),box(.17,.085,.09,0x94ab79,-.29,-.015,0));
    arms.push(arm);
  }
  Object.assign(g.userData,{body,head,legs,arms});return g;
}
export function animatePlant(model,entity,clock,gameTime){
  const {head,leaves,cracks}=model.userData;
  const age=Math.max(0,clock-model.userData.createdAt);
  const grow=Math.min(1,age/.28);
  const pop=1-(1-grow)**3+Math.sin(grow*Math.PI)*.12;
  const shot=Math.max(0,1-(gameTime-(entity.firedAt??-10))/.25);
  const pulse=Math.max(0,1-(gameTime-(entity.producedAt??-10))/.55);
  const sway=Math.sin(clock*2.7+entity.id);
  model.scale.setScalar(Math.max(.04,pop));
  model.rotation.z=sway*.035;
  if(head){
    head.rotation.z=sway*.055-shot*.19;head.position.x=-shot*.12;
    head.scale.set(1+shot*.15+pulse*.11,1-shot*.09+pulse*.11,1+pulse*.11);
    leaves.forEach((leaf,i)=>leaf.rotation.z=Math.sin(clock*3+i*Math.PI)*.085);
  }
  if(cracks){
    const ratio=entity.hp/650;
    cracks.forEach((crack,i)=>crack.visible=ratio<(i<2?.65:.30));
    if(entity.damagedAt!==undefined && gameTime-entity.damagedAt<.15)
      model.rotation.z+=Math.sin(clock*34)*.035;
  }
}
export function animateZombie(model,entity,clock,gameTime){
  const {body,head,legs,arms}=model.userData;
  const walk=clock*6+entity.id,chew=clock*10+entity.id;
  const biting=entity.attacking;
  const hit=Math.max(0,1-(gameTime-(entity.hitAt??-10))/.18);
  body.position.y=biting?0:Math.abs(Math.sin(walk))*.045;
  body.rotation.z=(biting?.10:Math.sin(walk)*.045)-hit*.12;
  head.rotation.z=biting?.09+Math.sin(chew)*.08:Math.sin(walk)*.035;
  head.position.x=-.035-(biting?.025*(1+Math.sin(chew)):0);
  head.rotation.y=biting?-.08:0;
  legs.forEach((leg,i)=>leg.rotation.z=biting?0:Math.sin(walk+i*Math.PI)*.38);
  arms.forEach((arm,i)=>arm.rotation.z=biting?.12+Math.sin(chew+i*.6)*.18:Math.sin(walk+i*Math.PI)*.085);
}
export function shotModel(){return ball(.082,0xa5de52);}
export function disposeModel(model){model.traverse(obj=>{if(obj.isMesh)obj.geometry.dispose();});}
export function mowerModel(){
  const g=new T.Group();
  g.add(box(.56,.16,.50,0xc84136,0,.19,0),box(.23,.18,.27,0x555d52,-.04,.34,0));
  const wheels=[];
  for(const x of [-.20,.20])for(const z of [-.25,.25]){
    const wheel=pivot(g,x,.13,z);
    const tire=mesh(new T.CylinderGeometry(.13,.13,.08,10),0x272d27);
    tire.rotation.x=Math.PI/2;wheel.add(tire,box(.17,.027,.085,0x667065));wheels.push(wheel);
  }
  const handle=box(.055,.48,.055,0x777e70,-.31,.38,0);
  handle.rotation.z=-.42;g.add(handle,box(.07,.06,.36,0x39463d,-.40,.58,0));
  g.userData.wheels=wheels;return g;
}
export function gardenModel(){
  const g=new T.Group();
  // Small back-border decorations, outside the playable tiles.
  for(let i=0;i<12;i++){
    const x=-4.85+i*.87;
    const post=box(.09,.27,.09,0xbca77b,x,.025,-2.83);g.add(post);
  }
  g.add(box(9.7,.065,.065,0xc9b58b,0,.07,-2.83));
  for(let i=0;i<10;i++){
    const x=-4.6+i*1.02,z=-2.65;
    g.add(oval(.085,0x63953c,x,.025,z,1.4,.60,1));
    if(i%3===0)g.add(ball(.055,0xffcf70,x,.10,z));
  }
  return g;
}
