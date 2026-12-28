<script lang="ts">
  import { onDestroy } from 'svelte';
  import { clamp, project, Spring } from './camera';
  import { play } from './sound.svelte';
  import type { Pose } from './workstation';
  let { device, connected = $bindable(true) }: { device: 'keyboard' | 'mouse'; connected: boolean } =
    $props();
  const right = $derived(device === 'mouse');
  let plug: HTMLButtonElement, socket: HTMLButtonElement, lead: SVGPathElement;
  let hx = 0,
    hy = 0,
    ex = 0,
    ey = 0,
    width = 0;
  let rx = 0,
    ry = 0,
    front = true,
    grabbed = $state(false),
    near = $state(false);
  let holder: { id: number; x: number; y: number } | null = null;
  let dragged = false;
  const x = new Spring(245, 23),
    y = new Spring(245, 23);
  let frame = 0,
    prev = 0;
  const pan = () => clamp((x.value / innerWidth) * 2 - 1, -1, 1);
  const range = () => clamp(width * 0.18, 27, 52);
  function paint() {
    const px = x.value,
      py = y.value;
    const tilt = connected ? 0 : clamp(Math.atan2(px - ex, Math.max(12, ey - py)) * 0.59, -0.86, 0.86);
    const reach = clamp(width * 0.036, 6, 11);
    const dx = px - Math.sin(tilt) * reach,
      dy = py + Math.cos(tilt) * reach;
    const bow = clamp((Math.abs(ex - dx) + Math.abs(ey - dy)) * 0.33, 8, 72);
    const curl = right ? 1 : -1;
    lead.setAttribute(
      'd',
      ['M', dx, dy, 'C', dx + curl * bow * 0.35, dy + bow, ex + curl * bow * 0.22, ey - bow, ex, ey].join(
        ' ',
      ),
    );
    plug.style.transform = 'translate(' + (px - 16) + 'px,' + (py - 16) + 'px) rotate(' + tilt + 'rad)';
    plug.hidden = connected && !front;
  }
  function animate(now: number) {
    const dt = clamp((now - prev) / 1000, 0, 0.06);
    prev = now;
    x.tick(dt);
    y.tick(dt);
    paint();
    frame = x.moving || y.moving ? requestAnimationFrame(animate) : 0;
  }
  function settle(px: number, py: number) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      x.reset(px);
      y.reset(py);
      paint();
      return;
    }
    x.target = px;
    y.target = py;
    if (!frame) {
      prev = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }
  function releasePlug() {
    connected = false;
    socket.hidden = !front;
    play('detach', pan());
    const side = right ? 1 : -1;
    const clearance = Math.max(56, width * (right ? 0.6 : 0.54));
    settle(
      clamp(rx + side * clearance, 22, innerWidth - 22),
      clamp(Math.min(ry + width * 0.018, ey - 24), 28, innerHeight - 30),
    );
  }
  function attach() {
    if (connected) return;
    socket.hidden = true;
    connected = true;
    play('attach', pan());
    settle(hx, hy);
  }
  export function locate(p: Pose, end: { x: number; y: number }, moving: boolean, unit: number) {
    if (!plug || !end.x) return;
    const pos = project(p, right ? 0.285 : -0.22, -0.593, 0.423);
    width = unit;
    ex = end.x;
    ey = end.y;
    hx = pos.x;
    hy = pos.y;
    front = Math.cos(p.yaw) > 0.32;
    socket.hidden = !front || connected;
    socket.style.transform = 'translate(' + (hx - 16) + 'px,' + (hy - 16) + 'px)';
    plug.style.setProperty('--size', clamp(width * 0.085, 14, 24) + 'px');
    if (!moving) {
      rx = hx;
      ry = hy;
    }
    if (connected) {
      if (frame) {
        x.target = hx;
        y.target = hy;
      } else {
        x.reset(hx);
        y.reset(hy);
      }
      const length = Math.hypot(ex - rx, ey - ry);
      if (moving && Math.hypot(ex - hx, ey - hy) > length + Math.max(60, width * (right ? 0.61 : 0.51)))
        releasePlug();
    } else if (!holder && !frame) {
      x.reset(clamp(x.value, 22, innerWidth - 22));
      y.reset(clamp(y.value, 27, innerHeight - 27));
    }
    paint();
  }
  function start(e: PointerEvent) {
    if (holder || e.button !== 0) return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    holder = { id: e.pointerId, x: e.clientX, y: e.clientY };
    dragged = false;
  }
  function move(e: PointerEvent) {
    if (!holder || holder.id !== e.pointerId) return;
    if (!dragged && Math.hypot(e.clientX - holder.x, e.clientY - holder.y) < 5) return;
    if (connected) {
      play('detach', pan());
      connected = false;
      socket.hidden = false;
    }
    dragged = grabbed = true;
    x.reset(clamp(e.clientX, 16, innerWidth - 16));
    y.reset(clamp(e.clientY, 17, innerHeight - 17));
    near = front && Math.hypot(x.value - hx, y.value - hy) < range();
    paint();
  }
  function end(e: PointerEvent) {
    if (!holder || holder.id !== e.pointerId) return;
    holder = null;
    if (dragged) {
      if (near) attach();
      else {
        play('drop', pan());
        settle(x.value, Math.min(y.value + 4, innerHeight - 18));
      }
    }
    grabbed = near = false;
  }
  function toggle(e: MouseEvent) {
    if (e.detail && dragged) {
      dragged = false;
      return;
    }
    if (connected) {
      releasePlug();
      socket.hidden = !front;
    } else attach();
  }
  onDestroy(() => {
    if (frame) cancelAnimationFrame(frame);
  });
</script>

<div class={['lead', device + '-lead', { grabbed, near, detached: !connected }]}>
  <svg aria-hidden="true" class="wire">
    <path bind:this={lead} id={'line-' + device} />
    <use
      href={'#line-' + device}
      stroke="#fff7db"
      stroke-width="1.3"
      opacity=".65"
      transform="translate(0,-1)"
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
    hidden={connected}
    bind:this={socket}
    class="port"
    aria-label={'Connect ' + device + ' USB'}
    onclick={attach}
  >
    <span></span>
  </button>
  <button
    bind:this={plug}
    class="usb"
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
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
    stroke-width: clamp(2.5px, 0.31vw, 5px);
    stroke: #ac9e85;
    filter: drop-shadow(1px 2px 1px #51372570);
  }
  .hit {
    stroke: transparent;
    stroke-width: 13px;
    pointer-events: stroke;
    touch-action: none;
    cursor: grab;
  }
  button {
    position: fixed;
    left: 0;
    top: 0;
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    touch-action: none;
    transition: none;
    pointer-events: auto;
  }
  button[hidden] {
    display: none;
  }
  .usb {
    cursor: grab;
    z-index: 4;
  }
  .grabbed .usb {
    cursor: grabbing;
    z-index: 7;
  }
  .port {
    z-index: 4;
  }
  .port span {
    width: clamp(15px, 1.56vw, 25px);
    height: clamp(6px, 0.62vw, 10px);
    border-radius: 2px;
    background: #2e302d;
    box-shadow:
      inset 1px 2px 2px #181810,
      0 1px 2px #fff9,
      inset 0 -2px var(--tag);
  }
  .port::before {
    content: '';
    position: absolute;
    inset: 2px;
    border: 1.7px dashed var(--tag);
    border-radius: 9px;
    opacity: 0;
    transition: opacity 0.2s;
  }
  .grabbed .port::before,
  .port:hover::before {
    opacity: 1;
  }
  .near .port {
    background: #fff4b55c;
    border-radius: 12px;
    box-shadow: 0 0 22px #fffdd3;
  }
  .usb span {
    display: block;
    position: relative;
    width: var(--size);
    height: calc(var(--size) * 0.6);
    border-radius: 3px 3px 4px 4px;
    background: linear-gradient(105deg, #f6efda, #c4b99e);
    box-shadow:
      inset 0 1px #fff,
      inset -1px -2px 1px #968d7a,
      0 2px 2px #392714a8;
    transition: scale 0.18s var(--out);
  }
  .usb span::before {
    content: '';
    position: absolute;
    inset: -5% 8% 87%;
    background: var(--tag);
    box-shadow: 0 -1px 1px #3428208a;
  }
  .usb span::after {
    content: '';
    position: absolute;
    left: 33%;
    top: 84%;
    width: 34%;
    height: 47%;
    border-radius: 0 0 2px 2px;
    background: repeating-linear-gradient(#9f9279 0 1px, #e8dac2 1px 3px);
  }
  i {
    position: absolute;
    inset: 31% 36% 44%;
    background: #8c8774;
    border-radius: 1px;
  }
  .detached .usb span,
  .usb:hover span {
    scale: 1.16;
  }
  .detached .usb span::before {
    inset: -83% 12% 95%;
    background: linear-gradient(95deg, #908873, #f6f6ed, #c0c4c3 65%, #8d8d82);
    border-radius: 1px;
  }
  .detached i {
    inset: -58% 29% 138%;
    background: linear-gradient(90deg, #57554c 0 28%, transparent 28% 72%, #57554c 72%);
  }
  .detached .wire {
    z-index: 3;
  }
  .grabbed .wire {
    z-index: 5;
  }
</style>
