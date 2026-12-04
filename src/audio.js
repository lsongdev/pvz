// Original procedural music and sound effects. No audio assets or dependencies.
const beat = 60 / 112;
const melody = [
  72, null, 76, 79, 74, null, 77, null,
  76, 79, 81, null, 79, 76, 74, null,
  69, null, 72, 76, 71, null, 74, 76,
  77, 74, 72, null, 67, 71, 72, null
];
const bass = [48, 48, 53, 53, 45, 45, 55, 55];
const frequency = note => 440 * 2 ** ((note - 69) / 12);
const effects = {
  select: [[74, .07, .045, 'sine']],
  plant: [[55, .08, .11, 'triangle'], [72, .12, .09, 'sine', .055]],
  invalid: [[43, .14, .065, 'triangle']],
  sun: [[79, .10, .09, 'sine'], [84, .17, .08, 'sine', .08]],
  shoot: [[67, .075, .06, 'triangle', 0, 46]],
  hit: [[45, .065, .07, 'triangle', 0, 35]],
  bite: [[41, .09, .055, 'triangle', 0, 30]],
  spawn: [[43, .22, .09, 'triangle'], [46, .22, .055, 'sine', .14]],
  zombieDown: [[57, .10, .08, 'triangle'], [45, .16, .08, 'sine', .07]],
  plantDown: [[55, .12, .09, 'triangle', 0, 38]],
  shovel: [[48,.12,.08,'triangle',0,35]],
  mower: [[36,.36,.13,'sawtooth',0,48]],
  wave: [[55,.16,.09,'triangle'],[67,.22,.11,'triangle',.13]],
  freeze: [[84,.10,.07,'sine',0,72]],
  armed: [[67,.08,.08,'triangle'],[76,.10,.07,'sine',.08]],
  explode: [[36,.35,.15,'sawtooth',0,24],[48,.18,.10,'triangle',.02,30]],
  start: [[60, .12, .09, 'triangle'], [67, .18, .09, 'triangle', .12]],
  won: [60, 64, 67, 72].map((n, i) => [n, .32, .12, 'triangle', i * .14]),
  lost: [60, 57, 53, 48].map((n, i) => [n, .32, .11, 'triangle', i * .16])
};
const cooldown = { shoot: .09, hit: .10, bite: .45, sun: .16, zombieDown: .12, plantDown: .12 };
function preference(key) {
  try { return localStorage.getItem('pvz.' + key) !== 'off'; } catch { return true; }
}
function remember(key, enabled) {
  try { localStorage.setItem('pvz.' + key, enabled ? 'on' : 'off'); } catch {}
}
export function createAudio() {
  let context, master, music, sfx, nextNote = 0, step = 0;
  let musicEnabled = preference('music'), effectsEnabled = preference('effects');
  let hidden = document.hidden, playing = true;
  const last = new Map();

  function levels() {
    if (!context) return;
    const time = context.currentTime;
    master.gain.setTargetAtTime(hidden ? 0 : .65, time, .015);
    music.gain.setTargetAtTime(musicEnabled && playing ? .32 : 0, time, .02);
    sfx.gain.setTargetAtTime(effectsEnabled ? .75 : 0, time, .015);
  }
  function unlock() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!context) {
        context = new Audio();
        master = context.createGain();
        music = context.createGain();
        sfx = context.createGain();
        music.connect(master); sfx.connect(master); master.connect(context.destination);
        master.gain.value = hidden ? 0 : .65;
        music.gain.value = musicEnabled && playing ? .32 : 0;
        sfx.gain.value = effectsEnabled ? .75 : 0;
      }
      if (context.state !== 'running') context.resume().catch(() => {});
    } catch { /* Audio unavailable: the game remains playable. */ }
  }
  function tone(bus, time, note, duration, volume, type, endNote = note) {
    const oscillator = context.createOscillator(), envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency(note), time);
    if (endNote !== note) oscillator.frequency.exponentialRampToValueAtTime(frequency(endNote), time + duration);
    envelope.gain.setValueAtTime(.0001, time);
    envelope.gain.exponentialRampToValueAtTime(volume, time + .008);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + duration);
    oscillator.connect(envelope); envelope.connect(bus);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start(time); oscillator.stop(time + duration + .01);
  }
  function play(name) {
    if (!context || context.state !== 'running' || hidden || !effectsEnabled || !effects[name]) return;
    const now = context.currentTime;
    if (now - (last.get(name) ?? -Infinity) < (cooldown[name] || 0)) return;
    last.set(name, now);
    for (const [note, duration, volume, type, delay = 0, end = note] of effects[name])
      tone(sfx, now + .005 + delay, note, duration, volume, type, end);
  }
  function tick(phase) {
    const active = phase === 'ready' || phase === 'running';
    if (active !== playing) {
      playing = active; nextNote = 0; levels();
    }
    if (!context || context.state !== 'running' || hidden || !musicEnabled || !playing) return;
    const now = context.currentTime;
    if (nextNote < now) nextNote = now + .015;
    while (nextNote < now + .12) {
      const note = melody[step % melody.length];
      if (note !== null) tone(music, nextNote, note, beat * .38, .12, 'triangle');
      if (step % 4 === 0) tone(music, nextNote, bass[Math.floor(step / 4) % bass.length], beat * .72, .13, 'sine');
      if (step % 4 === 2) tone(music, nextNote, bass[Math.floor(step / 4) % bass.length] + 7, beat * .4, .065, 'sine');
      nextNote += beat / 2; step = (step + 1) % melody.length;
    }
  }
  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden; nextNote = 0; levels();
  });
  return {
    unlock, play, tick,
    get musicEnabled() { return musicEnabled; },
    get effectsEnabled() { return effectsEnabled; },
    toggleMusic() { musicEnabled = !musicEnabled; nextNote = 0; remember('music', musicEnabled); levels(); },
    toggleEffects() { effectsEnabled = !effectsEnabled; remember('effects', effectsEnabled); levels(); }
  };
}
