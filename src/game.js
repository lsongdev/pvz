import { plants } from './plants.js?v=20261204.1';
import { zombies } from './zombies.js?v=20261204.1';

export const ROWS = 5, COLS = 9;
export function createGame() {
  return { sun: 150, plants: [], zombies: [], shots: [], phase: 'ready',
    time: 0, spawn: 0, nextId: 1, nextSun: 5 };
}
export function plant(game, type, row, col) {
  const spec = plants[type];
  if (!Object.hasOwn(plants,type) || !['ready','running'].includes(game.phase) ||
      !Number.isInteger(row) || !Number.isInteger(col) ||
      row < 0 || row >= ROWS || col < 0 || col >= COLS ||
      game.sun < spec.cost || game.plants.some(p => p.row === row && p.col === col)) return false;
  game.sun -= spec.cost;
  game.plants.push({ id: game.nextId++, type, row, col, hp: spec.hp, timer: 0 });
  return true;
}
export function start(game) {
  if (game.phase === 'ready') game.phase = 'running';
}
export function update(game, dt, emit = () => {}) {
  if (game.phase !== 'running') return;
  game.time += dt;
  while (game.time >= game.nextSun) { game.sun += 25; game.nextSun += 5; emit('sun'); }
  while (game.spawn < 10 && game.time >= 1 + game.spawn * 5) {
    const n = game.spawn++;
    const type = n >= 7 ? 'bucket' : n >= 4 ? 'cone' : 'basic';
    game.zombies.push({ id: game.nextId++, type, row: n * 3 % ROWS,
      x: COLS - .15, hp: zombies[type].hp });
    emit('spawn');
  }
  for (const p of game.plants) {
    const spec = plants[p.type];
    p.timer += dt;
    if (spec.sun && p.timer >= spec.interval) {
      game.sun += spec.sun; p.timer -= spec.interval; emit('sun');
    }
    if (spec.damage && p.timer >= spec.interval &&
        game.zombies.some(z => z.row === p.row && z.x > p.col && z.hp > 0)) {
      p.timer = 0;
      game.shots.push({ id: game.nextId++, row:p.row, x:p.col+.35, damage:spec.damage });
      emit('shoot');
    }
  }
  for (const shot of game.shots) {
    const next = shot.x + 4 * dt;
    const target = game.zombies.filter(z => z.hp > 0 && z.row === shot.row &&
      z.x >= shot.x-.18 && z.x <= next+.18).sort((a,b)=>a.x-b.x)[0];
    if (target) {
      target.hp -= shot.damage; shot.dead = true;
      emit(target.hp <= 0 ? 'zombieDown' : 'hit');
    }
    shot.x = next;
  }
  game.shots = game.shots.filter(s => !s.dead && s.x < COLS+1);
  for (const z of game.zombies) {
    if (z.hp <= 0) continue;
    const spec = zombies[z.type];
    const p = game.plants.filter(p => p.hp > 0 && p.row === z.row &&
      z.x >= p.col && z.x <= p.col+.65).sort((a,b)=>b.col-a.col)[0];
    if (p) {
      p.hp -= spec.damage * dt;
      emit(p.hp <= 0 ? 'plantDown' : 'bite');
    }
    else z.x -= spec.speed * dt;
    if (z.x < -.65) game.phase = 'lost';
  }
  game.plants = game.plants.filter(p=>p.hp>0);
  game.zombies = game.zombies.filter(z=>z.hp>0);
  if (game.phase === 'running' && game.spawn === 10 && !game.zombies.length) game.phase = 'won';
  if (game.phase !== 'running') emit(game.phase);
}
