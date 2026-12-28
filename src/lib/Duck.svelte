<script lang="ts">
  import { onDestroy } from 'svelte';
  import { clamp } from './camera';
  import { play } from './sound.svelte';

  let {
    perched = $bindable(true),
    active,
    quack,
    invalidate,
  }: {
    perched: boolean;
    active: boolean;
    quack: () => void;
    invalidate: () => void;
  } = $props();
  let toy: HTMLButtonElement;
  let sprite: HTMLSpanElement;
  let hand: { id: number; x: number; y: number; time: number; offsetX: number; offsetY: number } | undefined;
  let homeX = 0,
    homeY = 0,
    size = 0;
  let x = 0,
    y = 0,
    vx = 0,
    vy = 0,
    roll = 0,
    spin = 0,
    heading = 0,
    squish = 0;
  let returning = false,
    dragged = false;
  let frame = 0,
    then = 0;
  let surfaces: DOMRect[] = [];
  const pan = () => clamp((x / innerWidth) * 2 - 1, -1, 1);
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  export function place(px: number, py: number, unit: number, show: boolean) {
    homeX = px;
    homeY = py;
    const resized = Math.abs(unit * 0.468 - size) > 1;
    size = unit * 0.468;
    if (!perched && !hand && (active || (resized && !frame))) dock();
    if (perched) {
      x = px;
      y = py;
    }
    sprite.style.opacity = show || !perched ? '1' : '0';
    toy.style.width = toy.style.height = size + 'px';
    paint();
  }

  function paint() {
    toy.style.transform = 'translate3d(' + (x - size * 0.5) + 'px,' + (y - size * 0.5) + 'px,0)';
    const i = ((Math.round(heading) % 16) + 16) % 16;
    sprite.style.backgroundPosition = ((i % 4) * 100) / 3 + '% ' + (Math.floor(i / 4) * 100) / 3 + '%';
    sprite.style.transform = 'rotate(' + roll + 'rad) scale(' + (1 + squish) + ',' + (1 - squish) + ')';
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  function dock() {
    stop();
    hand = undefined;
    returning = false;
    vx = vy = roll = spin = heading = squish = 0;
    perched = true;
    x = homeX;
    y = homeY;
    paint();
    invalidate();
  }

  function dropBack() {
    stop();
    if (active || reduced()) return dock();
    returning = true;
    x = homeX;
    y = -size / 2;
    vx = vy = heading = squish = 0;
    roll = -0.24;
    spin = 0.65;
    fly();
  }

  function pick(e: PointerEvent) {
    if (hand || e.button !== 0) return;
    stop();
    toy.setPointerCapture(e.pointerId);
    hand = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      offsetX: x - e.clientX,
      offsetY: y - e.clientY,
      time: e.timeStamp,
    };
    dragged = false;
    returning = false;
    vx = vy = spin = squish = 0;
  }

  function drag(e: PointerEvent) {
    if (!hand || hand.id !== e.pointerId) return;
    const dx = e.clientX - hand.x,
      dy = e.clientY - hand.y;
    if (!dragged && Math.hypot(dx, dy) < 4) return;
    if (!dragged) {
      dragged = true;
      perched = false;
      sprite.style.opacity = '1';
      play('grab', pan());
      invalidate();
    }
    const dt = clamp(e.timeStamp - hand.time, 7, 48) / 1000;
    vx = clamp(vx * 0.44 + (0.56 * dx) / dt, -3200, 3200);
    vy = clamp(vy * 0.44 + (0.56 * dy) / dt, -2800, 2800);
    x = e.clientX + hand.offsetX;
    y = e.clientY + hand.offsetY;
    hand.x = e.clientX;
    hand.y = e.clientY;
    hand.time = e.timeStamp;
    roll = reduced() ? 0 : clamp(vx * 0.00022, -0.52, 0.52);
    heading = reduced() ? 0 : clamp(vx * 0.001, -2, 2);
    paint();
  }

  function release(e: PointerEvent) {
    if (!hand || hand.id !== e.pointerId) return;
    const decay = clamp(1 - (e.timeStamp - hand.time - 26) / 86);
    hand = undefined;
    if (!dragged && perched) return;
    if (reduced() || active) {
      dock();
      return;
    }
    vx *= decay;
    vy *= decay;
    spin = clamp(vx * 0.005, -9, 9);
    surfaces = Array.from(
      toy.closest('.intro')?.querySelectorAll('.keyboard,.mouse,.inline:not(.mounted),.socket') ?? [],
      (el) => el.getBoundingClientRect(),
    );
    fly();
  }

  function fly() {
    then = performance.now();
    frame = requestAnimationFrame(advance);
  }

  function advance(now: number) {
    if (active) return dock();
    const dt = clamp((now - then) / 1000, 0, 0.08);
    then = now;
    const radius = size * 0.32;
    for (let time = dt; time > 0; time -= 1 / 120) {
      const delta = Math.min(1 / 120, time);
      const last = y;
      vy += clamp(innerHeight * 2.8, 1500, 3400) * delta;
      x += vx * delta;
      y += vy * delta;
      roll += spin * delta;
      heading += vx * delta * 0.012;
      squish = Math.max(0, squish - delta * 1.85);
      if (!returning && (x < -radius || x > innerWidth + radius || y < -radius || y > innerHeight + radius))
        return dropBack();
      let floor = innerHeight - radius - 6;
      if (returning) {
        x = homeX;
        floor = homeY;
      } else {
        const unit = size / 0.468;
        if (last <= homeY + 1 && x > homeX - 0.28 * unit && x < homeX + 0.76 * unit) floor = homeY;
        for (const r of surfaces) {
          const top = r.top - radius * 0.72;
          if (last <= top + 0.2 && x > r.left && x < r.right) floor = Math.min(top, floor);
        }
      }
      if (vy < 0 || y < floor) continue;
      y = floor;
      const energy = clamp(vy / 1260);
      if (vy > 90) play('impact', pan(), 0.19 + energy * 0.81);
      squish = energy * 0.23;
      vx *= 0.67;
      vy *= -0.42;
      spin *= -0.45;
      roll = Math.atan2(Math.sin(roll), Math.cos(roll)) * 0.38;
      heading = Math.round(heading);
      if (Math.abs(vy) < 64 && Math.abs(vx) < 110) {
        if (returning || Math.hypot(x - homeX, y - homeY) < size * 0.28) return dock();
        frame = 0;
        roll = spin = vx = vy = squish = 0;
        paint();
        return;
      }
    }
    paint();
    frame = requestAnimationFrame(advance);
  }

  onDestroy(stop);
</script>

<button
  class={['toy', { loose: !perched }]}
  bind:this={toy}
  aria-label="Squeeze or throw the rubber duck"
  inert={active}
  onpointerdown={pick}
  onpointermove={drag}
  onpointerup={release}
  onpointercancel={release}
  onlostpointercapture={release}
  onclick={(e) => {
    if (e.detail && dragged) return;
    if (perched) quack();
    else {
      play('duck', pan());
      dropBack();
    }
  }}
>
  <span bind:this={sprite}></span>
</button>

<style>
  .toy {
    position: absolute;
    top: 0;
    left: 0;
    pointer-events: auto;
    cursor: grab;
    touch-action: none;
    transition: none;
    user-select: none;
    border-radius: 50%;
    -webkit-tap-highlight-color: transparent;
  }
  .toy:active {
    cursor: grabbing;
  }
  .toy[inert] {
    display: none;
  }
  .loose {
    z-index: 1;
  }
  span {
    position: absolute;
    inset: 0;
    background: url('/assets/duckling.webp') 0 0/400% 400%;
    opacity: 0;
    pointer-events: none;
  }
  .loose span {
    filter: drop-shadow(2px 5px 4px #351e1236);
  }
</style>
