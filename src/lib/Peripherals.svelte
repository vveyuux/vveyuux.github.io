<script lang="ts">
  import { onMount } from 'svelte';
  import { play, slide, stopSlide } from './sound.svelte';
  import USB from './USB.svelte';
  import type { Pose } from './workstation';
  import { clamp } from './camera';
  let {
    active,
    input,
    select,
  }: { active: boolean; select: () => void; input: (dx?: number, dy?: number, click?: boolean) => boolean } =
    $props();
  const legend: Record<string, string> = {
    Esc: '',
    Control: 'Ctrl',
    Alt: 'Opt',
    Meta: 'Cmd',
    PageUp: 'PgUp',
    PageDown: 'PgDn',
    CapsLock: 'Caps',
    Space: '',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    '◯': '',
  };
  const thai = [
    '',
    'ๅ',
    '/',
    '-',
    'ภ',
    'ถ',
    'ุ',
    'ึ',
    'ค',
    'ต',
    'จ',
    'ข',
    'ช',
    'ไ',
    'ำ',
    'พ',
    'ะ',
    'ั',
    'ี',
    'ร',
    'น',
    'ย',
    'บ',
    'ล',
    'ฟ',
    'ห',
    'ก',
    'ด',
    'เ',
    '้',
    '่',
    'า',
    'ส',
    'ว',
    'ง',
    'ผ',
    'ป',
    'แ',
    'อ',
    'ิ',
    'ื',
    'ท',
    'ม',
    'ใ',
    'ฝ',
  ];
  const thaiFor = (name: string) =>
    thai[" 1234567890-=QWERTYUIOP[]ASDFGHJKL;'ZXCVBNM,./".indexOf(name)] ?? '';
  const rows = [
    'Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 ⌘ ◯ ◯',
    '` 1 2 3 4 5 6 7 8 9 0 - = Backspace:2 PageUp',
    'Tab:1.5 Q W E R T Y U I O P [ ] \\:1.5 PageDown',
    "CapsLock:1.77 A S D F G H J K L ; ' Enter:2.23 Home",
    'Shift:2.29 Z X C V B N M , . / Shift:1.71 ArrowUp End',
    'Control:1.25 Alt:1.25 Meta:1.25 Space:6.25 Meta Fn Control ArrowLeft ArrowDown ArrowRight',
  ].map((row) =>
    row.split(' ').map((item) => {
      const [name, width] = item.split(':');
      return { name, label: legend[name] ?? name, sub: thaiFor(name), width: Number(width) || 1 };
    }),
  );
  let kb = $state(true),
    ms = $state(true);
  let keyboardCable: USB, mouseCable: USB;
  let location: { p: Pose; moving: boolean; unit: number } | undefined;
  let keys: HTMLButtonElement;
  let jack: HTMLSpanElement;
  let mouseJack: HTMLSpanElement;
  let mx = 0,
    my = 0;
  let mouse: HTMLButtonElement;
  let drag:
    { id: number; x: number; y: number; time: number; travel: number; selectable: boolean } | undefined;
  let pressing = $state(false);
  let offsetX = 0,
    offsetY = 0;
  let baseline:
    | { x: number; y: number; w: number; h: number; minX: number; maxX: number; minY: number; maxY: number }
    | undefined;
  let keyPort = { x: 0, y: 0 };

  export function connect(p: Pose, moving: boolean, unit: number) {
    location = { p, moving, unit };
    if (!baseline) return;
    keyboardCable?.locate(p, keyPort, moving, unit);
    mouseCable?.locate(p, { x: mx + offsetX, y: my + offsetY }, moving, unit);
  }
  function point(dx: number, dy: number, click = false) {
    return ms && input(dx, dy, click);
  }
  function measure() {
    const keyboard = keys.getBoundingClientRect();
    const m = mouse.getBoundingClientRect(),
      desk = mouse.closest('.intro')!.querySelector('.desk')!.getBoundingClientRect();
    if (!m.width) return;
    const k = jack.getBoundingClientRect(),
      mJack = mouseJack.getBoundingClientRect();
    keyPort = { x: k.x, y: k.y + 2 };
    mx = mJack.x - offsetX;
    my = mJack.y - offsetY + 2;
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
    if (location) connect(location.p, location.moving, location.unit);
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
      selectable: point(0, 0, true),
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
    point(dx / Math.max(48, baseline.w * 1.65), dy / Math.max(46, baseline.h * 1.14));
  }
  function release(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return;
    const tap = drag.selectable && drag.travel < 5 && e.type === 'pointerup';
    drag = undefined;
    pressing = false;
    stopSlide();
    play('release', (e.clientX / innerWidth) * 2 - 1);
    if (tap && ms) select();
  }

  let popup: HTMLSpanElement;
  let preview: HTMLElement | undefined;
  function showKey(key: HTMLElement) {
    if (!matchMedia('(pointer:coarse), (max-width:780px)').matches) return;
    const r = key.getBoundingClientRect();
    const name = key.dataset.key!;
    popup.textContent = legend[name] || name;
    popup.style.left = clamp(r.x + r.width / 2, 52, innerWidth - 52) + 'px';
    popup.style.top = r.y - 11 + 'px';
    popup.classList.add('visible');
    preview = key;
  }

  const down = new Map<string, () => void>();
  function keyDown(key: HTMLElement, id?: string) {
    if (active || (id && down.has(id))) return;
    const wide = Number(key.dataset.width) > 1.7;
    const pan = (keyPort.x / innerWidth) * 2 - 1;
    const time = performance.now();
    showKey(key);
    key.classList.add('pressed');
    play(wide ? 'wide' : 'key', pan);
    if (kb) input();
    function up() {
      key.classList.remove('pressed');
      if (preview === key) {
        popup.classList.remove('visible');
        preview = undefined;
      }
      const remaining = 56 - (performance.now() - time);
      const finish = () => play(wide ? 'wideUp' : 'keyUp', pan);
      if (remaining > 0) setTimeout(finish, remaining);
      else finish();
    }
    if (id) down.set(id, up);
    else setTimeout(up, 80);
  }
  function keyUp(id: string) {
    down.get(id)?.();
    down.delete(id);
  }
  function pressKey(e: PointerEvent) {
    const key = (e.target as HTMLElement).closest('i');
    if (e.button !== 0 || !key) return;
    keys.setPointerCapture(e.pointerId);
    keyDown(key, String(e.pointerId));
  }
  function releaseKey(e: PointerEvent) {
    keyUp(String(e.pointerId));
  }
  export function type(value: string, id?: string) {
    const code = id?.replace(/^(Key|Digit)/, '') || value;
    const name = value === ' ' ? 'Space' : code.length === 1 ? code.toUpperCase() : value;
    const key = Array.from(keys.querySelectorAll('i')).find((k) => k.dataset.key === name);
    if (key) keyDown(key, id);
    else if (kb) input();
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

<svelte:window
  onresize={measure}
  onscroll={measure}
  onkeyup={(e) => keyUp(e.code || e.key)}
  onblur={() => {
    for (const id of down.keys()) keyUp(id);
  }}
/>
<div class="hardware" inert={active}>
  <USB device="keyboard" bind:this={keyboardCable} bind:connected={kb} />
  <USB device="mouse" bind:this={mouseCable} bind:connected={ms} />
  <span class="key-popup" bind:this={popup} aria-hidden="true"></span>
  <div class="peripherals">
    <button
      bind:this={keys}
      class="keyboard"
      onpointerdown={pressKey}
      onpointerup={releaseKey}
      onlostpointercapture={releaseKey}
      onpointercancel={releaseKey}
      onclick={(e) => {
        if (!e.detail) type(' ');
      }}
    >
      <span class="joint" bind:this={jack}></span>
      {#each rows as row}
        <span class="key-row" aria-hidden="true">
          {#each row as key}
            <i style:flex={key.width} data-key={key.name} data-width={key.width}>
              {#if key.label}
                <svg viewBox={'0 0 ' + key.width * 60 + ' 60'} preserveAspectRatio="none">
                  <text
                    x={key.sub ? '38%' : '50%'}
                    y="64%"
                    font-size={key.label.length > 1 || key.width > 1 ? 15 : 23}
                  >
                    {key.label}
                  </text>
                  {#if key.sub}<text x="79%" y="58%" fill="#929296" font-size="15">{key.sub}</text>{/if}
                </svg>
              {/if}
            </i>
          {/each}
        </span>
      {/each}
      <span class="sr-only">Keyboard, press a key</span>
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
          if (point(0, 0, true)) select();
        }
      }}
      onkeydown={(e) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
        e.preventDefault();
        const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'),
          dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp');
        move(offsetX + dx * 6, offsetY + dy * 6);
        point(dx * 0.09, dy * 0.09);
        slide(180, 0.45);
      }}
    >
      <span class="joint" bind:this={mouseJack}></span>
    </button>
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
    border-radius: 3.4% / 10%;
    display: flex;
    flex-direction: column;
    gap: 2.4%;
    padding: 1.48% 1.42%;
    transform: rotateX(47deg) rotateZ(6deg);
    transform-origin: 50% 30%;
    container-type: inline-size;
    background: linear-gradient(143deg, #e1e1e0, #f3f3ef 30%, #cbcaca 95%);
    box-shadow:
      inset 1px 2px 2px #fffe,
      inset -1px -2px 2px #a8a8a8,
      0 3px #aca8a3,
      0 5px #99958f,
      0 8px 5px #43291077,
      5px 13px 13px #51362055;
    cursor: default;
    touch-action: manipulation;
  }
  .keyboard:active {
    transform: rotateX(47deg) rotateZ(6deg);
  }
  .keyboard .key-row {
    display: flex;
    gap: 0.48%;
    flex: 1;
    min-height: 0;
  }
  .joint {
    position: absolute;
    left: 42%;
    top: 0;
    pointer-events: none;
  }
  .mouse .joint {
    left: 50%;
  }
  i {
    position: relative;
    min-width: 0;
    border-radius: 17% / 20%;
    cursor: pointer;
    transition:
      translate 95ms var(--out),
      filter 95ms;
    font:
      625 16px/1 DM,
      sans-serif;
    color: #5d6065;
    text-transform: uppercase;
    background: linear-gradient(110deg, #f9f9f8, #e6e6ec);
    box-shadow:
      inset 0 1px 1px #fff9,
      inset -1px -1px 1px #64606838,
      0 1px 1px #554f55,
      0 0 0 0.27cqw #4e484997;
  }
  i svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    fill: currentColor;
    stroke: none;
    text-anchor: middle;
  }
  span:nth-child(2) i:first-child {
    background: #82d3d0;
  }
  span:nth-child(2) i:nth-last-child(2) {
    background: #f2c66f;
  }
  span:nth-child(2) i:last-child {
    background: #f76a53;
  }
  i:is([data-key='Esc'], [data-key='◯'])::after {
    content: '';
    position: absolute;
    inset: 24%;
    background: #47241118;
    border-radius: 50%;
  }
  .key-popup {
    position: fixed;
    z-index: 6;
    color: #263943;
    background: #fcfcff;
    border-radius: 9px;
    box-shadow:
      0 3px #aea89f,
      0 7px 10px #473a2b55;
    padding: 7px 9px;
    min-width: 36px;
    font:
      650 16px/1.25 DM,
      sans-serif;
    text-align: center;
    pointer-events: none;
    transform-origin: 50% 100%;
    transform: translate(-50%, -100%) scale(0.83);
    opacity: 0;
    transition:
      opacity 0.1s 0.15s,
      transform 0.14s 0.15s;
  }
  .key-popup:global(.visible) {
    opacity: 1;
    transform: translate(-50%, -100%) scale(1);
    transition:
      opacity 0.04s,
      transform 0.1s var(--out);
  }
  i:hover {
    filter: brightness(1.1);
  }
  i:global(.pressed) {
    translate: 0 2px;
    filter: brightness(0.85);
    transition-duration: 20ms;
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
  @media (max-width: 780px) and (min-height: 576px), (max-aspect-ratio: 1/1), (max-width: 559px) {
    .peripherals {
      right: calc(50% - min(33vw, 20.5svh));
      width: min(66vw, 41svh);
      bottom: 16.3%;
      height: 10.8%;
    }
    .keyboard {
      padding: 1.38%;
      height: 85%;
    }
    .keyboard i {
      box-shadow:
        inset -1px -1px 1px #65616825,
        0 0 0 0.32cqw #312f2c80;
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
