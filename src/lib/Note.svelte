<script lang="ts">
  import { onDestroy } from 'svelte';
  import { play } from './sound.svelte';
  import { clamp, project } from './camera';
  import type { Pose } from './workstation';

  let { active }: { active: boolean } = $props();
  let note: HTMLButtonElement;
  let base = '',
    loose = '',
    fade: Animation | undefined;
  let pan = 0;
  let hand: { id: number; x: number; y: number; size: number } | undefined;
  let flying = $state(false),
    peeled = $state(false);
  let pulled = false;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  export function place(p: Pose, unit: number, zoom: number) {
    const side = project(p, 0.496, 0.385, 0.188);
    const w = clamp(unit * 0.34, 56, 114);
    const squeeze = clamp(0.98 + Math.sin(-p.yaw) * 0.35, 0.88, 1.11);
    const x = clamp(side.x, 0, innerWidth - w * 0.9);
    const tilt = clamp(-Math.sin(-p.yaw) * 0.3, -0.2, 0.11);
    base =
      'translate(' + x + 'px,' + side.y + 'px) skewY(' + tilt + 'rad) scaleX(' + squeeze + ') rotate(5deg)';
    note.style.width = w + 'px';
    note.hidden = zoom > 0.28 || (!hand && !flying && (p.yaw > 0.12 || Math.cos(p.yaw) < -0.5));
    note.style.opacity = String(clamp(1 - zoom / 0.28));
    if (!hand && !flying) note.style.transform = base;
    pan = clamp((x / innerWidth) * 2 - 1, -1, 1);
  }
  function grab(e: PointerEvent) {
    if (flying || hand || e.button !== 0) return;
    note.setPointerCapture(e.pointerId);
    hand = { id: e.pointerId, x: e.clientX, y: e.clientY, size: note.offsetWidth };
    pulled = false;
    loose = base;
  }
  function pull(e: PointerEvent) {
    if (hand?.id !== e.pointerId) return;
    const dx = e.clientX - hand.x,
      dy = e.clientY - hand.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 3 && !pulled) return;
    if (!pulled) play('peel', pan);
    pulled = true;
    peeled = true;
    const t = clamp(dist / (hand.size * 0.56));
    loose =
      'translate(' +
      dx +
      'px,' +
      dy +
      'px) ' +
      base +
      ' rotate(' +
      clamp(dx * 0.08 + dy * 0.12, -28, 32) +
      'deg) scale(' +
      (1 + 0.13 * t) +
      ')';
    note.style.transform = loose;
    if (t === 1) fly(Math.sign(dx) || 1);
  }
  function fly(sign = 1) {
    if (flying || active) return;
    flying = true;
    peeled = true;
    hand = undefined;
    play('paper', pan);
    const origin = loose || base;
    const rest = reduced();
    const path = (dx: number, dy: number, r: number, flip: number) =>
      'translate(' +
      dx * sign +
      'px,' +
      dy +
      'px) ' +
      origin +
      ' perspective(420px) rotate(' +
      r * sign +
      'deg) rotateX(' +
      flip +
      'deg)';
    const animation = note.animate(
      rest
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [
            { transform: origin, opacity: 1 },
            { transform: path(46, -29, 17, 40), offset: 0.24, opacity: 1 },
            { transform: path(95, 19, 49, -28), offset: 0.47, opacity: 0.94 },
            { transform: path(86, 73, 74, 46), offset: 0.68, opacity: 0.68 },
            { transform: path(150, 179, 122, -68), opacity: 0 },
          ],
      { duration: rest ? 140 : 1060, fill: 'forwards', easing: 'cubic-bezier(.28,.35,.38,1)' },
    );
    fade = animation;
    animation.onfinish = () => {
      note.style.transform = base;
      peeled = false;
      animation.cancel();
      fade = note.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: rest ? 130 : 540,
        delay: rest ? 30 : 640,
        fill: 'backwards',
      });
      fade.onfinish = () => {
        flying = false;
        note.style.transform = base;
      };
    };
  }
  function end(e: PointerEvent) {
    if (hand?.id !== e.pointerId) return;
    hand = undefined;
    if (pulled) fly();
  }
  onDestroy(() => fade?.cancel());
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
    if (e.detail && pulled) return;
    loose = base;
    play('peel', pan);
    fly();
  }}
>
  <span>
    Always<br />trying new<br />things!
    <svg viewBox="0 0 30 13"><path d="M1 7Q11 2 28 2M9 10Q24 6 26 7" /></svg>
  </span>
</button>

<style>
  .note {
    pointer-events: auto;
    position: absolute;
    left: 0;
    top: 0;
    touch-action: none;
    cursor: grab;
    transform-origin: 0 5%;
    transition: none;
    aspect-ratio: 1.03;
    container-type: inline-size;
    filter: drop-shadow(2px 4px 2px #3a2a1338);
    color: #43412c;
  }
  .note[inert] {
    pointer-events: none;
  }
  .note.peeled {
    cursor: grabbing;
    z-index: 3;
    filter: drop-shadow(6px 12px 9px #3a2a1344);
  }
  .note span {
    position: absolute;
    inset: 0;
    padding: 10% 1% 2%;
    font:
      600 max(12px, 19.5cqw)/0.95 Caveat,
      cursive;
    background: linear-gradient(178deg, #efd678, #f8e48e 13%, #ffec98 20%, #ffed9a 81%, #fff2aa 94%, #ffdb72);
    box-shadow: inset 0 1px #fff9;
    clip-path: polygon(0 0, 100% 0, 98% 88%, 92% 96%, 80% 99%, 2% 100%);
    transition: transform 0.25s var(--out);
    transform-origin: top left;
  }
  .note:hover span,
  .note.peeled span {
    transform: perspective(440px) rotateX(18deg) rotateZ(-4deg);
  }
  .note.flying span {
    transform: none;
  }
  .note svg {
    display: block;
    width: 38%;
    height: auto;
    margin: -3% auto;
    stroke: #b85c38;
    stroke-width: 1.5;
  }
</style>
