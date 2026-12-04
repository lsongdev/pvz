import { plants } from './plants.js?v=20261205.10';
import { remainingCooldown } from './game.js?v=20261205.10';
import { campaign } from './levels.js?v=20261205.10';
import { canPlay } from './progress.js?v=20261205.10';
export const VICTORY_DELAY=1.8;
export function resultVisible(phase,elapsed){
  return phase==='lost'||(phase==='won'&&elapsed>=VICTORY_DELAY);
}
export function createUI({onStart,onReset,onLevels,onLevel,onNext}){
  let selected='pea',notice='',noticeUntil=0;
  const selection=document.querySelector('#selection');
  const cards=document.querySelector('#cards');
  const buttons=Object.entries(plants).map(([type,spec])=>{
    const b=document.createElement('button');b.type='button';b.className='plant';b.dataset.plant=type;b.title=spec.name+' — '+spec.description;
    b.setAttribute('aria-label',spec.name+' · '+spec.cost+' sun');
    const name=document.createElement('span');name.className='plant-icon';name.textContent=spec.icon;name.setAttribute('aria-hidden','true');
    const cost=document.createElement('span');cost.className='plant-cost';cost.textContent='☀ '+spec.cost;
    const timer=document.createElement('span');timer.className='cooldown-label';
    b.append(name,cost,timer);
    b.addEventListener('click',()=>{selected=type;select();});
    cards.append(b);return b;
  });
  const shovel=document.querySelector('#shovel');
  shovel.addEventListener('click',()=>{selected=selected==='shovel'?'pea':'shovel';select();});
  function select(){
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.plant===selected)));
    shovel.setAttribute('aria-pressed',String(selected==='shovel'));
    selection.textContent=selected==='shovel'?'Shovel':plants[selected].name;
    selection.title=selected==='shovel'?'Remove a plant':plants[selected].description;
  }
  select();
  const levelButton=document.querySelector('#levels'),levelDialog=document.querySelector('#level-dialog');
  const levelList=document.querySelector('#level-list'),nextLevel=document.querySelector('#next-level');
  const reward=document.querySelector('#result-reward');
  levelButton.addEventListener('click',onLevels);
  document.querySelector('#result-levels').addEventListener('click',onLevels);
  document.querySelector('#close-levels').addEventListener('click',()=>levelDialog.close());
  nextLevel.addEventListener('click',onNext);
  let shownLevel;
  const playIcon=document.querySelector('#play-icon');
  const sun=document.querySelector('#sun'),status=document.querySelector('#status'),
    start=document.querySelector('#start'),wave=document.querySelector('#wave'),
    progress=document.querySelector('#progress'),result=document.querySelector('#result'),
    resultTitle=document.querySelector('#result-title'),resultText=document.querySelector('#result-text');
  start.addEventListener('click',onStart);
  document.querySelector('#reset').addEventListener('click',onReset);
  document.querySelector('#play-again').addEventListener('click',onReset);
  function setText(el,text){if(el.textContent!==text)el.textContent=text;}
  return {
    get selected(){return selected;},
    message(text,time=0){notice=text;noticeUntil=time+2.5;},
    reset(){selected='pea';notice='';noticeUntil=0;cards.scrollLeft=0;select();},
    showLevels(progress){
      document.querySelector('#campaign-progress').textContent=progress.completed+' / '+campaign.length+' levels completed';
      levelList.replaceChildren();
      campaign.forEach((level,index)=>{
        const b=document.createElement('button');b.type='button';b.className='level-card';
        b.disabled=!canPlay(progress,index);
        b.setAttribute('aria-current',String(index===progress.current));
        b.title=level.description;
        const id=document.createElement('strong');id.textContent=level.id;
        const name=document.createElement('span');name.textContent=level.name;
        const state=document.createElement('span');state.className='level-state';
        state.textContent=index<progress.completed?'✓ Completed':b.disabled?'Locked':'Available';
        b.append(id,name,state);b.addEventListener('click',()=>{levelDialog.close();onLevel(index);});
        levelList.append(b);
      });
      if(!levelDialog.open)levelDialog.showModal();
    },
    update(g,progressState,resultAge=0){
      if(shownLevel!==g.level){
        shownLevel=g.level;
        levelButton.textContent=g.level.id||'Practice';
        levelButton.title=(g.level.id||'Practice')+' · '+g.level.name+' — Choose level';
        for(const b of buttons)b.hidden=!!g.level.seeds&&!g.level.seeds.includes(b.dataset.plant);
      }
      const ended=g.phase==='won'||g.phase==='lost';
      const paused=g.phase==='paused',running=g.phase==='running';
      setText(sun,'☀ '+g.sun);start.disabled=ended;shovel.disabled=ended||paused;
      const playLabel=running?'Pause':paused?'Resume':'Start wave';
      start.setAttribute('aria-label',playLabel);start.title=playLabel;
      setText(playIcon,running?'❚❚':'▶');
      document.querySelector('#board').classList.toggle('paused',paused);
      for(const b of buttons){
        const type=b.dataset.plant,spec=plants[type],left=remainingCooldown(g,type);
        b.disabled=ended||paused||left>0||g.sun<spec.cost;
        const remaining=Math.min(100,left/spec.cooldown*100);
        b.style.setProperty('--cooldown',remaining.toFixed(1)+'%');
        b.style.setProperty('--recharge',(100-remaining).toFixed(1)+'%');
        b.classList.toggle('cooling',left>0);
        setText(b.querySelector('.cooldown-label'),left>0?Math.ceil(left)+'s':'');
      }
      const next=g.level.waves[g.wave],until=next?Math.max(0,next.at-g.time):Infinity;
      const warning=g.phase==='running' && g.wave>0 && until<=5;
      const final=g.wave===g.level.waves.length;
      setText(wave,g.phase==='ready'?'Prepare your lawn':
        warning?(g.wave===g.level.waves.length-1?'Final wave incoming!':'Big wave incoming!'):
        g.wave===0?'First wave in '+Math.ceil(until)+'s':
        (final?'Final wave':'Wave '+g.wave+' / '+g.level.waves.length));
      wave.classList.toggle('warning',warning);
      progress.max=g.schedule.length;progress.value=g.spawn;
      const text=ended?(g.phase==='won'?(resultAge<VICTORY_DELAY?'All zombies defeated!':'Victory!'):'The lawn has fallen.'):
        paused?'Paused':
        notice&&g.time<noticeUntil?notice:
        g.phase==='ready'?'Choose plants, then start.':g.zombies.length+' zombies · '+g.suns.length+' sun to collect';
      setText(status,text);
      result.hidden=!resultVisible(g.phase,resultAge);
      if(!result.hidden){
        const won=g.phase==='won',index=progressState.current;
        const next=campaign[index+1];
        nextLevel.hidden=!won||!next;
        setText(resultTitle,won?(next?'Level '+g.level.id+' complete!':'Chapter complete!'):'The lawn has fallen.');
        setText(resultText,g.spawn+' / '+g.schedule.length+' zombies arrived · '+g.mowers.filter(m=>m.state==='ready').length+' mowers saved');
        const unlocked=won&&next?next.seeds.filter(type=>!g.level.seeds.includes(type)):[];
        reward.hidden=!unlocked.length;
        setText(reward,unlocked.map(type=>plants[type].icon+' '+plants[type].name).join(', ')+(unlocked.length?' available next level':''));
      }
    }
  };
}
