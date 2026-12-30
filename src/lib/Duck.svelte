<script lang="ts">
  import { onDestroy } from 'svelte';
  import { clamp, project } from './camera';
  import type { PaintPart } from './renderer';
  import type { Pose } from './workstation';
  import { play } from './sound.svelte';

  let {
    paintPart,
    active,
    quack,
    invalidate,
  }: {
    paintPart: PaintPart;
    active: boolean;
    quack: () => void;
    invalidate: () => void;
  } = $props();
  let perched = $state(true);
  let mesh: HTMLCanvasElement;
  let scene: Pose;
  const home = { x: -0.224, z: 0.11 };
  const perchY = 0.773;
  let perch = home;
  let stretch = 1,
    bounce = 0,
    yaw = 0,
    pitch = 0;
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

  function roofX(at: number) {
    const c = Math.cos(scene.yaw),
      s = Math.sin(scene.yaw);
    const dx = (at - scene.x) / scene.sx;
    if (Math.abs(c) < 0.1) return { x: 0, z: clamp(dx / s, -0.3, 0.18) };
    return { x: clamp((dx - s * home.z) / c, -0.35, 0.35), z: home.z };
  }
  function roof(at: number) {
    const pos = roofX(at);
    const top = project(scene, pos.x, perchY, pos.z);
    return Math.abs(at - top.x) < size * 0.13 ? top.y : Infinity;
  }
  export function place(p: Pose, unit: number, spring: number, cameraStretch: number, fallback: boolean) {
    if (fallback) sprite.hidden = false;
    scene = p;
    const origin = project(p, home.x, perchY, home.z);
    homeX = origin.x;
    homeY = origin.y;
    const resized = Math.abs(unit * 0.468 - size) > 1;
    size = unit * 0.468;
    bounce = spring;
    stretch = cameraStretch;
    if (perched) {
      const pose = project(p, perch.x, perchY, perch.z);
      x = pose.x;
      y = pose.y;
      yaw = p.yaw;
      pitch = p.pitch;
    } else if (!hand && !frame && resized) {
      x = clamp(x, size * 0.32, innerWidth - size * 0.32);
      y = clamp(y, size * 0.32, innerHeight - size * 0.32 - 6);
    }
    toy.style.width = toy.style.height = size * 0.62 + 'px';
    toy.style.setProperty('--sprite', size + 'px');
    paint();
  }

  function paint() {
    toy.style.zIndex = perched && pitch <= 0 ? '0' : '';
    toy.style.transform =
      'translate3d(' + (x - size * 0.31) + 'px,' + (y - size * 0.31) + 'px,0) scaleY(' + 1 / stretch + ')';
    paintPart(mesh, { part: 'duck', yaw: yaw + heading * 0.42, pitch, depth: perched ? bounce : 0 });
    if (!sprite.hidden) {
      const i = ((Math.round(heading) % 16) + 16) % 16;
      sprite.style.backgroundPosition = ((i % 4) * 100) / 3 + '% ' + (Math.floor(i / 4) * 100) / 3 + '%';
    }
    const surface = sprite.hidden ? mesh : sprite;
    surface.style.transform = 'rotate(' + roll + 'rad) scale(' + (1 + squish) + ',' + (1 - squish) + ')';
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  function dock(atHome = true) {
    stop();
    hand = undefined;
    returning = false;
    vx = vy = roll = spin = heading = squish = 0;
    perched = true;
    perch = atHome ? home : roofX(x);
    const top = project(scene, perch.x, perchY, perch.z);
    x = top.x;
    y = top.y;
    yaw = scene.yaw;
    pitch = scene.pitch;
    paint();
    invalidate();
  }

  function dropBack() {
    stop();
    if (active || reduced()) return dock();
    returning = true;
    yaw = scene.yaw;
    pitch = scene.pitch;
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
    const top = roof(x);
    if (
      dragged &&
      isFinite(top) &&
      Math.abs(y - top) < size * 0.34 &&
      Math.hypot(vx * decay, vy * decay) < 300
    ) {
      y = Math.min(top, y);
      vy = 0;
    }
    if (reduced() || active) {
      if (isFinite(top) && Math.abs(y - top) < size * 0.34) dock(false);
      else {
        roll = heading = 0;
        paint();
      }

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
        const top = roof(x);
        if (last <= top + 1) floor = Math.min(floor, top);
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
        if (returning) return dock();
        if (Math.abs(roof(x) - floor) < 1.5) return dock(false);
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
  <canvas bind:this={mesh} width="192" height="192" aria-hidden="true"></canvas>
  <span hidden bind:this={sprite}></span>
</button>

<style>
  .toy {
    position: fixed;
    z-index: 7;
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
  .toy:not(.loose) {
    transform-origin: 50% 100%;
  }
  .toy:active {
    cursor: grabbing;
  }
  .toy[inert] {
    pointer-events: none;
  }
  .toy.loose {
    z-index: 8;
  }
  .toy canvas,
  .toy span {
    position: absolute;
    left: 50%;
    top: 50%;
    translate: -50% -50%;
    height: var(--sprite);
    width: var(--sprite);
    pointer-events: none;
  }
  span {
    background: url('/assets/duckling.webp') 0 0/400% 400%;
  }
  .loose {
    filter: drop-shadow(2px 5px 4px #351e1236);
  }
</style>
