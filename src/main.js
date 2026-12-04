import { createGame,plant,start,update } from './game.js';
import { createScene } from './scene.js';
import { createUI } from './ui.js';
let game=createGame();
const ui=createUI({onStart(){start(game);ui.message('');},onReset(){game=createGame();scene.clear();ui.message('');}});
const scene=createScene(document.querySelector('#board'),({row,col})=>{
  ui.message(plant(game,ui.selected,row,col)?'Plant placed.':'Cannot plant here.');
});
let previous=performance.now(),accumulator=0;
function frame(now){
  accumulator+=Math.min(.1,Math.max(0,(now-previous)/1000));previous=now;
  while(accumulator>=1/60){update(game,1/60);accumulator-=1/60;}
  scene.render(game);ui.update(game);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
