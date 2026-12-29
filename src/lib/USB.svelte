<script lang="ts">
  import { onDestroy } from 'svelte';
  import { clamp, mix, project, smooth, Spring } from './camera';
  import { sockets, jackY, jackZ } from './case';
  import { play } from './sound.svelte';
  import type { Pose } from './workstation';
  let {
    device,
    port,
    other,
    update,
    invalidate,
    aim,
  }: {
    device: 'keyboard' | 'mouse';
    port: number;
    other: () => number;
    update: (index: number) => void;
    invalidate: () => void;
    aim: (near: number, held: boolean) => void;
  } = $props();
  const right = $derived(device === 'mouse');
  const connected = $derived(port >= 0);
  let plug: HTMLButtonElement, lead: SVGPathElement;
  let grabbed = $state(false),
    back = $state(false),
    docked = $state(false),
    seating = $state(false);
  let grabbedFrom: { id: number; x: number; y: number } | undefined;
  let last = -1,
    near = -1,
    dragged = false;
  let pose: Pose,
    ex = 0,
    ey = 0,
    unit = 0,
    restX = 0,
    restY = 0,
    hasMesh = false;
  const x = new Spring(335, 32),
    y = new Spring(335, 32),
    angle = new Spring(400, 32);
  const swing = new Spring(116, 14),
    slack = new Spring(145, 16);
  const springs = [x, y, angle, swing, slack];
  let frame = 0,
    prev = 0;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pan = () => clamp((x.value / innerWidth) * 2 - 1, -1, 1);
  const turn = (to: number) => {
    angle.target += Math.atan2(Math.sin(to - angle.target), Math.cos(to - angle.target));
  };
  const neck = (i: number) => project(pose, sockets[i], jackY - 0.004, jackZ + 0.136);
  const center = (i: number) => project(pose, sockets[i], jackY, jackZ + 0.044);
  const diameter = () => clamp(unit * 0.096, 18, 32);
  export function socket() {
    return seating ? -1 : port;
  }
  function distanceToPort() {
    return Math.hypot(x.target - x.value, y.target - y.value, (angle.target - angle.value) * diameter());
  }
  function paint() {
    const loose = !connected || seating;
    const tilt = loose ? angle.value : 0;
    const d = diameter();
    const depth = seating ? smooth(1 - distanceToPort() / d) : Number(connected);
    const ax = -Math.sin(tilt),
      ay = Math.cos(tilt);
    const anchor = { x: x.value + ax * d * 0.653, y: y.value + ay * d * 0.653 };
    if (depth && hasMesh) {
      const joint = neck(port);
      anchor.x = mix(anchor.x, joint.x, depth);
      anchor.y = mix(anchor.y, joint.y, depth);
    }
    const span = Math.hypot(ex - anchor.x, ey - anchor.y);
    const bend = clamp(span * 0.38, 12, unit * 0.78);
    const drop = clamp(Math.abs(ey - anchor.y) * 0.55 + Math.abs(ex - anchor.x) * 0.11, 10, unit * 0.43);
    const exit = mix(bend, drop, depth);
    const tailX = mix(ax, Math.sin(pose.yaw) * 0.43, depth);
    const tailY = mix(ay, 0.97, depth);
    const curl = right ? 1 : -1;
    lead.setAttribute(
      'd',
      [
        'M',
        anchor.x,
        anchor.y,
        'C',
        anchor.x + tailX * exit,
        anchor.y + tailY * exit,
        ex + curl * bend * 0.28 + swing.value,
        ey - drop - slack.value,
        ex,
        ey,
      ].join(' '),
    );
    const hit = loose ? { x: x.value, y: y.value } : center(port);
    const w = loose ? 42 : clamp(unit * 0.2, 24, 45);
    const h = loose ? 46 : clamp(unit * 0.16, 22, 42);
    plug.style.width = w + 'px';
    plug.style.height = h + 'px';
    plug.style.setProperty('--size', d + 'px');
    plug.style.setProperty('--metal', String(1 - depth * 0.85));
    plug.style.transform =
      'translate(' + (hit.x - w / 2) + 'px,' + (hit.y - h / 2) + 'px) rotate(' + tilt + 'rad)';
    docked = !loose && hasMesh;
  }
  function run(now: number) {
    const dt = clamp((now - prev) / 1000, 0, 0.068);
    prev = now;
    const instant = reduced();
    for (const spring of springs)
      if (instant) spring.reset(spring.target);
      else spring.tick(dt);
    if (seating && distanceToPort() < 1.3) {
      seating = false;
      angle.reset();
      x.reset(x.target);
      y.reset(y.target);
      play('attach', pan());
      invalidate();
    }
    paint();
    frame = springs.some((s) => s.moving) || seating ? requestAnimationFrame(run) : 0;
  }
  function animate() {
    if (!frame) {
      prev = performance.now();
      frame = requestAnimationFrame(run);
    }
  }
  function unplug(drop: boolean) {
    if (port === -1) return;
    last = port;
    const start = center(port);
    x.reset(start.x);
    y.reset(start.y);
    angle.reset();
    seating = false;
    update(-1);
    play('detach', pan());
    slack.velocity = 120;
    if (drop) {
      const side = right ? 1 : -1;
      x.target = clamp(restX + side * Math.max(60, unit * (right ? 0.56 : 0.52)), 22, innerWidth - 22);
      y.target = clamp(Math.min(restY + unit * 0.14, ey - 23), 28, innerHeight - 30);
      turn(side * 0.46);
    }
    animate();
  }
  export function attach(index?: number) {
    if (connected || grabbedFrom || !pose) return;
    const target =
      index ?? (other() !== last && last >= 0 ? last : sockets.findIndex((_, i) => i !== other()));
    if (target < 0 || target === other()) return;
    last = target;
    const entry = center(target);
    x.target = entry.x;
    y.target = entry.y;
    turn(0);
    seating = true;
    slack.velocity = -135;
    update(target);
    animate();
  }

  export function locate(
    p: Pose,
    end: { x: number; y: number },
    moving: boolean,
    size: number,
    model: boolean,
  ) {
    if (!plug || !end.x) return;
    pose = p;
    ex = end.x;
    ey = end.y;
    unit = size;
    hasMesh = model;
    back = Math.cos(p.yaw) <= 0;
    if (connected) {
      const point = center(port);
      if (!moving) {
        restX = point.x;
        restY = point.y;
      }
      if (seating) {
        x.target = point.x;
        y.target = point.y;
      } else {
        x.reset(point.x);
        y.reset(point.y);
        const length = Math.hypot(ex - restX, ey - restY);
        if (
          moving &&
          Math.hypot(ex - point.x, ey - point.y) > length + Math.max(60, size * (right ? 0.61 : 0.51))
        )
          unplug(true);
      }
    } else if (!grabbedFrom && !frame) {
      x.reset(clamp(x.value, 21, innerWidth - 21));
      y.reset(clamp(y.value, 25, innerHeight - 25));
    }
    paint();
  }
  function start(e: PointerEvent) {
    if (grabbedFrom || e.button !== 0 || seating) return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    grabbedFrom = { id: e.pointerId, x: e.clientX, y: e.clientY };
    dragged = false;
  }
  function move(e: PointerEvent) {
    if (!grabbedFrom || grabbedFrom.id !== e.pointerId) return;
    const dx = e.clientX - grabbedFrom.x,
      dy = e.clientY - grabbedFrom.y;
    const speed = Math.hypot(dx, dy);
    if (!dragged && speed < 5) return;
    if (connected) unplug(false);
    grabbed = dragged = true;
    const px = clamp(e.clientX, 21, innerWidth - 21),
      py = clamp(e.clientY, 24, innerHeight - 24);
    swing.velocity = clamp(swing.velocity + (x.value - px) * 6, -850, 850);
    slack.velocity = clamp(slack.velocity + (y.value - py) * 5, -770, 770);
    x.reset(px);
    y.reset(py);
    let target = -1,
      dist = clamp(unit * 0.143, 21, 44);
    if (!back)
      sockets.forEach((_, i) => {
        if (i === other()) return;
        const c = center(i);
        const gap = Math.hypot(px - c.x, py - c.y);
        if (gap < dist) {
          target = i;
          dist = gap;
        }
      });
    if (target !== near && target !== -1) play('snap', pan());
    aim(target, true);
    near = target;
    if (near !== -1) turn(0);
    else if (speed > 2) turn(Math.atan2(dx, -dy));
    if (speed > 2) {
      grabbedFrom.x = e.clientX;
      grabbedFrom.y = e.clientY;
    }
    paint();
    animate();
  }
  function end(e: PointerEvent) {
    if (grabbedFrom?.id !== e.pointerId) return;
    grabbedFrom = undefined;
    if (dragged) {
      if (near !== -1 && e.type === 'pointerup') attach(near);
      else {
        play('drop', pan());
        y.target = clamp(y.value + 6, 26, innerHeight - 26);
        slack.velocity = 155;
        animate();
      }
    }
    grabbed = false;
    near = -1;
    aim(-1, false);
  }
  function toggle(e: MouseEvent) {
    if (e.detail && dragged) {
      dragged = false;
      return;
    }
    if (seating) return;
    if (connected) unplug(true);
    else attach();
  }
  onDestroy(() => {
    if (frame) cancelAnimationFrame(frame);
  });
</script>

<div
  class={[
    'lead',
    device + '-lead',
    { grabbed, detached: !connected, back: connected && back, docked, seating },
  ]}
>
  <svg aria-hidden="true" class="wire">
    <path bind:this={lead} id={'line-' + device} />
    <use
      href={'#line-' + device}
      stroke="#fff7db"
      stroke-width="1.3"
      opacity=".78"
      transform="translate(0,-.85)"
    />
    <use
      href={'#line-' + device}
      class="hit"
      role="presentation"
      onpointerdown={start}
      onpointermove={move}
      onpointerup={end}
      onlostpointercapture={end}
      onpointercancel={end}
    />
  </svg>
  <button
    bind:this={plug}
    class="usb"
    hidden={connected && !seating && back}
    data-jack={port}
    aria-label={(connected ? 'Disconnect ' : 'Reconnect ') + device + ' USB'}
    aria-pressed={connected}
    onpointerdown={start}
    onpointermove={move}
    onpointerup={end}
    onpointercancel={end}
    onlostpointercapture={end}
    onclick={toggle}
  >
    <span><i></i></span>
  </button>
</div>

<style>
  .lead {
    --tag: #57b5b0;
    pointer-events: none;
  }
  .mouse-lead {
    --tag: #e28b49;
  }
  .wire {
    position: fixed;
    inset: 0;
    z-index: 3;
    width: 100%;
    height: 100%;
    overflow: visible;
    stroke-width: clamp(2.6px, 0.32vw, 5px);
    stroke: #a79a82;
    stroke-linecap: round;
    filter: drop-shadow(1px 2px 1px #51372570);
  }
  .back .wire {
    z-index: auto;
  }
  .hit {
    stroke: transparent;
    stroke-width: 12px;
    pointer-events: stroke;
    touch-action: none;
    cursor: grab;
  }
  .grabbed .wire {
    z-index: 5;
  }
  .usb {
    position: fixed;
    left: 0;
    top: 0;
    display: grid;
    place-items: center;
    touch-action: none;
    transition: none;
    pointer-events: auto;
    cursor: grab;
    z-index: 4;
  }
  .usb[hidden] {
    display: none;
  }
  .grabbed .usb {
    cursor: grabbing;
    z-index: 7;
  }
  .usb span {
    display: block;
    position: relative;
    width: var(--size);
    height: calc(var(--size) * 0.64);
    border-radius: 18% 18% 24% 24%;
    background: linear-gradient(100deg, #e1d4b9, #fff5d9 19%, #e8dabc 57%, #c9ba9e);
    box-shadow:
      inset 0 1px 1px #fff,
      inset -1px -2px 1px #968d7a,
      0 2px 2px #39271480;
    transition: opacity 0.12s;
  }
  .docked .usb span {
    opacity: 0;
  }
  .usb span::before {
    content: '';
    position: absolute;
    inset: 7% 2% 79%;
    background: var(--tag);
  }
  .usb span::after {
    content: '';
    position: absolute;
    left: 32%;
    top: 91%;
    width: 36%;
    height: 60%;
    border-radius: 0 0 2px 2px;
    background: repeating-linear-gradient(#948972 0 1px, #e8dac2 1px 3px);
    box-shadow: inset -1px 0 1px #7d735d;
  }
  i {
    position: absolute;
    inset: -85% 12% 98%;
    z-index: -1;
    border-radius: 2px 2px 0 0;
    border: 1px solid #817c6b;
    background: linear-gradient(100deg, #918d80, #f8f7ef 32%, #cbc6b7 71%, #a5a298);
    transform-origin: center bottom;
    transform: scaleY(var(--metal));
  }
  i::before {
    content: '';
    position: absolute;
    inset: 27% 20% 43%;
    background: linear-gradient(90deg, #57554c 0 28%, transparent 28% 72%, #57554c 72%);
  }
  .grabbed span,
  .detached span {
    filter: drop-shadow(2px 4px 2px #36291850);
  }
  .grabbed span {
    filter: drop-shadow(4px 7px 4px #36291850);
  }
</style>
