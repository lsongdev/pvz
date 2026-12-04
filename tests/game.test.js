import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame,plant,start,update } from '../src/game.js';
test('planting costs sun and rejects duplicate or invalid tiles',()=>{
 const g=createGame();assert.equal(plant(g,'pea',2,4),true);
 assert.equal(g.sun,50);assert.equal(plant(g,'nut',2,4),false);
 assert.equal(plant(g,'pea',1,1),false);assert.equal(plant(g,'nut',-1,1),false);
 assert.equal(plant(g,'nut',1,1),true);assert.equal(g.sun,0);
});
test('waves, sun and loss',()=>{
 const g=createGame();start(g);
 for(let i=0;i<60*6;i++)update(g,1/60);
 assert.ok(g.zombies.length>0);assert.ok(g.sun>150);
 for(let i=0;i<60*40;i++)update(g,1/60);
 assert.equal(g.phase,'lost');
});
test('sunflower generates sun and pea damages enemies',()=>{
 const g=createGame();plant(g,'sunflower',0,0);plant(g,'pea',0,4);start(g);
 for(let i=0;i<60*10;i++)update(g,1/60);
 assert.ok(g.sun>=50);assert.ok(!g.zombies.some(z=>z.row===0&&z.type==='basic'&&z.hp===100));
});

test('simulation emits audio-independent game events',()=>{
 const g=createGame(), events=[];
 plant(g,'pea',0,4); start(g);
 for(let i=0;i<60*10;i++)update(g,1/60,e=>events.push(e));
 for(const name of ['spawn','sun','shoot','hit'])assert.ok(events.includes(name),name);
});
