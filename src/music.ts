// Calm background music made in the browser with the Web Audio API (no audio files).
// A slow loop of soft chords with a gentle melody on top.
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

// Am - F - C - G (MIDI notes), one chord every 4 seconds.
const CHORDS = [
  [57, 60, 64],
  [53, 57, 60],
  [48, 55, 64],
  [55, 59, 62],
];
const MELODY = [[76, 72], [72, 69], [67, 72], [71, 74]];
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

function note(freq: number, start: number, length: number, volume: number, type: OscillatorType) {
  const osc = ctx!.createOscillator();
  const gain = ctx!.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.4);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(master!);
  osc.start(start);
  osc.stop(start + length + 0.1);
}

function bar(i: number, at: number) {
  for (const n of CHORDS[i % 4]) note(hz(n), at, 4.5, 0.05, 'sine');
  note(hz(CHORDS[i % 4][0] - 12), at, 4.5, 0.06, 'triangle');
  MELODY[i % 4].forEach((n, k) => note(hz(n), at + 1 + k * 1.5, 1.8, 0.025, 'triangle'));
}

export function startMusic() {
  ctx ??= new AudioContext();
  ctx.resume();
  master = ctx.createGain();
  master.gain.value = 0.8;
  master.connect(ctx.destination);
  let i = 0;
  let at = ctx.currentTime + 0.1;
  const loop = () => {
    while (at < ctx!.currentTime + 8) bar(i++, (at += 4) - 4);
    timer = setTimeout(loop, 2000);
  };
  loop();
}

export function stopMusic() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (master && ctx) {
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    const m = master;
    setTimeout(() => m.disconnect(), 1500);
  }
  master = null;
}
