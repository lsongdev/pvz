import * as T from 'three';
import { ROWS,COLS } from './game.js?v=20261204.2';
import { plantModel,zombieModel,shotModel,mowerModel,disposeModel } from './models.js?v=20261204.2';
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
    if(game.phase==='running')for(const s of game.suns){
      active.add(s.id);
      let button=sunButtons.get(s.id);
      if(!button){
        button=document.createElement('button');button.type='button';button.className='sun-token';
        button.setAttribute('aria-label','Collect '+s.value+' sun');
        button.textContent='☀';
        button.addEventListener('click',()=>onSun(s.id));
        sunLayer.append(button);sunButtons.set(s.id,button);
      }
      const elapsed=game.time-s.born;
      const t=Math.min(1,elapsed/s.fall);
      const height=s.source==='sky'?.18+2.2*(1-t):.25+Math.sin(Math.PI*t)*.65;
      projected.set(s.x-4,height,s.row-2).project(camera);
      button.style.left=((projected.x+1)*50)+'%';
      button.style.top=((1-projected.y)*50)+'%';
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
  ground.position.y=-.30;ground.receiveShadow=true;scene.add(ground);
  function resize(){
    const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;
    // Fit the lawn and the tallest units without distorting the board.
    const aspect=w/h, halfWidth=Math.max(5.5,2.65*aspect),halfHeight=halfWidth/aspect;
    Object.assign(camera,{left:-halfWidth,right:halfWidth,top:halfHeight,bottom:-halfHeight});
    camera.updateProjectionMatrix();renderer.setSize(w,h,false);
  }
  new ResizeObserver(resize).observe(container);resize();
  const ray=new T.Raycaster();
  renderer.domElement.addEventListener('pointerdown',e=>{
    const r=renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);
    const hit=ray.intersectObjects(tiles)[0];if(hit)onTile(hit.object.userData);
  });
  const models=new Map();
  function render(game){
    const active=new Set();
    for(const [items,make] of [[game.plants,plantModel],[game.zombies,zombieModel],[game.shots,shotModel],[game.mowers.filter(m=>m.state!=='spent'),mowerModel]]){
      for(const e of items){
        active.add(e.id);let m=models.get(e.id);
        if(!m){m=make(e.type);models.set(e.id,m);scene.add(m);}
        m.position.set((e.col??e.x)-4,items===game.shots?.65:0,e.row-2);
        if(items===game.plants)m.rotation.z=Math.sin(game.time*2+e.id)*.045;
        if(items===game.zombies){
          m.position.y=Math.abs(Math.sin(game.time*5+e.id))*.035;
          m.userData.legs.children.forEach((leg,i)=>{leg.rotation.z=Math.sin(game.time*5+i*Math.PI)*.24;});
        }
      }
    }
    for(const [id,m] of models)if(!active.has(id)){scene.remove(m);disposeModel(m);models.delete(id);}
    renderer.render(scene,camera);renderSuns(game);
  }
  function clear(){for(const m of models.values()){scene.remove(m);disposeModel(m);}models.clear();for(const b of sunButtons.values())b.remove();sunButtons.clear();}
  return {render,clear};
}
