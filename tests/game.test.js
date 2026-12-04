import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame,plant,start,update,removePlant,collectSun,remainingCooldown } from '../src/game.js';
const advance=(g,seconds,emit)=>{for(let i=0;i<Math.round(seconds*60);i++)update(g,1/60,emit);};
test('planting costs sun, rejects duplicates, respects cooldown and shovel',()=>{
 const g=createGame();assert.equal(plant(g,'pea',2,4),true);
 assert.equal(g.sun,50);assert.equal(plant(g,'nut',2,4),false);
 assert.equal(plant(g,'pea',1,1),false);assert.equal(plant(g,'nut',-1,1),false);
 assert.equal(plant(g,'nut',1,1),true);assert.equal(g.sun,0);
 assert.equal(removePlant(g,1,1),true);assert.equal(removePlant(g,1,1),false);
 g.sun=150;assert.equal(plant(g,'pea',1,1),false);
 start(g);advance(g,4.1);assert.equal(remainingCooldown(g,'pea'),0);
 assert.equal(plant(g,'pea',1,1),true);
});
test('sky and sunflower sun must be collected and expire',()=>{
 const g=createGame();plant(g,'sunflower',0,0);start(g);
 advance(g,6.1);assert.equal(g.sun,100);
 assert.ok(g.suns.some(s=>s.source==='sky'));assert.ok(g.suns.some(s=>s.source==='plant'));
 const id=g.suns.find(s=>s.source==='sky').id;
 assert.equal(collectSun(g,id),true);assert.equal(g.sun,125);assert.equal(collectSun(g,id),false);
 const other=g.suns.find(s=>s.source==='plant').id;
 advance(g,11);assert.equal(collectSun(g,other),false);
});
test('mower clears its lane once, a later breach loses',()=>{
 const g=createGame();start(g);
 g.zombies.push({id:99,type:'basic',row:0,x:-.44,hp:100},{id:100,type:'cone',row:0,x:2,hp:180});
 advance(g,3);assert.equal(g.mowers[0].state,'spent');assert.equal(g.zombies.length,0);
 g.zombies.push({id:101,type:'basic',row:0,x:-.84,hp:100});
 advance(g,.2);assert.equal(g.phase,'lost');
});
test('scheduled waves, combat events and victory',()=>{
 const level={waves:[{at:1,enemies:[[0,'basic',0]]},{at:5,enemies:[[0,'basic',0]]}]};
 const g=createGame(level),events=[];
 plant(g,'pea',0,4);start(g);
 advance(g,25,e=>events.push(e));
 assert.equal(g.spawn,2);assert.equal(g.wave,2);assert.equal(g.phase,'won');
 for(const name of ['wave','spawn','shoot','hit','zombieDown','won'])assert.ok(events.includes(name),name);
});

test('combat reports visual coordinates and attack state',()=>{
 const g=createGame();plant(g,'pea',0,4);plant(g,'nut',0,5);start(g);
 g.zombies.push({id:900,type:'basic',row:0,x:5.5,hp:100});
 const events=[];advance(g,1.5,(name,event)=>events.push({name,event}));
 assert.equal(g.zombies[0].attacking,true);
 assert.ok(g.plants.find(p=>p.type==='nut').damagedAt>0);
 assert.ok(g.plants.find(p=>p.type==='pea').firedAt>0);
 for(const name of ['shoot','hit','bite']){
   const e=events.find(e=>e.name===name)?.event;
   assert.ok(Number.isFinite(e?.x)&&e.row===0,name);
 }
});
