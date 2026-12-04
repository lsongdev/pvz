import { createGame,plant,start,update,removePlant,collectSun } from './game.js?v=20261204.2';
import { createScene } from './scene.js?v=20261204.2';
import { createUI } from './ui.js?v=20261204.2';
import { createAudio } from './audio.js?v=20261204.2';

let game=createGame();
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
  onStart(){start(game);ui.message('');audio.play('start');},
  onReset(){game=createGame();scene.clear();ui.reset();audio.play('select');}
});
document.querySelector('#cards').addEventListener('click',()=>audio.play('select'));
const scene=createScene(document.querySelector('#board'),({row,col})=>{
    const digging=ui.selected==='shovel';
  const placed=digging?removePlant(game,row,col):plant(game,ui.selected,row,col);
  audio.play(placed?(digging?'shovel':'plant'):'invalid');
  ui.message(placed?(digging?'Plant removed.':'Plant placed.'):(digging?'No plant here.':'Cannot plant here.'),game.time);
},id=>{
  if(collectSun(game,id)){audio.play('sun');ui.message('Sun collected!',game.time);}
});
let previous=performance.now(),accumulator=0;
function frame(now){
  accumulator+=Math.min(.1,Math.max(0,(now-previous)/1000));previous=now;
  while(accumulator>=1/60){update(game,1/60,audio.play);accumulator-=1/60;}
  audio.tick(game.phase);
  scene.render(game);ui.update(game);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
