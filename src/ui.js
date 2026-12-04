import { plants } from './plants.js?v=20261204.1';
export function createUI({onStart,onReset}){
  let selected='pea';
  const cards=document.querySelector('#cards');
  const buttons=Object.entries(plants).map(([type,spec])=>{
    const b=document.createElement('button');
    b.className='plant';b.dataset.plant=type;
    b.textContent=spec.icon+' '+spec.name;
    const cost=document.createElement('span');cost.textContent='☀ '+spec.cost;b.append(cost);
    b.addEventListener('click',()=>{selected=type;select();});
    cards.append(b);return b;
  });
  function select(){buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.plant===selected)));}
  select();
  const sun=document.querySelector('#sun'),status=document.querySelector('#status'),start=document.querySelector('#start');
  start.addEventListener('click',onStart);document.querySelector('#reset').addEventListener('click',onReset);
  let notice='';
  return {
    get selected(){return selected;},
    message(text){notice=text;},
    update(g){
      const amount='☀ '+g.sun;if(sun.textContent!==amount)sun.textContent=amount;
      start.disabled=g.phase!=='ready';
      const text=g.phase==='won'?'Victory!':g.phase==='lost'?'The lawn has fallen.':
        notice|| (g.phase==='ready'?'Choose a plant and a lawn tile.':'Wave '+g.spawn+' / 10 · '+g.zombies.length+' zombies');
      if(status.textContent!==text)status.textContent=text;
    }
  };
}
