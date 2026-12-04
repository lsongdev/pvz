import { createGame,plant,start,pause,update,removePlant,collectSun } from './game.js?v=20261205.8';
import { createScene } from './scene.js?v=20261205.8';
import { createUI } from './ui.js?v=20261205.8';
import { createAudio } from './audio.js?v=20261205.8';

import { campaign } from './levels.js?v=20261205.8';
import { loadProgress,saveProgress,selectLevel,completeLevel,canPlay } from './progress.js?v=20261205.8';

let progress=loadProgress();
let game=createGame(campaign[progress.current]);
const audio=createAudio();
// Browsers require a trusted user gesture before starting audio.
document.addEventListener('pointerdown',audio.unlock,{capture:true});
document.addEventListener('click',audio.unlock,{capture:true});
document.addEventListener('keydown',audio.unlock,{capture:true});
for(const [id,key,toggle] of [['music','musicEnabled','toggleMusic'],['effects','effectsEnabled','toggleEffects']]){
  const button=document.getElementById(id);
  const sync=()=>button.setAttribute('aria-pressed',String(audio[key]));
  sync();
  button.addEventListener('click',()=>{audio[toggle]();sync();});
}
const ui=createUI({
  onStart(){
    if(game.phase==='running'){pause(game);audio.tick(game.phase);}
    else{start(game);ui.message('');audio.play('start');}
    accumulator=0;ui.update(game,progress);
  },
  onReset(){openLevel(progress.current);},
  onLevels(){if(game.phase==='running')pause(game);accumulator=0;ui.showLevels(progress);},
  onLevel:openLevel,
  onNext(){if(game.phase==='won')openLevel(progress.current+1);}
});
document.querySelector('#cards').addEventListener('click',()=>audio.play('select'));
const scene=createScene(document.querySelector('#board'),({row,col})=>{
  if(game.phase==='paused')return;
  const digging=ui.selected==='shovel';
  const placed=digging?removePlant(game,row,col):plant(game,ui.selected,row,col);
  audio.play(placed?(digging?'shovel':'plant'):'invalid');
  if(placed)scene.effect(digging?'shovel':'plant',{x:col,row});
  ui.message(placed?(digging?'Plant removed.':'Plant placed.'):(digging?'No plant here.':'Cannot plant here.'),game.time);
},id=>{
  const token=game.suns.find(s=>s.id===id);
  if(collectSun(game,id)){audio.play('sun');scene.effect('sun',token);ui.message('Sun collected!',game.time);}
});
let previous=performance.now(),accumulator=0;
function openLevel(index){
  if(!canPlay(progress,index))return;
  progress=selectLevel(progress,index);saveProgress(progress);
  game=createGame(campaign[index]);accumulator=0;scene.clear();ui.reset();ui.update(game,progress);audio.play('select');
}
ui.update(game,progress);
function frame(now){
  const dt=Math.min(.1,Math.max(0,(now-previous)/1000));previous=now;accumulator+=dt;
  while(accumulator>=1/60){update(game,1/60,(name,event)=>{
    audio.play(name);scene.effect(name,event);
    if(name==='won'){progress=completeLevel(progress,progress.current);saveProgress(progress);}
  });accumulator-=1/60;}
  audio.tick(game.phase);
  scene.render(game,game.phase==='paused'?0:dt);ui.update(game,progress);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
