<script lang="ts">
  import { onMount } from 'svelte';
  import { play, slide, stopSlide } from './sound.svelte';
  import { clamp } from './camera';
  let {
    active,
    input,
    select,
  }: { active: boolean; select: () => void; input: (dx?: number, dy?: number, click?: boolean) => boolean } =
    $props();
  const rows = ['•1234567890−=', ' QWERTYUIOP[]', ' ASDFGHJKL;↵', '  ZXCVBNM,.↟', ' • ⁝        ⌥ '];
  let keys: HTMLButtonElement;
  let mouse: HTMLButtonElement;
  let lead: SVGPathElement;
  let line: SVGPathElement;
  let drag:
    { id: number; x: number; y: number; time: number; travel: number; selectable: boolean } | undefined;
  let pressing = $state(false);
  let ports = { x: 0, y: 0 };
  let offsetX = 0,
    offsetY = 0;
  let baseline:
    | { x: number; y: number; w: number; h: number; minX: number; maxX: number; minY: number; maxY: number }
    | undefined;
  let keyPort = { x: 0, y: 0 };

  export function connect(x: number, y: number) {
    ports = { x, y };
    if (!line || !baseline) return;
    const endX = baseline.x + offsetX + baseline.w * 0.1,
      endY = baseline.y + offsetY - baseline.h * 0.35;
    const rise = Math.min(baseline.h * 0.9, Math.max(18, (endX - x) * 0.21));
    line.setAttribute(
      'd',
      [
        'M',
        x,
        y,
        'C',
        x + rise * 0.44,
        y + rise,
        endX + rise * 0.78,
        Math.min(endY - 12, y),
        endX,
        endY,
      ].join(' '),
    );
    lead.setAttribute(
      'd',
      [
        'M',
        x - 18,
        y,
        'C',
        x - 39,
        y + rise * 0.93,
        keyPort.x - 12,
        keyPort.y - 40,
        keyPort.x,
        keyPort.y,
      ].join(' '),
    );
  }

  function measure() {
    const keyboard = keys.getBoundingClientRect();
    const m = mouse.getBoundingClientRect(),
      desk = mouse.closest('.intro')!.querySelector('.desk')!.getBoundingClientRect();
    if (!m.width) return;
    keyPort = { x: keyboard.left + keyboard.width * 0.42, y: keyboard.top + keyboard.height * 0.26 };
    const x = m.left + m.width / 2 - offsetX,
      y = m.top + m.height / 2 - offsetY;
    const disks = mouse.closest('.intro')!.querySelector('.on-desk nav')?.getBoundingClientRect();
    const limit = disks && disks.right > keyboard.right ? disks.top - 6 : desk.bottom;
    baseline = {
      x,
      y,
      w: m.width,
      h: m.height,
      minX: keyboard.right + m.width * 0.38 - x,
      maxX: innerWidth - m.width * 0.55 - x,
      minY: desk.top + m.height * 0.55 - y,
      maxY: limit - m.height * 0.55 - y,
    };
    move(offsetX, offsetY);
  }

  function move(x: number, y: number) {
    if (!baseline) return;
    offsetX = clamp(x, baseline.minX, baseline.maxX);
    offsetY = clamp(y, baseline.minY, baseline.maxY);
    mouse.style.translate = offsetX + 'px ' + offsetY + 'px';
    connect(ports.x, ports.y);
  }
  function press(e: PointerEvent) {
    if (drag || e.button !== 0) return;
    mouse.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      time: e.timeStamp,
      travel: 0,
      selectable: input(0, 0, true),
    };
    pressing = true;
    play('press', (e.clientX / innerWidth) * 2 - 1);
  }
  function pull(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId || !baseline) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    const elapsed = Math.max(6, e.timeStamp - drag.time);
    drag.travel += Math.hypot(dx, dy);
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.time = e.timeStamp;
    const px = offsetX,
      py = offsetY;
    move(px + dx, py + dy);
    const speed = (1000 * Math.hypot(offsetX - px, offsetY - py)) / elapsed;
    if (speed) slide(speed, clamp((e.clientX / innerWidth) * 2 - 1, -0.9, 0.9));
    input(dx / Math.max(48, baseline.w * 1.65), dy / Math.max(46, baseline.h * 1.14));
  }
  function release(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return;
    const tap = drag.selectable && drag.travel < 5 && e.type === 'pointerup';
    drag = undefined;
    pressing = false;
    stopSlide();
    play('release', (e.clientX / innerWidth) * 2 - 1);
    if (tap) select();
  }

  function keyTap(el?: HTMLElement | null) {
    if (active) return;
    const key = el ?? keys.querySelector<HTMLElement>('i[data-key=" "]');
    if (key && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      key.animate([{ translate: '0 0' }, { translate: '0 3px', offset: 0.24 }, { translate: '0 0' }], {
        duration: 145,
      });
    }
    play('key', (keyPort.x / innerWidth) * 2 - 1);
    input();
  }
  export function type(value: string) {
    const text = value === 'Enter' ? '↵' : value.toUpperCase();
    keyTap(Array.from(keys.querySelectorAll('i')).find((k) => k.dataset.key === text));
  }
  onMount(() => {
    const watch = new ResizeObserver(measure);
    watch.observe(keys);
    watch.observe(mouse);
    measure();
    return () => {
      watch.disconnect();
      stopSlide();
    };
  });
</script>

<svelte:window onresize={measure} onscroll={measure} />
<div class="hardware" inert={active}>
  <svg class="wires" aria-hidden="true">
    <path bind:this={lead} /><path bind:this={line} />
  </svg>
  <div class="peripherals">
    <button
      bind:this={keys}
      class="keyboard"
      aria-label="Press a key"
      onpointerdown={(e) => {
        if (e.button === 0) keyTap((e.target as HTMLElement).closest('i'));
      }}
      onclick={(e) => {
        if (!e.detail) keyTap();
      }}
    >
      {#each rows as row}
        <span aria-hidden="true">
          {#each row.split(/( +|[^ ])/).filter(Boolean) as key}
            <i style:flex={key.trim() ? 1 : key.length * 1.4} data-key={key.trim() ? key : ' '}></i>
          {/each}
        </span>
      {/each}
    </button>
    <button
      class={['mouse', { pressing }]}
      aria-label="Move the screen pointer"
      bind:this={mouse}
      onpointerdown={press}
      onpointermove={pull}
      onpointercancel={release}
      onpointerup={release}
      onlostpointercapture={release}
      onclick={(e) => {
        if (!e.detail) {
          play('press');
          if (input(0, 0, true)) select();
        }
      }}
      onkeydown={(e) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
        e.preventDefault();
        const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'),
          dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp');
        move(offsetX + dx * 6, offsetY + dy * 6);
        input(dx * 0.09, dy * 0.09);
        slide(180, 0.45);
      }}
    ></button>
  </div>
</div>

<style>
  .hardware {
    transition: opacity 0.26s 0.35s;
  }
  .hardware[inert] {
    opacity: 0;
    transition-delay: 0s;
  }
  .wires {
    position: fixed;
    inset: 0;
    overflow: visible;
    pointer-events: none;
    width: 100%;
    height: 100%;
    stroke: #c5bba6;
    stroke-width: clamp(2px, 0.32vw, 5px);
    filter: drop-shadow(1px 2px 1px #53381988);
  }
  .peripherals {
    position: absolute;
    bottom: 1%;
    width: min(40vw, 58svh);
    right: 12%;
    height: 20%;
    perspective: 830px;
  }
  .keyboard,
  .mouse {
    background: linear-gradient(#d5c7ab, #f7ecd3 34%, #e3d5b8);
    box-shadow:
      inset 2px 3px 2px #fff8,
      0 4px #a39981,
      0 8px #9f9073,
      0 10px 4px #412514a6,
      9px 16px 13px #572f175c;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  .keyboard {
    position: absolute;
    left: 1%;
    width: 73%;
    bottom: 10%;
    height: 78%;
    border-radius: 3%/10%;
    display: flex;
    flex-direction: column;
    gap: 4%;
    padding: 3% 2.2% 2%;
    transform: rotateX(47deg) rotateZ(6deg);
    transform-origin: 50% 30%;
    container-type: inline-size;
  }
  .keyboard span {
    display: flex;
    gap: 1%;
    flex: 1;
    min-height: 0;
  }
  i {
    display: grid;
    align-items: center;
    padding-bottom: 3px;
    color: #756f60;
    font: 600 2.2cqw monospace;
    background: #fbf3dd;
    border-radius: 16%;
    box-shadow:
      inset -1px -2px #ede3c9,
      0 3px 0 #aaa087,
      0 4px 2px #382c19;
  }
  i::before {
    content: attr(data-key);
  }
  span:nth-child(1) i:first-child {
    background: #ec743b;
    box-shadow:
      0 3px 0 #b45228,
      0 4px 2px #382c19;
  }
  .keyboard i:hover {
    background: #fff9eb;
  }
  .keyboard i:active {
    translate: 0 2px;
    box-shadow:
      inset 0 2px 1px #7a6a4755,
      0 1px 1px #463b23;
  }
  .keyboard:active {
    transform: rotateX(47deg) rotateZ(6deg);
  }
  .mouse {
    position: absolute;
    bottom: 20%;
    width: 15%;
    height: 55%;
    right: -1%;
    touch-action: none;
    cursor: grab;
    border-radius: 35% 35% 44% 44%;
    transform: rotate(16deg) rotateX(30deg);
    background: radial-gradient(ellipse at 34% 45%, #fff4d9 0%, #e9ddc2 53%, #b6aa8f 83%);
  }
  .mouse::before {
    content: '';
    position: absolute;
    inset: 12% 11% 63%;
    background: linear-gradient(90deg, #ede6d4 49%, #8b806d 49% 51%, #ede6d4 51%);
    border-radius: 33% 33% 5% 5%;
    box-shadow: 0 2px #8b806d;
  }
  .mouse.pressing {
    cursor: grabbing;
    transform: rotate(16deg) rotateX(30deg);
  }
  .mouse.pressing::before {
    translate: 0 2px;
    box-shadow: inset 1px 1px 2px #735e4266;
  }
  @media (max-width: 780px) and (min-height: 576px), (max-aspect-ratio: 1/1), (max-width: 629px) {
    .peripherals {
      right: calc(50% - min(33vw, 20.5svh));
      width: min(66vw, 41svh);
      bottom: 16.3%;
      height: 10.8%;
    }
    .keyboard {
      padding: 2% 1.5% 1%;
      height: 85%;
    }
    .keyboard i {
      font-size: 2cqw;
      box-shadow:
        inset -1px -1px #ede3c9,
        0 1px 1px #382c19;
    }
    .keyboard,
    .mouse {
      box-shadow:
        inset 1px 2px 2px #fffa,
        0 3px #a39981,
        0 5px 3px #412514a6,
        4px 9px 8px #572f175c;
    }
    .mouse {
      right: -2%;
      width: 17%;
      height: 65%;
    }
  }
</style>
