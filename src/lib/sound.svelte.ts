export const sound = $state({ enabled: false });
let context: AudioContext | undefined;
let foley: AudioBuffer | undefined;
let loading: Promise<void> | undefined;
let master: GainNode | undefined;
let noise: AudioBuffer | undefined;
let lastKey = 0;

function prepare() {
  if (!sound.enabled || typeof window === 'undefined' || !window.AudioContext) return;
  const ctx = (context ??= new AudioContext());
  if (!master) {
    master = ctx.createGain();
    master.gain.value = 0.74;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
  loading ??= fetch('/assets/desk.mp3')
    .then((r) => r.arrayBuffer())
    .then((a) => ctx.decodeAudioData(a))
    .then((b) => {
      foley = b;
    })
    .catch(() => {
      loading = undefined;
    });
  return ctx;
}

type Cue =
  | 'tap'
  | 'open'
  | 'close'
  | 'tick'
  | 'duck'
  | 'plug'
  | 'unplug'
  | 'on'
  | 'off'
  | 'key'
  | 'grab'
  | 'drop'
  | 'snap'
  | 'disk'
  | 'turn';

export function play(effect: Cue = 'tap', pan = 0) {
  const ctx = prepare();
  if (!ctx || !master) return;
  const now = ctx.currentTime;
  if (effect === 'key' || effect === 'turn') {
    if (now - lastKey < 0.055) return;
    lastKey = now;
  }
  const output = ctx.createStereoPanner();
  output.pan.value = Math.max(-0.82, Math.min(0.82, pan));
  output.connect(master);
  function envelope(source: AudioNode, delay: number, length: number, volume: number, attack = 0.004) {
    const gain = ctx!.createGain(),
      start = now + delay;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(gain).connect(output);
  }
  function tone(
    start: number,
    end: number,
    duration: number,
    peak: number,
    delay = 0,
    type: OscillatorType = 'sine',
  ) {
    const osc = ctx!.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(start, now + delay);
    osc.frequency.exponentialRampToValueAtTime(end, now + delay + duration);
    envelope(osc, delay, duration, peak);
    osc.start(now + delay);
    osc.stop(now + delay + duration);
  }
  function air(start: number, end: number, duration: number, gain: number, delay = 0) {
    const src = ctx!.createBufferSource(),
      filter = ctx!.createBiquadFilter();
    src.buffer = noise!;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(start, now + delay);
    filter.frequency.exponentialRampToValueAtTime(end, now + delay + duration);
    src.connect(filter);
    envelope(filter, delay, duration, gain, duration * 0.17);
    src.start(now + delay, Math.random() * 0.12, duration);
  }
  function sample(from: number, duration: number, volume: number, speed = 1, delay = 0) {
    if (!foley) {
      air(1800, 320, 0.093, 0.18 * volume, delay);
      return;
    }
    const src = ctx!.createBufferSource(),
      gain = ctx!.createGain();
    src.buffer = foley;
    src.playbackRate.value = speed;
    const stop = now + delay + duration / speed;
    gain.gain.setValueAtTime(volume, now + delay);
    gain.gain.setValueAtTime(volume, stop - 0.022);
    gain.gain.linearRampToValueAtTime(0, stop);
    src.connect(gain).connect(output);
    src.start(now + delay, from, duration);
  }
  const rate = 0.95 + Math.random() * 0.1;
  function boot(delay: number) {
    sample(3.77, 1.25, 1.75, 1, delay);
    air(280, 2600, 0.65, 0.07, delay);
    tone(65, 148, 0.74, 0.078, delay, 'triangle');
    tone(1660, 3500, 0.39, 0.014, delay + 0.085);
  }
  switch (effect) {
    case 'plug':
      sample(2.57, 0.68, 0.95, rate);
      boot(0.32);
      break;
    case 'on':
      sample(0.077, 0.34, 0.9, rate);
      boot(0.08);
      break;
    case 'off':
    case 'unplug':
      sample(effect === 'off' ? 0.078 : 1.17, 0.32, 1, effect === 'off' ? 0.78 : rate);
      air(3200, 120, 0.38, 0.05);
      tone(870, 69, 0.36, 0.055, 0.035);
      break;
    case 'duck':
      tone(466, 894, 0.075, 0.115, 0, 'triangle');
      tone(919, 400, 0.204, 0.095, 0.047, 'triangle');
      tone(1770, 960, 0.19, 0.046, 0.048);
      break;
    case 'disk':
      sample(2.57, 0.63, 0.75, 1.45);
      air(2500, 300, 0.29, 0.078);
      break;
    case 'open':
      air(240, 1640, 0.75, 0.085);
      tone(112, 510, 0.57, 0.057);
      break;
    case 'close':
      air(1200, 175, 0.52, 0.07);
      tone(423, 89, 0.39, 0.037);
      break;
    case 'key':
      sample(0.084, 0.155, 0.32, 1.5 * rate);
      break;
    case 'tick':
      tone(1410, 810, 0.062, 0.037);
      break;
    case 'turn':
      air(130, 450, 0.13, 0.068);
      break;
    case 'grab':
      sample(2.58, 0.165, 0.35, rate);
      break;
    case 'snap':
      tone(650, 1020, 0.115, 0.065);
      break;
    case 'drop':
      sample(1.175, 0.28, 0.48, 0.6);
      tone(200, 52, 0.18, 0.073);
      break;
    default:
      sample(2.58, 0.21, 0.53, 1.45 * rate);
      tone(372, 241, 0.085, 0.04);
  }
}
export function toggleSound() {
  sound.enabled = !sound.enabled;
  if (master && context) master.gain.setTargetAtTime(sound.enabled ? 0.74 : 0, context.currentTime, 0.012);
  play('tap');
  try {
    localStorage.setItem('sound', sound.enabled ? 'on' : 'off');
  } catch {}
}
