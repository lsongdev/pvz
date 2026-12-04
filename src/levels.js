// Each entry is [seconds after wave begins, zombie type, lane].
export const lawn = {
  name: 'Daytime lawn',
  waves: [
    { at: 8, enemies: [[0,'basic',0],[5,'basic',3],[10,'basic',1],[15,'basic',4],[20,'basic',2]] },
    { at: 40, enemies: [[0,'cone',2],[3,'basic',0],[6,'cone',4],[9,'runner',1],[12,'basic',3],[16,'cone',0]] },
    { at: 72, enemies: [[0,'bucket',1],[0,'cone',3],[2,'runner',0],[2,'cone',4],[5,'bucket',2],[8,'cone',0],[10,'runner',3],[12,'bucket',4]] }
  ]
};
export function schedule(level) {
  return level.waves.flatMap((wave,i)=>wave.enemies.map(([delay,type,row])=>({
    at:wave.at+delay,type,row,wave:i+1
  }))).sort((a,b)=>a.at-b.at);
}
