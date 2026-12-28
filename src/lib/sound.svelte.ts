let context: AudioContext | undefined;

export const sound = $state({ enabled: false });

export function play(effect: 'tap' | 'open' | 'close' | 'tick' = 'tap') {
  if (!sound.enabled || !window.AudioContext) return;
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
  const oscillator = context.createOscillator();
  const volume = context.createGain();
  const now = context.currentTime;
  const [start, end, duration] = {
    tap: [880, 390, 0.07],
    open: [300, 1070, 0.19],
    close: [750, 210, 0.14],
    tick: [1280, 950, 0.035],
  }[effect];
  oscillator.frequency.setValueAtTime(start, now);
  oscillator.frequency.exponentialRampToValueAtTime(end, now + duration);
  volume.gain.setValueAtTime(0, now);
  volume.gain.linearRampToValueAtTime(effect === 'tick' ? 0.018 : 0.075, now + 0.004);
  volume.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(volume).connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + duration);
}

export function toggleSound() {
  sound.enabled = !sound.enabled;
  play('open');
  try {
    localStorage.setItem('sound', sound.enabled ? 'on' : 'off');
  } catch {}
}
