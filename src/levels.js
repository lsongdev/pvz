// Each entry is [seconds after wave begins, zombie type, lane].
export const lawn = {
  name: 'Daytime lawn',
  waves: [
    { at: 8, enemies: [[0,'basic',0],[5,'basic',3],[10,'basic',1],[15,'basic',4],[20,'basic',2]] },
    { at: 40, enemies: [[0,'cone',2],[3,'basic',0],[6,'cone',4],[9,'runner',1],[12,'basic',3],[16,'cone',0]] },
    { at: 72, enemies: [[0,'bucket',1],[0,'cone',3],[2,'runner',0],[2,'cone',4],[5,'bucket',2],[8,'cone',0],[10,'runner',3],[12,'bucket',4]] }
  ]
};
// Chapter one: each level introduces a mechanic, then combines earlier ones.
const seeds=['pea','sunflower','nut','cherry','mine','snow','repeater'];
const level=(number,name,description,count,waves,initialSun=150)=>({
  id:'1-'+number,name,description,seeds:seeds.slice(0,count),initialSun,waves
});
const wave=(at,enemies)=>({at,enemies});
export const campaign=[
  level(1,'First defense','Protect the middle lane with peas.',1,[
    wave(8,[[0,'basic',2],[8,'basic',2]]),
    wave(30,[[0,'basic',2],[5,'basic',2]])
  ]),
  level(2,'Sun economy','Grow sunflowers and defend more lanes.',2,[
    wave(10,[[0,'basic',2],[9,'basic',1],[18,'basic',3]]),
    wave(44,[[0,'basic',1],[4,'basic',3],[9,'basic',2],[14,'basic',1]])
  ]),
  level(3,'Hold the line','Use wall-nuts to stop tougher zombies.',3,[
    wave(10,[[0,'basic',2],[7,'basic',0],[14,'basic',4]]),
    wave(38,[[0,'cone',2],[5,'basic',1],[10,'cone',4],[15,'basic',3]]),
    wave(69,[[0,'cone',0],[4,'cone',2],[8,'basic',3],[12,'cone',4]])
  ]),
  level(4,'Sudden rush','Use cherry bombs against groups and runners.',4,[
    wave(10,[[0,'basic',1],[5,'basic',3],[12,'runner',2],[18,'basic',0]]),
    wave(39,[[0,'runner',4],[4,'cone',1],[7,'runner',3],[11,'basic',2],[15,'cone',0]]),
    wave(71,[[0,'cone',2],[0,'runner',3],[3,'basic',1],[7,'runner',0],[10,'cone',4]])
  ]),
  level(5,'Hidden traps','Give potato mines time to arm.',5,[
    wave(9,[[0,'basic',2],[6,'runner',1],[13,'basic',4],[19,'cone',3]]),
    wave(38,[[0,'bucket',0],[5,'runner',2],[8,'cone',4],[12,'basic',1],[16,'runner',3]]),
    wave(70,[[0,'bucket',3],[0,'cone',2],[3,'runner',4],[6,'basic',0],[9,'cone',1],[13,'runner',2]])
  ]),
  level(6,'Cold front','Slow armored enemies with snow peas.',6,[
    wave(8,[[0,'basic',0],[6,'basic',3],[12,'runner',1],[18,'cone',4],[24,'basic',2]]),
    wave(43,[[0,'bucket',2],[3,'cone',0],[7,'runner',4],[11,'bucket',1],[15,'cone',3]]),
    wave(77,[[0,'bucket',1],[0,'cone',3],[3,'runner',0],[5,'bucket',4],[9,'cone',2],[13,'runner',3]])
  ]),
  level(7,'Full firepower','Combine all seven plants against mixed waves.',7,lawn.waves),
  level(8,'Final siege','Survive four waves of increasingly dense attacks.',7,[
    wave(8,[[0,'basic',0],[4,'basic',2],[8,'runner',4],[12,'cone',1],[17,'basic',3],[22,'cone',0]]),
    wave(40,[[0,'cone',2],[3,'bucket',4],[6,'runner',0],[9,'cone',3],[12,'runner',1],[16,'bucket',2],[20,'cone',4]]),
    wave(75,[[0,'bucket',0],[0,'runner',3],[3,'cone',1],[6,'bucket',4],[9,'runner',2],[12,'cone',3],[15,'bucket',1],[19,'runner',0]]),
    wave(112,[[0,'bucket',2],[0,'cone',0],[0,'runner',4],[3,'bucket',1],[3,'cone',3],[6,'runner',2],[9,'bucket',4],[12,'cone',0],[12,'runner',3],[15,'bucket',2]])
  ],200)
];
export function schedule(level) {
  return level.waves.flatMap((wave,i)=>wave.enemies.map(([delay,type,row])=>({
    at:wave.at+delay,type,row,wave:i+1
  }))).sort((a,b)=>a.at-b.at);
}
