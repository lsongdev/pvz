import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame,plant,start,pause,update,removePlant,collectSun,remainingCooldown } from '../src/game.js';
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

test('snow pea slows movement and biting, then expires',()=>{
 const g=createGame();g.sun=500;plant(g,'snow',2,3);start(g);
 const z={id:800,type:'basic',row:2,x:5,hp:500};g.zombies.push(z);
 advance(g,2);assert.ok(z.slowUntil>g.time);
 const x=z.x;advance(g,.5);assert.ok(Math.abs((x-z.x)-.075)<.005);
 removePlant(g,2,3);g.shots=[];advance(g,5);
 const before=z.x;advance(g,.5);assert.ok(Math.abs((before-z.x)-.15)<.005);
});
test('repeater launches two distinct projectiles per attack',()=>{
 const g=createGame();g.sun=500;plant(g,'repeater',0,1);start(g);
 g.zombies.push({id:801,type:'basic',row:0,x:8,hp:500});
 const events=[];advance(g,1.5,name=>events.push(name));
 assert.equal(events.filter(n=>n==='shoot').length,2);
 assert.equal(g.shots.length,2);assert.ok(g.shots[0].x>g.shots[1].x);
});
test('cherry explodes once in neighboring lanes and consumes itself',()=>{
 const g=createGame();g.sun=500;plant(g,'cherry',2,4);start(g);
 g.zombies.push({id:810,type:'bucket',row:1,x:4,hp:300},
   {id:811,type:'basic',row:3,x:5,hp:100},{id:812,type:'basic',row:0,x:4,hp:100});
 const events=[];advance(g,.8,n=>events.push(n));
 assert.equal(g.plants.length,0);assert.deepEqual(g.zombies.map(z=>z.id),[812]);
 assert.equal(events.filter(n=>n==='explode').length,1);
});
test('mine arms before triggering, runner travels faster',()=>{
 const g=createGame({waves:[{at:100,enemies:[[0,'basic',0]]}]});plant(g,'mine',2,4);start(g);
 advance(g,7.9);assert.equal(Boolean(g.plants[0].armed),false);
 advance(g,.2);assert.equal(g.plants[0].armed,true);
 g.zombies.push({id:820,type:'basic',row:2,x:4.5,hp:100},
   {id:821,type:'runner',row:0,x:8,hp:90},{id:822,type:'basic',row:1,x:8,hp:100});
 advance(g,.5);assert.equal(g.plants.length,0);assert.ok(!g.zombies.some(z=>z.id===820));
 assert.ok(g.zombies.find(z=>z.id===821).x<g.zombies.find(z=>z.id===822).x);
});

test('pause freezes simulation and rejects actions until resume',()=>{
 const g=createGame();plant(g,'pea',0,1);start(g);advance(g,3.2);
 const token=g.suns[0].id;pause(g);assert.equal(g.phase,'paused');
 const snapshot=structuredClone(g);
 advance(g,10);assert.equal(plant(g,'nut',2,1),false);
 assert.equal(removePlant(g,0,1),false);assert.equal(collectSun(g,token),false);
 assert.deepEqual(g,snapshot);
 start(g);assert.equal(g.phase,'running');assert.equal(collectSun(g,token),true);
 advance(g,1);assert.ok(g.time>snapshot.time);
});
