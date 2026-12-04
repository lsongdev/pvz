import { plants } from './plants.js?v=20261205.10';
import { zombies } from './zombies.js?v=20261205.10';
import { lawn, schedule } from './levels.js?v=20261205.10';

export const ROWS = 5, COLS = 9;
const playable = g => g.phase === 'ready' || g.phase === 'running';
const validTile = (row,col) => Number.isInteger(row) && Number.isInteger(col) &&
  row >= 0 && row < ROWS && col >= 0 && col < COLS;
export function createGame(level=lawn) {
  return { level, schedule:schedule(level), wave:0, sun:level.initialSun??150, plants:[], zombies:[], shots:[],
    suns:[], mowers:Array.from({length:ROWS},(_,row)=>({id:row+1,row,x:-.85,state:'ready'})),
    cooldowns:{}, phase:'ready', time:0, spawn:0, nextId:ROWS+1, nextSun:3, skyCount:0 };
}
export function remainingCooldown(g,type) {
  return Math.max(0,(g.cooldowns[type] ?? 0)-g.time);
}
export function plant(g,type,row,col) {
  if (!Object.hasOwn(plants,type) || !playable(g) || !validTile(row,col) ||
      (g.level.seeds&&!g.level.seeds.includes(type))) return false;
  const spec=plants[type];
  if (g.sun<spec.cost || remainingCooldown(g,type)>0 ||
      g.plants.some(p=>p.row===row && p.col===col)) return false;
  g.sun-=spec.cost;
  g.cooldowns[type]=g.time+spec.cooldown;
  g.plants.push({id:g.nextId++,type,row,col,hp:spec.hp,timer:0});
  return true;
}
export function removePlant(g,row,col) {
  if (!playable(g) || !validTile(row,col)) return false;
  const i=g.plants.findIndex(p=>p.row===row && p.col===col);
  if(i<0)return false;
  g.plants.splice(i,1);
  return true;
}
function dropSun(g,x,row,source,value=25) {
  const fall=source==='sky'?1.5:.45;
  g.suns.push({id:g.nextId++,x,row,source,value,born:g.time,fall,expires:g.time+fall+10});
}
export function collectSun(g,id) {
  if(g.phase!=='running')return false;
  const i=g.suns.findIndex(s=>s.id===id && s.expires>g.time);
  if(i<0)return false;
  g.sun+=g.suns[i].value;g.suns.splice(i,1);
  return true;
}
export function start(g) {
  if(g.phase==='ready'||g.phase==='paused')g.phase='running';
}
export function pause(g){
  if(g.phase==='running')g.phase='paused';
}
function fire(g,p,spec,emit){
  p.firedAt=g.time;
  g.shots.push({id:g.nextId++,type:spec.slow?'ice':'pea',row:p.row,x:p.col+.35,damage:spec.damage,slow:spec.slow||0});
  emit('shoot',{x:p.col+.35,row:p.row});
}
function explode(g,p,spec,emit){
  p.hp=0;
  emit('explode',{x:p.col,row:p.row});
  for(const z of g.zombies){
    if(z.hp<=0 || Math.abs(z.row-p.row)>spec.radiusRows || Math.abs(z.x-p.col)>spec.radiusX)continue;
    z.hp-=spec.blast;z.hitAt=g.time;
    emit(z.hp<=0?'zombieDown':'hit',{x:z.x,row:z.row});
  }
}
export function update(g,dt,emit=()=>{}) {
  if(g.phase!=='running')return;
  g.time+=dt;
  g.suns=g.suns.filter(s=>s.expires>g.time);
  while(g.time>=g.nextSun){
    const n=g.skyCount++;
    dropSun(g,1+(n*3+5)%7,(n*2+1)%ROWS,'sky');
    g.nextSun+=5;
  }
  while(g.spawn<g.schedule.length && g.time>=g.schedule[g.spawn].at){
    const entry=g.schedule[g.spawn++];
    if(entry.wave!==g.wave){g.wave=entry.wave;emit('wave');}
    g.zombies.push({id:g.nextId++,type:entry.type,row:entry.row,x:COLS-.15,hp:zombies[entry.type].hp});
    emit('spawn');
  }
  for(const p of g.plants){
    const spec=plants[p.type];p.timer+=dt;
    if(p.hp<=0)continue;
    if(spec.fuse!==undefined){
      if(p.timer>=spec.fuse)explode(g,p,spec,emit);
      continue;
    }
    if(spec.arm!==undefined){
      if(!p.armed && p.timer>=spec.arm){p.armed=true;emit('armed',{x:p.col,row:p.row});}
      if(p.armed && g.zombies.some(z=>z.hp>0 && z.row===p.row && Math.abs(z.x-p.col)<=.65))
        explode(g,p,spec,emit);
      continue;
    }
    if(p.followUp!==undefined && g.time>=p.followUp){delete p.followUp;fire(g,p,spec,emit);}
    if(spec.sun && p.timer>=spec.interval){
      p.timer-=spec.interval;p.producedAt=g.time;dropSun(g,Math.min(COLS-.5,p.col+.45),p.row,'plant',spec.sun);
    }
    if(spec.damage && p.timer>=spec.interval &&
        g.zombies.some(z=>z.row===p.row && z.x>p.col && z.hp>0)){
      p.timer=0;fire(g,p,spec,emit);
      if(spec.burst>1)p.followUp=g.time+.18;
    }
  }
  for(const shot of g.shots){
    const next=shot.x+4*dt;
    const target=g.zombies.filter(z=>z.hp>0 && z.row===shot.row &&
      z.x>=shot.x-.18 && z.x<=next+.18).sort((a,b)=>a.x-b.x)[0];
    if(target){
      target.hp-=shot.damage;target.hitAt=g.time;shot.dead=true;
      if(shot.slow && target.hp>0){target.slowUntil=g.time+shot.slow;emit('freeze',{x:target.x,row:target.row});}
      emit(target.hp<=0?'zombieDown':'hit',{x:target.x,row:target.row});
    }
    shot.x=next;
  }
  g.shots=g.shots.filter(s=>!s.dead && s.x<COLS+1);
  for(const z of g.zombies){
    if(z.hp<=0)continue;
    const spec=zombies[z.type];
    const p=g.plants.filter(p=>p.hp>0 && p.row===z.row && z.x>=p.col && z.x<=p.col+.65)
      .sort((a,b)=>b.col-a.col)[0];
    z.attacking=Boolean(p);
    const speedFactor=(z.slowUntil??0)>g.time?.5:1;
    if(p){p.hp-=spec.damage*dt*speedFactor;p.damagedAt=g.time;emit(p.hp<=0?'plantDown':'bite',{x:p.col,row:p.row});}
    else z.x-=spec.speed*dt*speedFactor;
    const mower=g.mowers[z.row];
    if(z.x<=-.45 && mower.state==='ready'){mower.state='running';emit('mower',{x:mower.x,row:mower.row});}
  }
  for(const m of g.mowers){
    if(m.state!=='running')continue;
    const previous=m.x;m.x+=4.5*dt;
    for(const z of g.zombies){
      if(z.hp>0 && z.row===m.row && z.x>=previous-.45 && z.x<=m.x+.55){
        z.hp=0;emit('zombieDown',{x:z.x,row:z.row});
      }
    }
    if(m.x>COLS+.5)m.state='spent';
  }
  if(g.zombies.some(z=>z.hp>0 && z.x<-.85))g.phase='lost';
  g.plants=g.plants.filter(p=>p.hp>0);
  g.zombies=g.zombies.filter(z=>z.hp>0);
  if(g.phase==='running' && g.spawn===g.schedule.length && !g.zombies.length)g.phase='won';
  if(g.phase!=='running')emit(g.phase);
}
