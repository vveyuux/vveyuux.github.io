<script lang="ts">
  import { onDestroy } from 'svelte';
  import { clamp, mix, project, smooth, Spring, caseMask } from './camera';

  import { sockets, jackY, jackZ } from './case';
  import { play } from './sound.svelte';
  import type { PaintPart } from './renderer';
  import type { Pose } from './workstation';
  let {
    paintPart,
    device,
    port,
    other,
    update,
    invalidate,
    aim,
  }: {
    paintPart: PaintPart;
    device: 'keyboard' | 'mouse';
    port: number;
    other: () => number;
    update: (index: number) => void;
    invalidate: () => void;
    aim: (near: number, held: boolean) => void;
  } = $props();
  const right = $derived(device === 'mouse');
  const connected = $derived(port >= 0);
  let plug: HTMLButtonElement, lead: SVGPathElement, mesh: HTMLCanvasElement, layer: HTMLDivElement;
  let grabbed = $state(false),
    back = $state(false),
    seating = $state(false);
  let grabbedFrom: { id: number; x: number; y: number } | undefined;
  let last = -1,
    near = -1,
    dragged = false;
  let pose: Pose,
    ex = 0,
    ey = 0,
    unit = 0,
    zoom = 0,
    restX = 0,
    restY = 0,
    limit = 0;
  const x = new Spring(335, 32),
    y = new Spring(335, 32),
    angle = new Spring(400, 32);
  const swing = new Spring(116, 14),
    slack = new Spring(145, 16);
  const depthSpring = new Spring(245, 30);
  depthSpring.reset(1);
  const springs = [x, y, angle, swing, slack, depthSpring];
  let frame = 0,
    prev = 0;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pan = () => clamp((x.value / innerWidth) * 2 - 1, -1, 1);
  const turn = (to: number) => {
    angle.target += Math.atan2(Math.sin(to - angle.target), Math.cos(to - angle.target));
  };
  const center = (i: number) => project(pose, sockets[i], jackY, jackZ + 0.062);
  function restrict(px: number, py: number) {
    const dx = clamp(px, 20, innerWidth - 20) - ex,
      dy = clamp(py, 23, innerHeight - 23) - ey;
    const reach = Math.hypot(dx, dy);
    const give = Math.min(limit * 0.18, unit * 0.24);
    const extra = reach - limit + give;
    const length = extra > 0 ? limit - give + give * (1 - Math.exp(-extra / give)) : reach;
    const f = length / Math.max(1, reach);
    return { x: ex + dx * f, y: ey + dy * f };
  }
  function paint() {
    const depth = clamp(depthSpring.value);
    const tilt = angle.value;
    const size = mix(clamp(unit, 156, 274), unit, depth);
    const pitch = mix(1.35, pose.pitch, depth),
      yaw = pose.yaw * depth;
    const ax = Math.sin(yaw),
      ay = Math.cos(yaw) * Math.sin(pitch);
    const c = Math.cos(tilt),
      s = Math.sin(tilt);
    const pinX = ax * c - ay * s,
      pinY = ax * s + ay * c;
    const clear = connected ? 0 : zoom * smooth((pose.y + unit * 0.52 - y.value) / (unit * 0.23));
    const px = mix(x.value, ex + (right ? -1 : 1) * size * 0.25, clear);
    const py = mix(y.value, Math.max(pose.y + unit * 0.59, ey - size * 0.16), clear);
    const startX = px + (pinX * 0.075 - s * 0.004 * Math.cos(pitch)) * size;
    const startY = py + (pinY * 0.075 + c * 0.004 * Math.cos(pitch)) * size;
    const span = Math.hypot(ex - startX, ey - startY);
    const side = right ? 1 : -1;
    const edge = smooth((Math.abs(ax) - 0.52) / 0.48) * depth;
    const bend = clamp(span * 0.33, 12, size * 0.55);
    const pull = clamp(Math.abs(ey - startY) * 0.56 + Math.abs(ex - startX) * 0.085, 14, size * 0.39);
    const reach = mix(bend, pull, depth);
    const ax1 = startX + mix(pinX * reach, ax * mix(reach * 0.56, size * 0.29, edge), depth);
    const ay1 = startY + mix(pinY * reach, mix(reach, size * 0.09, edge), depth);
    const endBend = Math.min(pull, Math.max(14, span * 0.55));
    const bx1 = ex + (right ? 0.34 : 0.09) * endBend + swing.value * 0.58;
    const by1 = ey - endBend - slack.value * 0.47;
    const midX = (startX + ex + 3 * (ax1 + bx1)) / 8;
    const midY = (startY + ey + 3 * (ay1 + by1)) / 8;
    const flatX = clamp((ex - startX) * 0.27, -size * 0.19, size * 0.19);
    const flatY = pose.y + size * (0.708 + 0.014 * side);
    const mx = mix(midX, startX + ax * size * 0.12, edge);
    const my = mix(midY, flatY, edge);
    const tangentX = mix((bx1 + ex - ax1 - startX) / 8, flatX, edge);
    const tangentY = mix((by1 + ey - ay1 - startY) / 8, size * 0.09, edge);
    const path = [
      'M',
      startX,
      startY,
      'C',
      (startX + ax1) / 2,
      (startY + ay1) / 2,
      mx - tangentX,
      my - tangentY,
      mx,
      my,
      'S',
      (ex + bx1) / 2,
      (ey + by1) / 2,
      ex,
      ey,
    ].join(' ');
    if (lead.getAttribute('d') !== path) lead.setAttribute('d', path);
    const w = connected ? clamp(unit * 0.2, 23, 45) : 42;
    const h = connected ? clamp(unit * 0.135, 20, 39) : 44;
    plug.style.width = w + 'px';
    plug.style.height = h + 'px';
    plug.style.setProperty('--size', size * 0.115 + 'px');
    plug.style.setProperty('--metal', String(1 - 0.85 * depth));
    plug.style.transform = 'translate(' + (px - w / 2) + 'px,' + (py - h / 2) + 'px) rotate(' + tilt + 'rad)';
    paintPart(mesh, { part: device, pitch, yaw, depth });
    layer.style.clipPath = connected && back ? caseMask(pose) : '';
  }
  function run(now: number) {
    const dt = clamp((now - prev) / 1000, 0, 0.068);
    prev = now;
    const instant = reduced();
    for (const spring of springs)
      if (instant) spring.reset(spring.target);
      else spring.tick(dt);
    if (seating) {
      const gap = Math.hypot(x.value - x.target, y.value - y.target);
      depthSpring.target = smooth(1 - gap / (unit * 0.18));
    }
    if (
      seating &&
      depthSpring.value > 0.994 &&
      Math.hypot(x.value - x.target, y.value - y.target) < 1 &&
      Math.abs(angle.target - angle.value) < 0.05
    ) {
      depthSpring.reset(1);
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
    x.reset(x.value);
    y.reset(y.value);
    seating = false;
    depthSpring.target = 0;
    update(-1);
    play('detach', pan());
    slack.velocity = 120;
    if (drop) {
      const side = right ? 1 : -1;
      x.target = clamp(restX + side * Math.max(60, unit * (right ? 0.56 : 0.52)), 22, innerWidth - 22);
      y.target = clamp(Math.min(restY + unit * 0.14, ey - 23), 28, innerHeight - 30);
      const dropAt = restrict(x.target, y.target);
      x.target = dropAt.x;
      y.target = dropAt.y;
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
    focus: number,
  ) {
    if (!plug || !end.x) return;
    pose = p;
    ex = end.x;
    ey = end.y;
    unit = size;
    zoom = focus;
    if (!moving && !zoom) {
      const far = Math.max(
        ...sockets.map((_, i) => {
          const q = center(i);
          return Math.hypot(ex - q.x, ey - q.y);
        }),
      );
      limit = far + Math.max(size * 0.59, 78);
    }
    back = Math.cos(p.yaw) <= 0;
    if (connected) {
      const point = center(port);
      if (!moving) {
        restX = point.x;
        restY = point.y;
      }
      const length = Math.hypot(ex - restX, ey - restY);
      const reach = length + Math.max(60, size * (right ? 0.61 : 0.51));
      if (moving && Math.hypot(ex - point.x, ey - point.y) > reach) {
        unplug(true);
      } else if (seating) {
        x.target = point.x;
        y.target = point.y;
      } else {
        x.reset(point.x);
        y.reset(point.y);
      }
    } else if (!zoom && !grabbedFrom && !frame) {
      const gap = Math.hypot(x.value - ex, y.value - ey);
      if (gap > limit || x.value >= innerWidth - 18 || y.value >= innerHeight - 20) {
        const pos = restrict(x.value, y.value);
        x.target = pos.x;
        y.target = pos.y;
        animate();
      }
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
    const { x: px, y: py } = restrict(e.clientX, e.clientY);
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
    depthSpring.target = near !== -1 ? 0.34 : 0;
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
        depthSpring.target = 0;
        play('drop', pan());
        const duck = plug.closest('.intro')?.querySelector('.toy')?.getBoundingClientRect();
        let px = x.value,
          py = y.value + 6;
        if (duck?.width) {
          const dx = px - duck.left - duck.width / 2,
            dy = py - duck.top - duck.height / 2;
          const distance = Math.hypot(dx, dy);
          const overlap = duck.width / 2 + 18 - distance;
          if (overlap > 0) {
            px += overlap * (distance ? dx / distance : 1);
            py += overlap * (distance ? dy / distance : 0);
          }
        }
        const dropAt = restrict(px, py);
        x.target = dropAt.x;
        y.target = dropAt.y;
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
  bind:this={layer}
  class={['lead', device + '-lead', { grabbed, detached: !connected, back: connected && back, seating }]}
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
    inert={connected && !seating && back}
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
    <canvas bind:this={mesh} width="192" height="192" aria-hidden="true"></canvas>
    <span class="grip"><i></i></span>
  </button>
</div>

<style>
  .lead {
    position: fixed;
    inset: 0;
    z-index: 4;
    --tag: #57b5b0;
    pointer-events: none;
  }
  .wire path {
    filter: drop-shadow(1px 2px 1px #51372570);
  }
  .mouse-lead {
    --tag: #e28b49;
  }
  .wire {
    position: absolute;
    inset: 0;
    z-index: 3;
    width: 100%;
    height: 100%;
    overflow: visible;
    stroke-width: clamp(2.6px, 0.32vw, 5px);
    stroke: #a79a82;
    stroke-linecap: round;
  }
  .lead.grabbed {
    z-index: 6;
  }
  .usb canvas {
    position: absolute;
    left: 50%;
    top: 50%;
    translate: -50% -50%;
    width: calc(var(--size) * 3.130435);
    height: auto;
    pointer-events: none;
  }
  .usb canvas:global([data-drawn]) + span {
    display: none;
  }
  .usb[inert] {
    pointer-events: none;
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
  .lead.detached .usb {
    filter: drop-shadow(2px 4px 2px #36291850);
  }
  .lead.grabbed .usb {
    filter: drop-shadow(4px 7px 4px #36291850);
  }
</style>
