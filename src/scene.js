import * as T from 'three';
import { ROWS,COLS } from './game.js?v=20261205.5';
import { plantModel,zombieModel,shotModel,mowerModel,gardenModel,animatePlant,animateZombie,disposeModel } from './models.js?v=20261205.5';
import { createEffects } from './effects.js?v=20261205.5';
// Fit the actual projected lawn, mower strip, fence and unit silhouettes.
// Keep a low three-quarter view so character faces and vertical silhouettes stay visible.
export function fitCamera(camera,w,h){
  const angle=35*Math.PI/180, s=Math.sin(angle), c=Math.cos(angle);
  camera.position.set(0,15*s,15*c);
  camera.lookAt(0,0,0);
  const minX=-5.5,maxX=5.25;
  const minY=-3*s-.44*c;
  // Fit the tallest zombie in the rear lane. Falling sun is clamped separately.
  const maxY=Math.max(3*s-.16*c,2.35*s+1.5*c);
  const margin=.12, aspect=w/h;
  const halfWidth=Math.max((maxX-minX)/2+margin,((maxY-minY)/2+margin)*aspect);
  const halfHeight=halfWidth/aspect;
  const cx=(minX+maxX)/2,cy=(minY+maxY)/2;
  Object.assign(camera,{left:cx-halfWidth,right:cx+halfWidth,top:cy+halfHeight,bottom:cy-halfHeight});
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  return h/(2*halfHeight);
}
export function createScene(container,onTile,onSun) {
  const scene=new T.Scene();
  scene.background=new T.Color(0x345a38);
  const camera=new T.OrthographicCamera(-6,6,4,-4,.1,60);
  camera.position.set(0,10,9);camera.lookAt(0,0,0);
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  container.append(renderer.domElement);
  const sunLayer=document.createElement('div');sunLayer.className='sun-layer';
  container.append(sunLayer);
  const sunButtons=new Map();
  const projected=new T.Vector3();
  function renderSuns(game){
    const active=new Set();
    if(game.phase==='running'||game.phase==='paused')for(const s of game.suns){
      active.add(s.id);
      let button=sunButtons.get(s.id);
      if(!button){
        button=document.createElement('button');button.type='button';button.className='sun-token';
        button.setAttribute('aria-label','Collect '+s.value+' sun');
        button.textContent='☀';
        button.addEventListener('click',()=>onSun(s.id));
        sunLayer.append(button);sunButtons.set(s.id,button);
      }
      button.disabled=game.phase==='paused';
      const elapsed=game.time-s.born;
      const t=Math.min(1,elapsed/s.fall);
      const height=s.source==='sky'?.18+2.2*(1-t):.25+Math.sin(Math.PI*t)*.65;
      projected.set(s.x-4,height,s.row-2).project(camera);
      button.style.left=((projected.x+1)*50)+'%';
      // Keep falling sun tokens tappable even at the edge of a tightly fitted view.
      const half=button.offsetHeight/2;
      button.style.top='clamp('+half+'px, '+((1-projected.y)*50)+'%, calc(100% - '+half+'px))';
      button.style.opacity=String(Math.min(1,Math.max(.25,(s.expires-game.time)/2)));
    }
    for(const [id,b] of sunButtons)if(!active.has(id)){b.remove();sunButtons.delete(id);}
  }
  scene.add(new T.HemisphereLight(0xfff4d9,0x567448,2.3));
  const sun=new T.DirectionalLight(0xfff0ca,2.2);
  sun.position.set(-5,10,5);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7});
  sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0005;scene.add(sun);
  const tileGeometry=new T.BoxGeometry(.97,.16,.97);
  const tileMaterials=[0x79a34d,0x8ab458].map(color=>new T.MeshStandardMaterial({color}));
  const tiles=[];
  for(let row=0;row<ROWS;row++)for(let col=0;col<COLS;col++){
    const tile=new T.Mesh(tileGeometry,tileMaterials[(row+col)%2]);
    tile.position.set(col-4,-.08,row-2);tile.receiveShadow=true;
    tile.userData={row,col};scene.add(tile);tiles.push(tile);
  }
  const ground=new T.Mesh(new T.BoxGeometry(10,.28,6),new T.MeshStandardMaterial({color:0x47683b}));
  ground.position.y=-.30;ground.receiveShadow=true;scene.add(ground,gardenModel());
  const effects=createEffects(scene);
  function resize(){
    const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;
    const pixelsPerUnit=fitCamera(camera,w,h);
    renderer.setSize(w,h,false);
    effects.resize(pixelsPerUnit);
  }
  new ResizeObserver(resize).observe(container);resize();
  const ray=new T.Raycaster();
  // Commit a tile action only on release; pinch gestures can cancel the pointer.
  renderer.domElement.addEventListener('pointerup',e=>{
    if(!e.isPrimary || e.button!==0)return;
    const r=renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);
    const hit=ray.intersectObjects(tiles)[0];if(hit)onTile(hit.object.userData);
  });
  const models=new Map(),dying=[];
  let clock=0;
  function render(game,dt=1/60){
    clock+=Math.min(.1,Math.max(0,dt));
    const active=new Set();
    const groups=[
      [game.plants,plantModel,'plant'],[game.zombies,zombieModel,'zombie'],
      [game.shots,shotModel,'shot'],[game.mowers.filter(m=>m.state!=='spent'),mowerModel,'mower']
    ];
    for(const [items,make,kind] of groups){
      for(const e of items){
        active.add(e.id);let m=models.get(e.id);
        if(!m){
          m=make(e.type);m.userData.kind=kind;m.userData.createdAt=clock;
          models.set(e.id,m);scene.add(m);
        }
        m.position.set((e.col??e.x)-4,kind==='shot'?.65:0,e.row-2);
        if(kind==='plant')animatePlant(m,e,clock,game.time);
        if(kind==='zombie')animateZombie(m,e,clock,game.time);
        if(kind==='mower'&&e.state==='running'){
          m.userData.wheels.forEach(w=>w.rotation.z=-clock*25);
          m.position.y=Math.abs(Math.sin(clock*30))*.025;
        }
      }
    }
    for(const [id,m] of models)if(!active.has(id)){
      models.delete(id);
      if(m.userData.kind==='zombie'||m.userData.kind==='plant'){
        dying.push({m,at:clock,scale:m.scale.x,z:m.rotation.z});
      }else{scene.remove(m);disposeModel(m);}
    }
    for(let i=dying.length-1;i>=0;i--){
      const {m,at,scale,z}=dying[i],t=Math.min(1,(clock-at)/.48);
      m.scale.setScalar(Math.max(.01,scale*(1-t*t)));
      m.rotation.z=z+(m.userData.kind==='zombie'?-.95:.35)*t;
      if(t>=1){scene.remove(m);disposeModel(m);dying.splice(i,1);}
    }
    effects.update(dt);
    renderer.render(scene,camera);renderSuns(game);
  }
  function clear(){
    for(const m of [...models.values(),...dying.map(d=>d.m)]){scene.remove(m);disposeModel(m);}
    models.clear();dying.length=0;effects.clear();clock=0;
    for(const b of sunButtons.values())b.remove();sunButtons.clear();
  }
  return {render,clear,effect:effects.burst};
}
