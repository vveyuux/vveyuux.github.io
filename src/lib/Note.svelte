<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { play } from './sound.svelte';
  import { clamp, project, mix, smooth } from './camera';
  import { paperPoint, writeNote } from './case';
  import type { PaintPart } from './renderer';
  import type { Pose } from './workstation';

  let {
    active,
    change,
    paintPart,
  }: { paintPart: PaintPart; active: boolean; change: (opacity: number) => void } = $props();
  let note: HTMLButtonElement;
  let sheet: HTMLCanvasElement;
  let rendered: HTMLCanvasElement;
  let pose: Pose,
    unfold = 0;
  function render(t: number, tilt = 0) {
    paintPart(rendered, {
      part: 'paper',
      pitch: mix(pose.pitch, 0.02, t) + tilt,
      yaw: mix(pose.yaw, -1.41, t),
      depth: 0,
    });
  }
  let hand: { id: number; x: number; y: number } | undefined;
  let frame = 0;
  let flight: Animation | undefined;
  let flying = $state(false),
    peeled = $state(false);
  let pulled = false;
  let side = 100,
    pan = 0;
  let matrix = [1, 0, 0, 1, 0, 0];
  let loose = '';
  let mesh = true;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  onMount(() => {
    writeNote(sheet);
    document.fonts
      .load('600 32px Caveat')
      .then(() => {
        if (sheet?.isConnected) writeNote(sheet);
      })
      .catch(() => {});
  });

  function attach() {
    note.style.transform = 'matrix(' + matrix.join(',') + ')';
    if (!frame) sheet.style.opacity = mesh ? '0' : '1';
  }
  export function place(p: Pose, model: boolean) {
    pose = p;
    mesh = model;
    if (mesh && !hand && !peeled && !active) render(0);
    const origin = project(p, ...paperPoint(0.5, 0.5));
    const l = project(p, ...paperPoint(0, 0)),
      r = project(p, ...paperPoint(1, 0));
    const bottom = project(p, ...paperPoint(0, 1));
    const a = (r.x - l.x) / 120,
      b = (r.y - l.y) / 120;
    const c = (bottom.x - l.x) / 120,
      d = (bottom.y - l.y) / 120;
    matrix = [a, b, c, d, origin.x - 60, origin.y - 60];
    side = clamp(p.sx * 0.43, 72, 164);
    pan = clamp((origin.x / innerWidth) * 2 - 1, -1, 1);
    if (hand || peeled || flying) return;
    note.hidden = active || a * d - b * c <= 0;
    attach();
  }

  function grab(e: PointerEvent) {
    if (flying || hand || frame || e.button !== 0) return;
    note.setPointerCapture(e.pointerId);
    hand = { id: e.pointerId, x: e.clientX, y: e.clientY };
    pulled = false;
  }

  function lift(dx: number, dy: number, t: number) {
    const [a, b, c, d, x, y] = matrix;
    const s = side / 120;
    const angle = clamp(dx * 0.004 + dy * 0.006, -0.32, 0.32);
    const ax = Math.cos(angle) * s,
      ay = Math.sin(angle) * s;
    loose =
      'matrix(' +
      [mix(a, ax, t), mix(b, ay, t), mix(c, -ay, t), mix(d, ax, t), x + dx, y + dy].join(',') +
      ')';
    note.style.transform = loose;
    unfold = t;
    if (mesh && rendered.hasAttribute('data-drawn')) {
      render(t);
      sheet.style.opacity = '0';
      const scale = (mix(pose.sx, side / 0.46, t) * 0.74) / 120;
      loose =
        'translate(' + (x + dx) + 'px,' + (y + dy) + 'px) rotate(' + angle + 'rad) scale(' + scale + ')';
      note.style.transform = loose;
    } else sheet.style.opacity = '1';
    if (!peeled) {
      play('peel', pan);
      peeled = true;
      change(0);
    }
  }
  function pull(e: PointerEvent) {
    if (hand?.id !== e.pointerId) return;
    const dx = e.clientX - hand.x,
      dy = e.clientY - hand.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 3 && !pulled) return;
    pulled = true;
    const t = clamp(dist / (side * 0.55));
    lift(dx, dy, smooth(t));
    if (t === 1) fly(Math.sign(dx) || 1);
  }
  function restore() {
    peeled = false;
    flying = false;
    attach();
    const start = performance.now();
    function fade(now: number) {
      const t = smooth((now - start - (reduced() ? 0 : 540)) / (reduced() ? 100 : 510));
      if (!mesh) sheet.style.opacity = String(t);
      change(t);
      if (t < 1) frame = requestAnimationFrame(fade);
      else frame = 0;
    }
    if (!mesh) sheet.style.opacity = '0';
    frame = requestAnimationFrame(fade);
  }
  function fly(sign = 1) {
    if (flying || active) return;
    flying = true;
    hand = undefined;
    play('paper', pan);
    const rest = reduced();
    const initial = unfold;
    const flutter = () => {
      const tick = Number(flight?.currentTime ?? 0);
      if (!flying || !flight || flight.playState === 'finished') return;
      render(mix(initial, 1, smooth(tick / 240)), 0.45 * Math.sin(tick * 0.013) * smooth(tick / 95));
      frame = requestAnimationFrame(flutter);
    };
    if (mesh && !rest) frame = requestAnimationFrame(flutter);
    const at = (x: number, y: number, r: number, flip: number) =>
      'translate(' +
      x * sign +
      'px,' +
      y +
      'px) ' +
      loose +
      ' perspective(420px) rotate(' +
      r * sign +
      'deg) rotateX(' +
      flip +
      'deg)';
    flight = note.animate(
      rest
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [
            { transform: loose, opacity: 1 },
            { transform: at(46, -29, 17, 40), offset: 0.24, opacity: 1 },
            { transform: at(95, 19, 49, -28), offset: 0.47, opacity: 0.94 },
            { transform: at(86, 73, 74, 46), offset: 0.68, opacity: 0.68 },
            { transform: at(150, 179, 122, -68), opacity: 0 },
          ],
      { duration: rest ? 140 : 1060, easing: 'cubic-bezier(.28,.35,.38,1)' },
    );
    flight.onfinish = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      restore();
    };
  }
  function end(e: PointerEvent) {
    if (hand?.id !== e.pointerId) return;
    hand = undefined;
    if (pulled) fly();
  }
  onDestroy(() => {
    flight?.cancel();
    if (frame) cancelAnimationFrame(frame);
  });
</script>

<button
  bind:this={note}
  class={['note', { peeled, flying }]}
  inert={active || flying}
  aria-label="Always trying new things! Peel off the sticky note"
  onpointerdown={grab}
  onpointermove={pull}
  onpointerup={end}
  onpointercancel={end}
  onlostpointercapture={end}
  onclick={(e) => {
    if ((e.detail && pulled) || flying || frame) return;
    const start = performance.now();
    const peel = (now: number) => {
      const t = reduced() ? 1 : smooth((now - start) / 230);
      lift(12 * t, -3 * t, t);
      if (t === 1) {
        frame = 0;
        fly();
      } else frame = requestAnimationFrame(peel);
    };
    frame = requestAnimationFrame(peel);
  }}
>
  <canvas class="model" bind:this={rendered} width="192" height="192" aria-hidden="true"></canvas>
  <canvas bind:this={sheet} width="384" height="384" aria-hidden="true"></canvas>
</button>

<style>
  .note {
    position: absolute;
    top: 0;
    left: 0;
    width: 120px;
    height: 120px;
    pointer-events: auto;
    touch-action: none;
    cursor: grab;
    transition: none;
    transform-origin: center;
  }
  .note[inert] {
    pointer-events: none;
  }
  .peeled {
    cursor: grabbing;
    z-index: 3;
    filter: drop-shadow(5px 9px 7px #362d1a44);
  }
  .model {
    position: absolute;
    inset: 0;
    opacity: 0;
    clip-path: none;
  }
  .peeled .model:global([data-drawn]) {
    opacity: 1;
  }
  canvas {
    display: block;
    width: 100%;
    height: 100%;
    clip-path: polygon(0 0, 100% 0, 100% 91%, 94% 99%, 0 100%);
  }
</style>
