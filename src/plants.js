export const plants = {
  sunflower: { name: 'Sunflower', cost: 50, cooldown: 4, hp: 100, interval: 6, sun: 25, icon: '🌻', description:'Produces sun' },
  pea: { name: 'Peashooter', cost: 100, cooldown: 4, hp: 120, interval: 1.2, damage: 20, icon: '🌱', description:'Shoots peas' },
  nut: { name: 'Wall-nut', cost: 50, cooldown: 9, hp: 650, icon: '🥜', description:'Blocks zombies' },
  snow: { name: 'Snow Pea', cost: 175, cooldown: 5, hp: 120, interval: 1.2, damage: 20, slow: 4, icon: '❄️', description:'Slows movement and biting for 4 seconds' },
  repeater: { name: 'Repeater', cost: 200, cooldown: 5, hp: 120, interval: 1.2, damage: 20, burst: 2, icon: '🌿', description:'Fires two peas per attack' },
  cherry: { name: 'Cherry Bomb', cost: 150, cooldown: 25, hp: 150, fuse: .65, blast: 900, radiusX: 1.5, radiusRows: 1, icon: '🍒', description:'Explodes in a 3×3 area after a short fuse' },
  mine: { name: 'Potato Mine', cost: 25, cooldown: 12, hp: 100, arm: 8, blast: 900, radiusX: .8, radiusRows: 0, icon: '🥔', description:'Arms in 8 seconds; explodes on contact' }
};
