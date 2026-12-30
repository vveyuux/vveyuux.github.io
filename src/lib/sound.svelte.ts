export const sound = $state({ enabled: false });
let context: AudioContext | undefined;
let foley: AudioBuffer | undefined;
let objects: AudioBuffer | undefined;
let friction: { source: AudioBufferSourceNode; gain: GainNode; pan: StereoPannerNode } | undefined;
let quiet: ReturnType<typeof setTimeout>;
let keyIndex = 0;

let loading: Promise<void> | undefined;
let master: GainNode | undefined;
let noise: AudioBuffer | undefined;
const pending: { time: number; args: [Cue, number, number, number] }[] = [];
const maxWait = 500;

function loadSamples() {
  if (loading || (!context && !window.OfflineAudioContext)) return;
  const decoder = context ?? new OfflineAudioContext(1, 1, 44100);
  loading = Promise.all(
    ['desk', 'objects'].map(async (name) => {
      const response = await fetch('/assets/' + name + '.mp3');
      const buffer = await decoder.decodeAudioData(await response.arrayBuffer());
      if (name === 'desk') foley = buffer;
      else objects = buffer;
    }),
  )
    .then(() => {})
    .catch(() => {
      loading = undefined;
    });
}

function flush() {
  if (!pending.length || context?.state !== 'running' || !sound.enabled) return;
  const now = performance.now();
  const cues = pending.splice(0).filter((cue) => now - cue.time < maxWait);
  const [press, release] = cues;
  if (press) emit(0, ...press.args);
  if (release) emit(Math.max(0.03, Math.min(0.08, (release.time - press.time) / 1000)), ...release.args);
}

function unlock(event?: Event) {
  if (!sound.enabled || !window.AudioContext) return;
  if (context?.state === 'running') return flush();
  if (event && !event.isTrusted) return;
  if (event?.type === 'pointerdown' && (event as PointerEvent).pointerType !== 'mouse') return;
  if (!context || context.state === 'closed') {
    context = new AudioContext({ latencyHint: 'interactive' });
    master = context.createGain();
    master.gain.value = 0.74;
    master.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    context.onstatechange = flush;
  }
  loadSamples();
  if (context.state === 'running') flush();
  else void context.resume().then(flush).catch(() => {});
}

type Cue =
  | 'tap'
  | 'open'
  | 'close'
  | 'tick'
  | 'duck'
  | 'plug'
  | 'plugOnly'
  | 'unplug'
  | 'on'
  | 'off'
  | 'wide'
  | 'wideUp'
  | 'keyUp'
  | 'attach'
  | 'detach'
  | 'peel'
  | 'paper'
  | 'key'
  | 'press'
  | 'release'
  | 'impact'
  | 'eject'
  | 'read'
  | 'wake'
  | 'grab'
  | 'drop'
  | 'snap'
  | 'disk';

export function strike(wide: boolean, pan: number) {
  keyIndex = (keyIndex + 1 + Math.floor(Math.random() * 3)) % 5;
  const voice = keyIndex;
  play(wide ? 'wide' : 'key', pan, 1, voice);
  return () => play(wide ? 'wideUp' : 'keyUp', pan, 1, voice);
}

export function play(effect: Cue = 'tap', pan = 0, strength = 1, voice = 0) {
  if (!sound.enabled) return;
  if (context?.state !== 'running') {
    if (pending.length === 2) pending.shift();
    pending.push({ time: performance.now(), args: [effect, pan, strength, voice] });
    return;
  }
  flush();
  emit(0, effect, pan, strength, voice);
}

function emit(offset: number, effect: Cue, pan: number, strength: number, voice: number) {
  const ctx = context;
  if (!ctx || !master) return;
  if (!loading) loadSamples();
  const now = Math.max(ctx.currentTime, 0.035) + offset;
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
  function sample(from: number, duration: number, volume: number, speed = 1, delay = 0, bank = foley) {
    if (!bank) {
      air(1800, 320, 0.093, 0.18 * volume, delay);
      return;
    }
    const src = ctx!.createBufferSource(),
      gain = ctx!.createGain();
    src.buffer = bank;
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
    case 'plugOnly':
      sample(2.57, 0.68, 0.95, rate);
      break;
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
    case 'wide':
      sample(4.25, 0.116, 0.57, rate * 0.89, 0, objects);
      break;
    case 'wideUp':
      sample(4.385, 0.119, 0.45, rate * 0.92, 0, objects);
      break;
    case 'key':
      sample(voice * 0.3, 0.115, 0.61, rate * 1.01, 0, objects);
      break;
    case 'keyUp':
      sample(voice * 0.3 + 0.135, 0.119, 0.47, rate, 0, objects);
      break;
    case 'attach':
      sample(4.6, 0.31, 0.58, rate * 0.98, 0, objects);
      sample(2.61, 0.13, 0.31, 1.4, 0.04);
      break;
    case 'detach':
      sample(1.17, 0.29, 0.61, rate * 1.28);
      break;
    case 'peel':
      sample(3.4, 0.25, 0.42, rate, 0, objects);
      break;
    case 'paper':
      sample(3.67, 0.52, 0.36, rate, 0, objects);
      break;
    case 'press':
    case 'release':
      sample(effect === 'press' ? 1.5 : 1.8, 0.24, 0.52, rate, 0, objects);
      break;
    case 'impact':
      sample(
        Math.random() < 0.5 ? 2.1 : 2.4,
        0.27,
        strength * 0.56,
        rate * (1.22 - strength * 0.3),
        0,
        objects,
      );
      tone(150, 61, 0.135, 0.1 * strength);
      break;
    case 'read':
      for (let i = 0; i < 4; i++) sample(2.59, 0.083, 0.26, 1.18 + i * 0.16, i * 0.124);
      tone(108, 182, 0.65, 0.047, 0, 'triangle');
      break;
    case 'eject':
      sample(1.17, 0.32, 0.74, 1.21);
      sample(0.079, 0.25, 0.65, 1.19, 0.126);
      break;
    case 'wake':
      air(400, 1310, 0.23, 0.032);
      tone(243, 770, 0.22, 0.038);
      break;
    case 'tick':
      tone(1410, 810, 0.062, 0.037);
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

function setSound(enabled: boolean) {
  sound.enabled = enabled;
  if (enabled) loadSamples();
  else {
    pending.length = 0;
    stopSlide();
  }
  if (master && context) master.gain.setTargetAtTime(enabled ? 0.74 : 0, context.currentTime, 0.012);
}

export function mountSound() {
  const restore = () => {
    try {
      setSound(localStorage.getItem('sound') === 'on');
    } catch {}
  };
  const sync = (event: StorageEvent) => {
    if (event.key === 'sound' || event.key === null) restore();
  };
  const controller = new AbortController();
  const { signal } = controller;
  restore();
  window.addEventListener('storage', sync, { signal });
  window.addEventListener('pageshow', restore, { signal });
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) {
    window.addEventListener(type, unlock, { capture: true, passive: true, signal });
  }
  return () => controller.abort();
}

export function toggleSound() {
  setSound(!sound.enabled);
  unlock();
  play('tap');
  try {
    localStorage.setItem('sound', sound.enabled ? 'on' : 'off');
  } catch {}
}

export function stopSlide() {
  clearTimeout(quiet);
  if (!friction || !context) return;
  const now = context.currentTime;
  friction.gain.gain.setTargetAtTime(0, now, 0.028);
  friction.source.stop(now + 0.15);
  friction = undefined;
}

export function slide(speed: number, pan: number) {
  if (!sound.enabled || !speed) return;
  const ctx = context;
  if (ctx?.state !== 'running' || !objects || !master) return;
  const now = ctx.currentTime;
  if (!friction) {
    const source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      channel = ctx.createStereoPanner();
    source.buffer = objects;
    source.loop = true;
    source.loopStart = 2.7;
    source.loopEnd = 3.394;
    gain.gain.value = 0;
    source.connect(gain).connect(channel).connect(master);
    source.start(now, 2.7);
    friction = { source, gain, pan: channel };
  }
  const energy = Math.min(1, speed / 760);
  friction.pan.pan.setTargetAtTime(pan, now, 0.03);
  friction.gain.gain.setTargetAtTime(0.034 + 0.21 * energy, now, 0.02);
  friction.source.playbackRate.setTargetAtTime(0.46 + 0.86 * energy, now, 0.03);
  clearTimeout(quiet);
  quiet = setTimeout(stopSlide, 85);
}
