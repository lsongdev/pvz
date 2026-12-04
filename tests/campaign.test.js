import {test} from 'node:test';
import assert from 'node:assert/strict';
import {campaign,schedule} from '../src/levels.js';
import {plants} from '../src/plants.js';
import {zombies} from '../src/zombies.js';
import {createGame,plant,start,update} from '../src/game.js';
import {SAVE_KEY,normalizeProgress,canPlay,selectLevel,completeLevel,loadProgress,saveProgress} from '../src/progress.js';

test('eight unique levels progressively unlock existing plants and have valid wave data',()=>{
 assert.equal(campaign.length,8);
 assert.equal(new Set(campaign.map(l=>l.id)).size,8);
 assert.deepEqual(campaign[0].seeds,['pea']);
 assert.equal(campaign.at(-1).seeds.length,Object.keys(plants).length);
 campaign.forEach((l,i)=>{
   assert.ok(l.waves.length>=2);
   if(i)assert.ok(campaign[i-1].seeds.every(t=>l.seeds.includes(t)));
   assert.ok(l.seeds.every(t=>Object.hasOwn(plants,t)));
   const s=schedule(l);
   assert.ok(s.every((e,j)=>Object.hasOwn(zombies,e.type)&&e.row>=0&&e.row<5&&e.at>=0&&(!j||e.at>=s[j-1].at)));
 });
 assert.ok(schedule(campaign.at(-1)).length>schedule(campaign[0]).length);
});
test('locked levels and plants are rejected; first level can be won with one pea',()=>{
 let p=normalizeProgress(null);
 assert.equal(canPlay(p,1),false);
 assert.equal(selectLevel(p,1),p);
 assert.equal(completeLevel(p,1),p);
 const g=createGame(campaign[0]);
 assert.equal(plant(g,'sunflower',2,1),false);
 assert.equal(plant(g,'pea',2,1),true);
 start(g);
 for(let i=0;i<60*90&&g.phase==='running';i++)update(g,1/60);
 assert.equal(g.phase,'won');
 p=completeLevel(p,0);assert.equal(p.completed,1);assert.equal(canPlay(p,1),true);
 p=selectLevel(p,1);assert.equal(p.current,1);
 assert.equal(plant(createGame(campaign[1]),'sunflower',2,1),true);
});
test('local progress survives reload, replays do not regress, corrupt saves recover',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 let p=loadProgress(storage);
 for(let i=0;i<8;i++){p=selectLevel(p,i);p=completeLevel(p,i);}
 assert.equal(p.completed,8);
 p=completeLevel(selectLevel(p,0),0);assert.equal(p.completed,8);
 assert.equal(saveProgress(p,storage),true);assert.deepEqual(loadProgress(storage),p);
 map.set(SAVE_KEY,'invalid');assert.deepEqual(loadProgress(storage),normalizeProgress(null));
 assert.deepEqual(normalizeProgress({version:1,completed:99,current:99}),{version:1,completed:8,current:7});
 assert.equal(saveProgress(p,{setItem(){throw Error('blocked');}}),false);
});
