import * as T from 'three';
import { ROWS,COLS } from './game.js?v=20261205.10';
import { plantModel,zombieModel,shotModel,mowerModel,gardenModel,animatePlant,animateZombie,disposeModel } from './models.js?v=20261205.10';
import { createEffects } from './effects.js?v=20261205.10';
// Viewing angle and perspective strength stay independent of viewport aspect.
// Fit the projected content, not a symmetric box around the camera's aim.
export function fitCamera(camera,w,h){
  const angle=45*Math.PI/180,s=Math.sin(angle),c=Math.cos(angle);
  const distance=20,target=new T.Vector3(-.18,.60,0);
  camera.aspect=w/h;
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  function bounds(xs,ys,zs){
    for(const x of xs)for(const y of ys)for(const z of zs){
      const dy=y-target.y,depth=distance-s*dy-c*z;
      const u=(x-target.x)/depth,v=(c*dy-s*z)/depth;
      minX=Math.min(minX,u);maxX=Math.max(maxX,u);
      minY=Math.min(minY,v);maxY=Math.max(maxY,v);
    }
  }
  // Ground/mower strip, animated unit silhouettes, and the rear fence.
  bounds([-5.55,5.25],[0],[-2.5,2.5]);
  bounds([-5.45,5.25],[0,1.53],[-2.35,2.35]);
  bounds([-4.9,4.9],[0,.28],[-2.9,-2.6]);
  const tan=Math.max((maxX-minX)/(2*camera.aspect*.98),(maxY-minY)/(2*.98));
  const cx=(minX+maxX)/2,cy=(minY+maxY)/2;
  camera.fov=2*Math.atan(tan)*180/Math.PI;
  camera.position.copy(target).add(new T.Vector3(0,s*distance,c*distance));
  camera.lookAt(target);
  // Shift the projection center without tilting or distorting the scene.
  camera.setViewOffset(w,h,cx*w/(2*tan*camera.aspect),-cy*h/(2*tan),w,h);
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  return h/(2*distance*tan);
}
export function createScene(container,onTile,onSun) {
  const scene=new T.Scene();
  scene.background=new T.Color(0x78914b);
  const camera=new T.PerspectiveCamera(24,1,.1,200);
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
      const halfWidth=button.offsetWidth/2;
      button.style.left='clamp('+halfWidth+'px, '+((projected.x+1)*50)+'%, calc(100% - '+halfWidth+'px))';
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
  const tileGeometry=new T.BoxGeometry(.985,.035,.985);
  const tileMaterials=[0x79a34d,0x8ab458].map(color=>new T.MeshStandardMaterial({color}));
  const tiles=[];
  for(let row=0;row<ROWS;row++)for(let col=0;col<COLS;col++){
    const tile=new T.Mesh(tileGeometry,tileMaterials[(row+col)%2]);
    tile.position.set(col-4,-.0175,row-2);tile.receiveShadow=true;
    tile.userData={row,col};scene.add(tile);tiles.push(tile);
  }
  // A continuous surface replaces the raised, isolated rectangular slab.
  const ground=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({color:0x6f8f45}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.038;ground.receiveShadow=true;
  scene.add(ground,gardenModel());
  function strip(x,z,w,d,color){
    const mesh=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({color}));
    mesh.rotation.x=-Math.PI/2;mesh.position.set(x,-.034,z);mesh.receiveShadow=true;scene.add(mesh);
  }
  strip(-5.03,0,1.05,5,0x939478);
  strip(0,-2.86,200,.72,0x597c3c);
  strip(0,2.72,200,.39,0x64863e);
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
