import { plants } from './plants.js?v=20261205.3';
import { remainingCooldown } from './game.js?v=20261205.3';
export function createUI({onStart,onReset}){
  let selected='pea',notice='',noticeUntil=0;
  const selection=document.querySelector('#selection');
  const cards=document.querySelector('#cards');
  // Temporary repeated cards to preview an expanded seed tray.
  const entries=Object.entries(plants);
  const buttons=[...entries,...entries,...entries].map(([type,spec])=>{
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
    update(g){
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
      const text=ended?(g.phase==='won'?'Victory!':'The lawn has fallen.'):
        paused?'Paused':
        notice&&g.time<noticeUntil?notice:
        g.phase==='ready'?'Choose plants, then start.':g.zombies.length+' zombies · '+g.suns.length+' sun to collect';
      setText(status,text);
      result.hidden=!ended;
      if(ended){
        setText(resultTitle,g.phase==='won'?'Victory!':'The lawn has fallen.');
        setText(resultText,g.spawn+' / '+g.schedule.length+' zombies arrived · '+g.mowers.filter(m=>m.state==='ready').length+' mowers saved');
      }
    }
  };
}
