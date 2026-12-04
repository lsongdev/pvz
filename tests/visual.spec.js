import { test,expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { PNG } from 'pngjs';

test('lawn renders and planting works',async({page},info)=>{
 test.setTimeout(60000);
 const localAssets=new Map();
 page.on('request',request=>{
   const url=new URL(request.url());
   if(url.origin==='http://127.0.0.1:8000' && /\.(js|css)$/.test(url.pathname)){
     localAssets.set(url.pathname,url.searchParams.get('v'));
   }
 });
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async route=>{
   const name=new URL(route.request().url()).pathname.split('/').pop();
   if(!['three.module.js','three.core.js'].includes(name))return route.abort();
   await route.fulfill({body:await readFile(new URL('../node_modules/three/build/'+name,import.meta.url)),contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}});
 });
 await page.addInitScript(()=>{
   if(!localStorage.getItem('pvz.campaign.v1'))localStorage.setItem('pvz.campaign.v1',JSON.stringify({version:1,completed:6,current:6}));
   const Native=window.AudioContext;
   window.audioProbe={contexts:[],notes:0};
   window.AudioContext=class extends Native{
     constructor(...args){super(...args);window.audioProbe.contexts.push(this);}
     createOscillator(){window.audioProbe.notes++;return super.createOscillator();}
   };
 });
 await page.goto('/');
 const install=await page.evaluate(async()=>{
   const manifestLink=document.querySelector('link[rel="manifest"]');
   const manifest=await (await fetch(manifestLink.href)).json();
   const urls=[...manifest.icons.map(icon=>({src:new URL(icon.src,manifestLink.href).href,size:Number(icon.sizes.split('x')[0])})),
     {src:document.querySelector('link[rel="apple-touch-icon"]').href,size:180}];
   const icons=await Promise.all(urls.map(async({src,size})=>{
     const image=new Image();image.src=src;await image.decode();
     return image.naturalWidth===size&&image.naturalHeight===size;
   }));
   return {standalone:manifest.display==='standalone',unlocked:!manifest.orientation,icons};
 });
 expect(install).toEqual({standalone:true,unlocked:true,icons:[true,true,true]});
 const canvas=page.locator('#board canvas');await expect(canvas).toBeVisible();
 // Touch controls opt out of double-tap zoom while retaining pinch zoom.
 for(const selector of ['main','#board canvas','#cards button','#start']){
   expect(await page.locator(selector).first().evaluate(el=>getComputedStyle(el).touchAction)).toBe('manipulation');
 }
 await expect(page.locator('#cards button:visible')).toHaveCount(7);
 const layout=await page.evaluate(()=>{
   const cards=document.querySelector('#cards'),board=document.querySelector('#board');
   const r=cards.getBoundingClientRect(),b=board.getBoundingClientRect();
   const unique=new Set([...cards.children].map(c=>c.dataset.plant)).size===cards.children.length;
   const allFit=cards.scrollWidth<=cards.clientWidth+1;
   const canScroll=getComputedStyle(cards).overflowX==='auto';
   const footer=document.querySelector('.bottom-bar').getBoundingClientRect();
   const wave=document.querySelector('#wave-hud').getBoundingClientRect();
   const progress=document.querySelector('#progress').getBoundingClientRect();
   const actions=document.querySelector('.bottom-actions').getBoundingClientRect();
   const play=document.querySelector('#start').getBoundingClientRect();
   const action=document.querySelector('#reset').getBoundingClientRect();
   return {above:r.bottom<=b.top,unique,allFit,canScroll,cardHeight:cards.firstElementChild.getBoundingClientRect().height,
     playerOrder:play.right<=wave.left+1&&wave.right<=actions.left+1,
     sameHeight:Math.abs(play.height-wave.height)<1&&Math.abs(action.height-wave.height)<1,
     below:footer.top>=b.bottom&&wave.top>=b.bottom&&actions.top>=b.bottom,
     compact:progress.height<=5, separate:wave.right<=actions.left+1};
 });
 expect(layout.above).toBe(true);
 expect(layout.unique).toBe(true);
 expect(layout.allFit).toBe(true);
 expect(layout.canScroll).toBe(true);
 expect(layout.playerOrder).toBe(true);
 expect(layout.sameHeight).toBe(true);
 // Verify the scrolling fallback without adding duplicate production cards.
 const tray=page.locator('#cards');
 expect(await tray.evaluate(el=>{
   const extras=[...el.children].map(c=>c.cloneNode(true));
   el.append(...extras,...extras.map(c=>c.cloneNode(true)));
   const added=[...el.children].slice(7);
   el.scrollLeft=el.scrollWidth;const end=el.scrollLeft;
   added.forEach(c=>c.remove());el.scrollLeft=0;return end;
 })).toBeGreaterThan(0);
 expect(layout.below).toBe(true);
 expect(layout.compact).toBe(true);
 expect(layout.separate).toBe(true);
 expect(layout.cardHeight).toBeGreaterThanOrEqual(44);
 const version=localAssets.get('/style.css');
 expect(version).toBeTruthy();
 for(const path of ['/src/main.js','/src/game.js','/src/scene.js','/src/ui.js','/src/audio.js','/src/models.js','/src/plants.js','/src/zombies.js','/src/levels.js','/src/effects.js','/src/progress.js']){
   expect(localAssets.get(path),path).toBe(version);
 }
 for(const value of localAssets.values())expect(value).toBe(version);
 await expect.poll(async()=>canvas.evaluate(el=>el.width>0&&el.height>0)).toBe(true);
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const fit=await page.evaluate(async version=>{
   const T=await import('three');
   const {fitCamera}=await import('/src/scene.js?v='+version);
   const {width:w,height:h}=document.querySelector('#board').getBoundingClientRect();
   const camera=new T.PerspectiveCamera();
   fitCamera(camera,w,h);
   const screen=(x,y,z)=>{const p=new T.Vector3(x,y,z).project(camera);return [(p.x+1)*w/2,(1-p.y)*h/2];};
   const widthAt=z=>Math.abs(screen(1,0,z)[0]-screen(0,0,z)[0]);
   const bounds=[];
   for(const [xs,ys,zs] of [
     [[-5.55,5.25],[0],[-2.5,2.5]],
     [[-5.45,5.25],[0,1.53],[-2.35,2.35]],
     [[-4.9,4.9],[0,.28],[-2.9,-2.6]]
   ])for(const x of xs)for(const y of ys)for(const z of zs)bounds.push(screen(x,y,z));
   const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0);
   let correct=true;
   for(let row=0;row<5;row++)for(let col=0;col<9;col++){
     const [x,y]=screen(col-4,0,row-2);
     ray.setFromCamera(new T.Vector2(x/w*2-1,1-y/h*2),camera);
     const hit=ray.ray.intersectPlane(plane,new T.Vector3());
     correct&&=!!hit&&Math.abs(hit.x-(col-4))<1e-5&&Math.abs(hit.z-(row-2))<1e-5;
   }
   const direction=camera.getWorldDirection(new T.Vector3());
   const fence=screen(0,.27,-2.83)[1]/h;
   const lawnHeight=(screen(0,0,2.5)[1]-screen(0,0,-2.5)[1])/h;
   return {angle:Math.asin(-direction.y)*180/Math.PI,depth:widthAt(2)/widthAt(-2),
     inside:bounds.every(([x,y])=>x>=0&&x<=w&&y>=0&&y<=h),correct,fence,lawnHeight,wide:w/h>=2.55};
 },version);
 expect(fit.angle).toBeCloseTo(45,3);
 if(fit.wide){expect(fit.fence).toBeLessThan(.18);expect(fit.lawnHeight).toBeGreaterThan(.70);}
 expect(fit.depth).toBeGreaterThan(1.1);
 expect(fit.depth).toBeLessThan(1.3);
 expect(fit.inside).toBe(true);
 expect(fit.correct).toBe(true);
 const lawn=await canvas.screenshot({path:info.outputPath('lawn.png')});
 const pixels=PNG.sync.read(lawn);
 let green=0,bright=0;
 for(let i=0;i<pixels.data.length;i+=4){
   const [r,g,b]=pixels.data.subarray(i,i+3);
   if(g>r+10&&g>b+15)green++;
   if(g>100&&g>r+5&&g>b+12)bright++;
 }
 const total=pixels.width*pixels.height;
 expect(green/total).toBeGreaterThan(.35);expect(bright/total).toBeGreaterThan(.12);
 expect(await page.evaluate(()=>window.audioProbe.contexts.length)).toBe(0);
 await page.getByRole('button',{name:/Peashooter/}).first().click();
 await expect.poll(()=>page.evaluate(()=>window.audioProbe.contexts[0]?.state)).toBe('running');
 await expect.poll(()=>page.evaluate(()=>window.audioProbe.notes)).toBeGreaterThan(0);
 const box=await canvas.boundingBox();
 await canvas.click({position:{x:box.width/2,y:box.height/2}});
 await expect(page.locator('#sun')).toHaveText('☀ 50');
 await expect(page.getByRole('status')).toHaveText('Plant placed.');
 const peaCards=page.locator('[data-plant="pea"]');
 await expect(peaCards).toHaveCount(1);
 expect(await peaCards.evaluateAll(cards=>cards.every(c=>c.disabled&&c.classList.contains('cooling')&&getComputedStyle(c,'::after').right==='0px'))).toBe(true);
 // Status messages must not resize the canvas or move its origin.
 const stableBox=async()=>{
   const current=await canvas.boundingBox();
   for(const key of ['x','y','width','height'])expect(Math.abs(current[key]-box[key]),key).toBeLessThan(1);
 };
 await stableBox();
 await canvas.click({position:{x:box.width/2,y:box.height/2}});
 await expect(page.getByRole('status')).toHaveText('Cannot plant here.');
 await stableBox();
 if(info.project.use.hasTouch){
   const initialScale=await page.evaluate(()=>visualViewport.scale);
   const x=box.x+box.width/2,y=box.y+box.height/2;
   await page.touchscreen.tap(x,y);
   await page.touchscreen.tap(x,y);
   await expect(page.getByRole('status')).toHaveText('Cannot plant here.');
   await page.waitForTimeout(350);
   expect(await page.evaluate(()=>visualViewport.scale)).toBe(initialScale);
   await stableBox();
 }
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const planted=await canvas.screenshot({path:info.outputPath('planted.png')});
 expect(planted.equals(lawn)).toBe(false);
 await page.screenshot({path:info.outputPath('game.png'),fullPage:true});
 await expect.poll(()=>page.evaluate(()=>{
   const root=document.documentElement;
   const board=document.querySelector('#board').getBoundingClientRect();
   const landscape=innerWidth>innerHeight && innerHeight<=600;
   return root.scrollWidth<=innerWidth+1 && root.scrollHeight<=innerHeight+1 &&
     board.width>=innerWidth*.94 &&
     (innerWidth<innerHeight&&innerWidth<=700
       ? board.height>=board.width*.50&&board.height<=board.width*.55&&
         document.querySelector('.bottom-bar').getBoundingClientRect().top-board.bottom<=7
       : board.height>=innerHeight*(landscape?.75:.60));
 })).toBe(true);
 await expect(page.getByRole('button',{name:/Peashooter/}).first()).toBeDisabled();
 await page.getByRole('button',{name:/Shovel/}).click();
 await expect(page.locator('#selection')).toHaveText('Shovel');
 await canvas.click({position:{x:box.width/2,y:box.height/2}});
 await expect(page.getByRole('status')).toHaveText('Plant removed.');
 await stableBox();
 await page.getByRole('button',{name:/Sunflower/}).first().click();
 await canvas.click({position:{x:box.width/2,y:box.height/2}});
 await expect(page.locator('#sun')).toHaveText('☀ 0');
 await page.getByRole('button',{name:'Start wave'}).click();
 const sunToken=page.getByRole('button',{name:'Collect 25 sun'}).first();
 await expect(sunToken).toBeVisible({timeout:15000});
 const play=page.locator('#start');
 await expect(play).toHaveAccessibleName('Pause');
 await play.click();
 await expect(play).toHaveAccessibleName('Resume');
 await expect(page.getByRole('status')).toHaveText('Paused');
 await expect(sunToken).toBeDisabled();
 const pausedSnapshot=await page.evaluate(()=>({
   progress:document.querySelector('#progress').value,
   tokens:[...document.querySelectorAll('.sun-token')].map(e=>[e.style.left,e.style.top]),
   cooldown:document.querySelector('[data-plant="pea"]').style.getPropertyValue('--cooldown')
 }));
 await page.waitForTimeout(700);
 expect(await page.evaluate(()=>({
   progress:document.querySelector('#progress').value,
   tokens:[...document.querySelectorAll('.sun-token')].map(e=>[e.style.left,e.style.top]),
   cooldown:document.querySelector('[data-plant="pea"]').style.getPropertyValue('--cooldown')
 }))).toEqual(pausedSnapshot);
 await play.click();
 await expect(play).toHaveAccessibleName('Pause');
 await sunToken.click();
 await expect(page.locator('#sun')).toHaveText('☀ 25');
 await expect(page.locator('#wave')).toHaveText('Wave 1 / 3',{timeout:20000});
 await expect(page.getByRole('status')).toContainText('zombies');
 await stableBox();
 await page.screenshot({path:info.outputPath('wave.png'),fullPage:true});
 // Exercise model poses and damage states independently of the live game clock.
 const modelChecks=await page.evaluate(async version=>{
   const {plantModel,zombieModel,animatePlant,animateZombie,disposeModel}=await import('/src/models.js?v='+version);
   const pea=plantModel('pea'),nut=plantModel('nut'),flower=plantModel('sunflower'),zombie=zombieModel('cone');
   pea.userData.createdAt=0;nut.userData.createdAt=0;
   animatePlant(pea,{id:1,firedAt:2},2,2);
   animatePlant(nut,{id:2,hp:100},2,2);
   animateZombie(zombie,{id:3,attacking:true,hitAt:2},2,2);
   const T=await import('three');
   const {createEffects}=await import('/src/effects.js?v='+version);
   const scene=new T.Scene(),effects=createEffects(scene);
   effects.resize(100);effects.burst('hit',{x:4,row:2});effects.update(.01);
   const cloud=scene.children[0],visible=cloud.geometry.drawRange.count===9 && cloud.material.size===10;
   effects.update(1);const expired=cloud.geometry.drawRange.count===0;
   cloud.geometry.dispose();cloud.material.dispose();
   const direction=(model,name)=>model.getObjectByName(name).getWorldDirection(new T.Vector3());
   const facing=direction(pea,'muzzle').x>.8&&direction(nut,'face').x>.8&&direction(zombie,'face').x<-.8;
   const decorative=direction(flower,'flower-disk').z>.95&&!flower.getObjectByName('eye');
   const singleEye=model=>{let count=0;model.traverse(e=>{if(e.name==='eye')count++;});return count===1;};
   const oneEye=singleEye(pea)&&pea.getObjectByName('eye').scale.z<.3;
   const extras=['snow','repeater','cherry','mine'].map(plantModel);
   const runner=zombieModel('runner');
   const extraModels=[...extras,runner].every(model=>model.children.length>0);
   [...extras,runner].forEach(disposeModel);
   const subtleEyes=[nut,zombie].every(model=>{const eye=model.getObjectByName('eye');return eye&&eye.scale.z<.3;});
   const checks=[facing,decorative,oneEye,extraModels,subtleEyes,visible,expired,pea.userData.head.position.x<0,nut.userData.cracks.every(c=>c.visible),
     zombie.userData.legs.every(l=>l.rotation.z===0),zombie.userData.arms.some(a=>a.rotation.z!==0)];
   [pea,nut,flower,zombie].forEach(disposeModel);return checks;
 },version);
 expect(modelChecks).toEqual([true,true,true,true,true,true,true,true,true,true,true]);
 await page.getByRole('button',{name:'Restart'}).click();
 await expect(page.locator('#sun')).toHaveText('☀ 150');
 const music=page.getByRole('button',{name:'Music',exact:true});
 const effects=page.getByRole('button',{name:'Sound effects'});
 await music.click();await effects.click();
 await expect(music).toHaveAttribute('aria-pressed','false');
 await expect(effects).toHaveAttribute('aria-pressed','false');
 await page.reload();
 await expect(music).toHaveAttribute('aria-pressed','false');
 await expect(effects).toHaveAttribute('aria-pressed','false');
 // Campaign selection is available from the unchanged battle layout.
 await page.getByRole('button',{name:'Choose level'}).click();
 const list=page.locator('#level-list');
 await expect(list.locator('button')).toHaveCount(8);
 await expect(list.locator('button').last()).toBeDisabled();
 await list.locator('button').first().click();
 await expect(page.locator('#levels')).toHaveText('1-1');
 await expect(page.locator('#cards button:visible')).toHaveCount(1);
 await expect(page.locator('#sun')).toHaveText('☀ 150');
 await page.reload();
 await expect(page.locator('#levels')).toHaveText('1-1');
 await expect(page.locator('#cards button:visible')).toHaveCount(1);
 expect(errors).toEqual([]);
});
