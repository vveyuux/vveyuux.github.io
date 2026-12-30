<script lang="ts">
  import { onMount } from 'svelte';
  import { play, slide, stopSlide, strike } from './sound.svelte';
  import type { PaintPart } from './renderer';
  import USB from './USB.svelte';
  import type { Pose } from './workstation';
  import { clamp, project } from './camera';
  import { sockets, jackY, jackZ } from './case';
  let {
    active,
    linked,
    paintPart,
    invalidate,
    input,
    select,
  }: {
    active: boolean;
    linked: boolean;
    paintPart: PaintPart;
    invalidate: () => void;
    select: () => void;
    input: (dx?: number, dy?: number, click?: boolean) => boolean;
  } = $props();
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
    Insert: '',
    Delete: '',
    PrintScreen: '⌘',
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
  const faces: Record<string, string> = {
    Escape: 'Esc',
    Backquote: '`',
    Minus: '-',
    Equal: '=',
    BracketLeft: '[',
    BracketRight: ']',
    Backslash: '\\',
    Semicolon: ';',
    Quote: "'",
    Comma: ',',
    Period: '.',
    Slash: '/',
    ShiftLeft: 'Shift',
    ShiftRight: 'Shift',
    MetaLeft: 'Meta',
    MetaRight: 'Meta',
    ControlLeft: 'Control',
    ControlRight: 'Control',
    AltLeft: 'Alt',
  };
  const rows = [
    'Escape F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 PrintScreen Insert Delete',
    'Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal Backspace:2 PageUp',
    'Tab:1.5 KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash:1.5 PageDown',
    'CapsLock:1.77 KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Enter:2.23 Home',
    'ShiftLeft:2.29 KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash ShiftRight:1.71 ArrowUp End',
    'ControlLeft:1.25 AltLeft:1.25 MetaLeft:1.25 Space:6.25 MetaRight Fn ControlRight ArrowLeft ArrowDown ArrowRight',
  ].map((row) =>
    row.split(' ').map((item) => {
      const [code, width] = item.split(':');
      const name = faces[code] ?? code.replace(/^(Key|Digit)/, '');
      return { code, name, label: legend[name] ?? name, sub: thaiFor(name), width: Number(width) || 1 };
    }),
  );
  let kb = $state(0),
    ms = $state(2);
  let keyboardCable: USB, mouseCable: USB;
  let closest = $state(-1),
    held = $state(false);
  let lastPort = $state('keyboard');
  let front = $state(true);
  let ports = $state<HTMLButtonElement[]>([]);
  let location: { p: Pose; moving: boolean; unit: number; zoom: number } | undefined;
  function aim(index: number, dragging: boolean) {
    closest = index;
    held = dragging;
  }
  function update(device: string, index: number) {
    if (device === 'keyboard') kb = index;
    else ms = index;
    if (index < 0) lastPort = device;
    invalidate();
  }
  function deviceFor(i: number) {
    if (kb < 0 && ms < 0) return i === 0 ? 'keyboard' : i === 2 ? 'mouse' : lastPort;
    return kb < 0 ? 'keyboard' : 'mouse';
  }
  function insert(i: number) {
    if (i === kb || i === ms) return;
    if (deviceFor(i) === 'keyboard') keyboardCable.attach(i);
    else mouseCable.attach(i);
  }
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

  export function connect(p: Pose, moving: boolean, unit: number, zoom: number) {
    location = { p, moving, unit, zoom };
    if (!baseline) return;
    const cos = Math.cos(p.yaw);
    const shear = -Math.sin(p.pitch) * Math.sin(p.yaw);
    front = cos > 0;
    ports.forEach((port, i) => {
      const c = project(p, sockets[i], jackY, jackZ + 0.012);
      const w = clamp(unit * 0.2, 24, 48);
      port.style.width = w + 'px';
      port.style.height = clamp(unit * 0.14, 21, 38) + 'px';
      port.style.setProperty('--hole', clamp(unit * 0.174, 18, 55) + 'px');
      port.style.transform =
        'translate(' +
        c.x +
        'px,' +
        c.y +
        'px) translate(-50%,-50%) matrix(' +
        [cos, shear, 0, Math.cos(p.pitch), 0, 0].join(',') +
        ')';
    });
    keyboardCable?.locate(p, keyPort, moving, unit, zoom);
    mouseCable?.locate(p, { x: mx + offsetX, y: my + offsetY }, moving, unit, zoom);
  }
  function point(dx: number, dy: number, click = false) {
    return ms >= 0 && input(dx, dy, click);
  }
  function measure() {
    const space = keys.closest<HTMLElement>('.space')!;
    const area = space.getBoundingClientRect();
    if (!area.width || !area.height) return;
    const scaleX = space.clientWidth / area.width;
    const scaleY = space.clientHeight / area.height;
    const rect = (el: Element) => {
      const r = el.getBoundingClientRect();
      return new DOMRect(
        (r.left - area.left) * scaleX,
        (r.top - area.top) * scaleY,
        r.width * scaleX,
        r.height * scaleY,
      );
    };
    const keyboard = rect(keys);
    const m = rect(mouse),
      desk = rect(space.querySelector('.desk')!);
    if (!m.width) return;
    const k = rect(jack),
      mJack = rect(mouseJack);
    keyPort = { x: k.x + k.width / 2, y: k.y + 1 };
    mx = mJack.x + mJack.width / 2 - offsetX;
    my = mJack.y - offsetY + 1;
    const x = m.left + m.width / 2 - offsetX,
      y = m.top + m.height / 2 - offsetY;
    const disks = rect(space.querySelector('.on-desk nav')!);
    const limit = disks.right > keyboard.right ? disks.top - 6 : desk.bottom;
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
    if (location) connect(location.p, location.moving, location.unit, location.zoom);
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
    if (tap && ms >= 0) select();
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
    for (const animation of key.getAnimations()) animation.cancel();
    key.classList.add('pressed');
    const finish = strike(wide, pan);
    if (kb >= 0) input();
    function up() {
      key.classList.remove('pressed');
      if (preview === key) {
        popup.classList.remove('visible');
        preview = undefined;
      }
      const elapsed = performance.now() - time;
      if (elapsed < 72 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const depressed = { translate: '0 2px', filter: 'brightness(.79)' };
        key.animate(
          [depressed, { ...depressed, offset: 0.38 }, { translate: '0 0', filter: 'brightness(1)' }],
          { duration: 150 - elapsed, easing: 'ease-out' },
        );
      }
      const remaining = 56 - elapsed;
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
  const aliases: Record<string, string> = {
    AltRight: 'AltLeft',
    OSLeft: 'MetaLeft',
    OSRight: 'MetaRight',
    ContextMenu: 'Fn',
    IntlBackslash: 'Backslash',
    IntlYen: 'Backslash',
    NumpadEnter: 'Enter',
    NumpadDivide: 'Slash',
    NumpadDecimal: 'Period',
    NumpadAdd: 'Equal',
    NumpadSubtract: 'Minus',
    NumpadMultiply: 'Digit8',
    AudioVolumeMute: 'F10',
    AudioVolumeDown: 'F11',
    AudioVolumeUp: 'F12',
    MediaPlayPause: 'F8',
    MediaTrackPrevious: 'F7',
    MediaTrackNext: 'F9',
    Shift: 'ShiftLeft',
    Control: 'ControlLeft',
    Meta: 'MetaLeft',
    Alt: 'AltLeft',
    ' ': 'Space',
    Esc: 'Escape',
    F13: 'PrintScreen',
    F14: 'Insert',
    F15: 'Delete',
  };
  const codeFor = (e: KeyboardEvent) => (e.code && e.code !== 'Unidentified' ? e.code : e.key);
  function hardwareKey(e: KeyboardEvent) {
    if (
      active ||
      !linked ||
      !keys ||
      (e.target instanceof Element && e.target.closest('input,textarea,[contenteditable]'))
    )
      return;
    if (e.target === keys && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
    if (e.repeat) return;
    const id = codeFor(e);
    const code = aliases[id] ?? id.replace(/^Numpad([0-9])$/, 'Digit$1');
    const key = keyByCode.get(code) ?? keyByName.get(e.key.toUpperCase());
    if (key) keyDown(key, id);
  }
  $effect(() => {
    if (!linked || active) for (const id of down.keys()) if (!/^\d+$/.test(id)) keyUp(id);
  });
  const keyByCode = new Map<string, HTMLElement>(),
    keyByName = new Map<string, HTMLElement>();
  function hardwareRelease(e: KeyboardEvent) {
    keyUp(codeFor(e));
    if (e.key === 'Meta')
      for (const key of down.keys()) if (key.startsWith('Key') || key.startsWith('Digit')) keyUp(key);
  }
  onMount(() => {
    for (const cap of keys.querySelectorAll('i')) {
      keyByCode.set(cap.dataset.code!, cap);
      keyByName.set(cap.dataset.key!.toUpperCase(), cap);
    }
    const watch = new ResizeObserver(measure);
    watch.observe(keys.closest('.space')!);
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
  onkeydown={hardwareKey}
  onkeyup={hardwareRelease}
  onblur={() => {
    for (const id of down.keys()) keyUp(id);
  }}
/>
<div class="hardware" inert={active}>
  {#each sockets as _, i}
    <button
      class={['port', { held, near: closest === i }]}
      data-port={i}
      hidden={!front || i === ms || i === kb || (kb >= 0 && ms >= 0)}
      bind:this={ports[i]}
      aria-label={'Connect ' + deviceFor(i) + ' to USB ' + (i + 1)}
      onclick={() => insert(i)}
    >
      <span></span>
    </button>
  {/each}
  <USB
    device="keyboard"
    bind:this={keyboardCable}
    port={kb}
    other={() => ms}
    update={(index) => update('keyboard', index)}
    {paintPart}
    {aim}
    {invalidate}
  />
  <USB
    device="mouse"
    bind:this={mouseCable}
    port={ms}
    other={() => kb}
    update={(index) => update('mouse', index)}
    {paintPart}
    {aim}
    {invalidate}
  />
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
        if (!e.detail && !down.has('Enter') && !down.has('Space')) {
          const cap = keyByCode.get('Space');
          if (cap) keyDown(cap);
        }
      }}
    >
      <span class="joint" bind:this={jack}></span>
      {#each rows as row}
        <span class="key-row" aria-hidden="true">
          {#each row as key}
            <i style:flex={key.width} data-code={key.code} data-key={key.name} data-width={key.width}>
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
  .port {
    position: fixed;
    top: 0;
    left: 0;
    pointer-events: auto;
    z-index: 4;
    touch-action: manipulation;
    display: grid;
    place-items: center;
    transition: none;
  }
  .port[hidden] {
    display: none;
  }
  .port span {
    position: absolute;
    width: var(--hole);
    height: calc(var(--hole) * 0.62);
    border: 2px dashed #fff8d4;
    border-radius: 28% / 40%;
    opacity: 1;
    pointer-events: none;
    filter: drop-shadow(0 1px 1px #523315ce);
    animation: guide 1.75s ease both;
    transition:
      scale 0.21s var(--out),
      box-shadow 0.2s;
  }
  @keyframes guide {
    0%,
    63% {
      opacity: 0;
    }
    100% {
      opacity: 1;
    }
  }
  .port.held span,
  .port:hover span {
    animation: none;
  }
  @media (max-width: 780px) {
    .port span {
      border-width: 1px;
    }
  }
  .port.near span,
  .port:hover span {
    scale: 1.09;
    box-shadow:
      0 0 11px #fffbd3,
      inset 0 0 9px #ffed91c9;
  }
  .keyboard,
  .mouse {
    pointer-events: auto;
  }
  .peripherals {
    position: absolute;
    will-change: transform;
    z-index: 3;
    bottom: calc(var(--room) * 0.01 + var(--safe-bottom));
    width: min(40vw, 58svh);
    right: 12%;
    height: calc(var(--room) * 0.2);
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
    top: -7px;
    width: clamp(6px, 0.59vw, 10px);
    height: 9px;
    translate: -50% 0;
    background: repeating-linear-gradient(#cbbfa8 0 2px, #9a917e 2px 3px);
    box-shadow:
      inset 1px 0 #fff5d566,
      inset -1px 0 #71685090,
      0 1px 1px #3e351e77;
    border-radius: 2px;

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
    background:
      linear-gradient(#fff9, transparent 1px, transparent calc(100% - 1px), #64606845),
      linear-gradient(90deg, transparent calc(100% - 1px), #64606838),
      linear-gradient(110deg, #f9f9f8, #e6e6ec);
    box-shadow:
      0 1px #554f55,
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
  i:is([data-key='Esc'], [data-key='Insert'], [data-key='Delete'])::after {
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
      right: calc(50% - min(33vw, var(--room) * 0.205));
      width: min(66vw, var(--room) * 0.41);
      bottom: calc(var(--room) * 0.163 + var(--safe-bottom));
      height: calc(var(--room) * 0.108);
    }
    .keyboard {
      padding: 1.38%;
      height: 85%;
    }
    .keyboard i {
      box-shadow: 0 0 0 0.32cqw #312f2c80;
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
