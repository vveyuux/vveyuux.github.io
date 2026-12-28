<script lang="ts">
  import { onMount, tick } from 'svelte';
  import Desktop, { type App } from './Desktop.svelte';
  import { play } from './sound.svelte';

  let { active = $bindable(false), missing = false }: { active?: boolean; missing?: boolean } = $props();
  let stage: HTMLDivElement;
  let screen: HTMLDivElement;
  let trigger: HTMLButtonElement;
  let powered = $state(true);
  let app = $state<App>('About');
  let leaving = $state(false);
  let timer: ReturnType<typeof setTimeout>;

  function measure() {
    const rect = stage.getBoundingClientRect();
    const w = Math.round(Math.min(innerWidth * (innerWidth < 650 ? 0.91 : 0.78), innerHeight * 1.37) / 2) * 2;
    const h = Math.round(Math.min(innerHeight * 0.79, w * (innerHeight > innerWidth ? 1.92 : 0.9)) / 2) * 2;
    const vars = {
      width: w / 0.74,
      height: h / 0.44,
      sx: (rect.width * 0.74) / w,
      sy: (rect.height * 0.44) / h,
      dx: innerWidth / 2 - rect.left - rect.width / 2,
      dy: innerHeight / 2 - rect.top - rect.height * 0.34,
    };
    for (const [key, value] of Object.entries(vars))
      stage.style.setProperty('--' + key, value + (key.startsWith('s') ? '' : 'px'));
  }

  function follow(e: PointerEvent) {
    if (active || e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = stage.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) / innerWidth;
    const y = (e.clientY - r.top - r.height / 2) / innerHeight;
    stage.style.setProperty('--yaw', Math.max(-18, Math.min(12, x * 32 - 7)) + 'deg');
    stage.style.setProperty('--pitch', Math.max(-12, Math.min(3, -4 - y * 16)) + 'deg');
  }

  function power() {
    powered = !powered;
    play(powered ? 'open' : 'close');
  }

  export async function open(file: App = 'About') {
    if (!stage) return;
    clearTimeout(timer);
    measure();
    powered = true;
    app = file;
    leaving = false;
    active = true;
    play('open');
    await tick();
    screen.focus({ preventScroll: true });
  }

  async function close() {
    leaving = true;
    active = false;
    play('close');

    await tick();
    trigger.focus({ preventScroll: true });
    timer = setTimeout(() => (leaving = false), 920);
  }

  function keyboard(e: KeyboardEvent) {
    if (!active) return;
    if (e.key === 'Escape') close();
    if (e.key !== 'Tab') return;
    const list = screen.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],[tabindex="0"]');
    const first = list[0],
      last = list[list.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === screen)) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  }

  onMount(() => {
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  });
</script>

<svelte:window onresize={measure} onpointermove={follow} onkeydown={keyboard} />

<div class={['scene', { active, leaving, off: !powered }]} bind:this={stage}>
  <div class="backdrop"></div>
  <div class="ground"></div>
  <button
    class="socket"
    aria-label={powered ? 'Unplug computer' : 'Plug in computer'}
    onclick={power}
    inert={active}
  >
    <svg viewBox="0 0 136 82" aria-hidden="true">
      <path class="cord" d={powered ? 'M0 60C60 70 114 81 114 21' : 'M0 60C49 66 65 88 84 59'} />
    </svg>
    <span class="outlet"></span><span class="plug"></span>
  </button>
  <div class="lens">
    <div class="machine">
      <div class="side right"></div>
      <div class="side left"></div>
      <div class="side top"></div>
      <div class="base"></div>
      <div class="panel">
        <div class="recess"></div>
        <div class="gasket"></div>
        <div class="glass">
          <div class="picture">
            {#if missing}
              <div class="error">404</div>
            {:else}
              <div class="portrait" aria-hidden="true">
                <div class="microbar">◆ &nbsp; File &nbsp; Edit &nbsp; View &nbsp; Special</div>
                <div class="photo"></div>
                <div class="palette">✥ ✎<br />◫ ✕<br />▧ ●<br />☞ ◆<br />✚ ☼</div>
              </div>
            {/if}
            <div
              class="system"
              role="dialog"
              aria-modal="true"
              aria-label="Veerayuth’s computer"
              tabindex="-1"
              bind:this={screen}
              inert={!active}
            >
              {#if active || leaving}
                <Desktop {app} {close} {active} />
              {/if}
            </div>
          </div>
        </div>
        <div class="badge"><i></i> Vee 128K</div>
        <div class="drive"></div>
      </div>
    </div>
  </div>
  <button
    bind:this={trigger}
    class="trigger"
    aria-label={powered ? 'Zoom into computer' : 'Turn on computer'}
    aria-haspopup="dialog"
    inert={active}
    onclick={() => (powered ? open() : power())}
  >
    <span>{powered ? 'Zoom in' : 'Power on'}</span>
  </button>
</div>

<style>
  .scene {
    width: clamp(128px, 18.2svh, 166px);
    aspect-ratio: 0.76;
    position: relative;
    margin-left: 3px;
    --width: 1100px;
    --height: 1460px;
    --sx: 0.14;
    --sy: 0.14;
    --yaw: -8deg;
    --pitch: -5deg;
    --travel: 880ms cubic-bezier(0.65, 0, 0.17, 1);
  }
  .scene.active,
  .scene.leaving {
    z-index: 10;
  }
  .backdrop {
    position: fixed;
    inset: 0;
    background: radial-gradient(ellipse, #dfd4bb 30%, #efe7d5);
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.36s 0.23s;
  }
  .active .backdrop {
    opacity: 1;
    transition-delay: 0.27s;
    pointer-events: auto;
  }
  .ground {
    position: absolute;
    left: -12%;
    width: 139%;
    top: 90%;
    height: 19%;
    background: radial-gradient(ellipse, #32291560 0%, #51443225 46%, transparent 72%);
    filter: blur(4px);
    transition: opacity 0.35s;
  }
  .ground::before {
    content: '';
    position: absolute;
    inset: 30% 15% 42%;
    background: #32241170;
    border-radius: 50%;
  }
  .lens {
    position: absolute;
    left: 50%;
    top: 34%;
    width: var(--width);
    height: var(--height);
    transform-origin: 50% 34%;
    transform: translate(-50%, -34%) scale(var(--sx), var(--sy));

    perspective: calc(var(--width) * 5);
    perspective-origin: 50% 34%;
    pointer-events: none;
  }
  .active .lens,
  .leaving .lens {
    transition: transform var(--travel);
  }
  .active .lens {
    transform: translate(calc(-50% + var(--dx)), calc(-34% + var(--dy)));
  }
  .machine {
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
    transform: rotateX(var(--pitch)) rotateY(var(--yaw));
    transition: transform 0.52s var(--out);
  }
  .scene:has(.trigger:hover) .machine {
    transform: translateY(-2%) rotateX(-7deg) rotateY(-18deg);
  }
  .active .machine {
    transform: none !important;
    transition: transform 0.64s cubic-bezier(0.5, 0, 0.22, 1);
  }
  .active .ground,
  .active .socket,
  .active .trigger {
    opacity: 0;
    pointer-events: none;
  }
  .active .system {
    pointer-events: auto;
  }
  .side,
  .panel,
  .base,
  .recess,
  .gasket,
  .glass,
  .badge,
  .drive,
  .trigger,
  .picture,
  .portrait,
  .system,
  .photo {
    position: absolute;
  }
  .side {
    background: linear-gradient(90deg, #c3b69c, #aa9f89 95%, #c4b9a2);
    backface-visibility: hidden;
  }
  .right,
  .left {
    width: 78%;
    height: 95%;
    top: 1.8%;
    border-radius: 2%;
  }
  .right {
    left: 99%;
    transform-origin: left;
    transform: rotateY(90deg);
  }
  .left {
    right: 99%;
    transform-origin: right;
    transform: rotateY(-90deg);
  }
  .top {
    top: 1.5%;
    width: 98%;
    left: 1%;
    height: calc(var(--width) * 0.78);
    transform-origin: top;
    transform: rotateX(-90deg);
    background: #f2ebda;
    border-radius: 3%;
  }
  .right::before,
  .left::before {
    content: '';
    position: absolute;
    inset: 66% 10% 10% 38%;
    background: repeating-linear-gradient(#645b4d 0 5%, #caba9e 6% 10%);
  }
  .panel {
    inset: 0 0 11%;
    border-radius: 4% 4% 2.8% 2.8%;
    background: linear-gradient(120deg, #efe6d3, #ddd2bc 58%, #d0c5af);
    box-shadow:
      inset 0.4em 0.4em 1em #ffffff60,
      inset -0.6em -1em 1em #685b4540;
    font-size: calc(var(--width) * 0.032);
  }
  .panel::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: conic-gradient(
      from 45deg,
      #c2b8a5,
      #a99f8a 24%,
      #9d907b 26%,
      #b7a98f 49%,
      #d0c6b2 52%,
      #d8cdb6 74%,
      #fff9ed 76%,
      #efe7d8
    );
    mask:
      linear-gradient(#000 0 0) content-box,
      linear-gradient(#000 0 0);
    mask-composite: exclude;
    padding: 3.4%;
  }
  .base {
    inset: 81% 2% 2%;
    transform: translateZ(-1px);
    background: linear-gradient(#534632 29%, #968972 49%, #c2b59d 91%, #a59882);
    border-radius: 0 0 4% 4% / 0 0 18% 18%;
    box-shadow:
      inset 1em 0 1.3em #f6ead660,
      inset -1.5em 0 1em #695c4650;
  }
  .base::before {
    content: '';
    position: absolute;
    left: 4%;
    right: 4%;
    bottom: -7%;
    height: 8%;
    background: linear-gradient(90deg, #443c31 8%, transparent 8% 92%, #443c31 92%);
  }
  .base::after {
    content: '';
    position: absolute;
    inset: 58% 9% 3% 79%;
    background: repeating-linear-gradient(90deg, #716758 0 6%, transparent 7% 19%);
  }
  .recess {
    inset: 8% 6% 31.7%;
    border-radius: 5%;
    background: conic-gradient(
      from 54deg,
      #b3a68f,
      #c6baa3 19%,
      #f9efdb 21%,
      #e4dac4 49%,
      #a69a84 51%,
      #807560 69%,
      #736854 71%,
      #948973
    );
    box-shadow:
      inset 0 0.25em 0.45em #4c3e284d,
      0 0.12em 0.1em #fff9,
      0 -0.1em 0.11em #76695290;
  }
  .gasket {
    inset: 11.1% 10% 34.4%;
    background: linear-gradient(120deg, #554f45, #181916 35%, #3f403a 80%, #65655c);
    border-radius: 6% / 8%;
    box-shadow:
      0 -0.3em 0.6em #302b24a0,
      inset 0 0.1em 0.22em #151511;
  }
  .glass {
    left: 13%;
    top: 13.48315%;
    width: 74%;
    height: 49.4382%;
    background: radial-gradient(ellipse at 50% 90%, #353733, #151719 95%);
    border-radius: 7% / 8%;
    overflow: hidden;
    box-shadow:
      0 0 0 0.28em #161714,
      0 0 0.2em 0.25em #101312;
    container-type: size;
  }
  .glass::after,
  .glass::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 3;
    pointer-events: none;
    border-radius: inherit;
    background:
      radial-gradient(ellipse at 50% 50%, transparent 53%, #001c2430 100%),
      linear-gradient(135deg, #fff5, transparent 22%, transparent 78%, #fff1);
    box-shadow:
      inset 0 0 2.4cqw #060e1490,
      inset 0.25cqw 0.45cqw 0.65cqw #fffd;
  }
  .glass::before {
    background: repeating-linear-gradient(transparent 0 2px, #13374809 2px 3px);
    box-shadow: none;
  }
  .picture,
  .portrait,
  .system {
    inset: 0;
  }
  .picture {
    transform: scale(1);
    transition:
      transform 0.36s var(--out),
      filter 0.38s;
    background: #a7e1df;
  }
  .off .picture {
    transform: scale(0, 0.006);
    filter: brightness(4);
    transition:
      transform 0.25s 0.16s,
      filter 0.2s;
    animation: shutdown 0.42s both;
  }
  @keyframes shutdown {
    0% {
      transform: scale(1);
    }
    60% {
      transform: scale(1, 0.009);
    }
    100% {
      transform: scale(0, 0.009);
    }
  }
  .portrait {
    color: #123138;
    background: #86bbbf;
    font: bold 2.7cqw monospace;
  }
  .microbar {
    padding: 1cqh 4cqw;
    background: #c7faff;
    border-bottom: 0.36cqw solid;
  }
  .photo {
    inset: 12% 8% 5% 18%;
    display: grid;
    place-items: center;
    background: #47888f url('/assets/portrait.webp') center top / 100% 116% no-repeat;
    background-blend-mode: luminosity;
    border: 0.4cqw solid;
    box-shadow: 1cqw 1cqw #23505d;
    overflow: hidden;
  }
  .photo::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(#36bdc830, #51e3f240), repeating-linear-gradient(transparent 0 2%, #0625341c 2% 3%);
  }
  .palette {
    position: absolute;
    top: 15%;
    left: 3%;
    padding: 1.6cqw;
    background: #b8ebf0;
    border: 0.4cqw solid;
    line-height: 1.55;
  }
  .system {
    opacity: 0;
    clip-path: inset(49.9% 0);
    transition:
      clip-path 0.38s var(--out),
      opacity 0.09s 0.2s;
    outline: none;
  }
  .active .system {
    opacity: 1;
    clip-path: inset(0);
    transition-delay: 0.28s;
  }
  .badge {
    left: 10%;
    top: 80%;
    display: flex;
    align-items: center;
    gap: 0.65em;
    font: 600 1em monospace;
    color: #665a45;
  }
  .badge i {
    width: 2em;
    height: 2em;
    background: linear-gradient(
      #6a9f47 0 23%,
      #ffba42 23% 43%,
      #dd5b35 43% 65%,
      #96468e 65% 81%,
      #476899 81%
    );
    clip-path: polygon(0 0, 35% 0, 50% 56%, 65% 0, 100% 0, 70% 100%, 30% 100%);
  }
  .drive {
    top: 80%;
    left: 53%;
    width: 37%;
    height: 4%;
    background: linear-gradient(#97876e, #161410 25% 70%, #fffae4 80%);
    box-shadow: 0 -0.14em 0.14em #6e634e;
  }
  .drive::after {
    content: '';
    position: absolute;
    right: 4%;
    top: -31%;
    width: 23%;
    height: 175%;
    background: linear-gradient(#493f32 12%, #786e60 12% 40%, #231f1a 43% 65%, #4a4238 70%);
  }
  .trigger {
    inset: -5%;
    width: 110%;
    cursor: zoom-in;
  }
  .trigger span {
    position: absolute;
    top: 105%;
    left: 50%;
    transform: translate(-50%, 5px);
    opacity: 0;
    background: #393939;
    color: white;
    border-radius: 7px;
    font: 500 13px DM;
    padding: 5px 10px;
    white-space: nowrap;
    transition: 0.2s;
  }
  .trigger:is(:hover, :focus-visible) span {
    transform: translate(-50%, 0);
    opacity: 1;
  }
  .socket {
    position: absolute;
    left: 81%;
    top: 19%;
    width: 90%;
    aspect-ratio: 136/82;
    transition: opacity 0.25s;
  }
  .socket svg {
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .cord {
    stroke: #aaa8a3;
    stroke-width: 1.6;
    filter: drop-shadow(0 1px 0.4px white);
    transition: d 0.55s var(--out);
  }
  .outlet {
    position: absolute;
    top: 0;
    left: 73%;
    width: 22%;
    height: 44%;
    border-radius: 18%;
    background:
      radial-gradient(circle at 39% 50%, #817e74 4%, transparent 6%),
      radial-gradient(circle at 63% 50%, #817e74 4%, transparent 6%), linear-gradient(135deg, #fff, #ebeae6);
    border: 1px solid #d4d2cc;
    box-shadow: 0 2px 3px #29201315;
  }
  .plug {
    position: absolute;
    width: 10%;
    aspect-ratio: 1;
    left: 79%;
    top: 14%;
    border-radius: 50% 50% 35% 35%;
    background: linear-gradient(135deg, #dfddd5, #a09d92);
    box-shadow: 0 2px 3px #42341d57;
    transition: transform 0.5s var(--out);
  }
  .plug::after {
    content: '';
    position: absolute;
    inset: 80% 32% -20%;
    background: #aca99f;
  }
  .socket:hover .plug {
    transform: translateY(21%);
  }
  .off .plug {
    transform: translate(-208%, 282%) rotate(33deg);
  }
  .off .plug::before {
    content: '';
    position: absolute;
    inset: -38% 24% 95%;
    border-inline: 2px solid #888;
  }
  @media (max-width: 650px) {
    .scene {
      width: clamp(110px, 16svh, 145px);
    }
    .glass {
      border-radius: 6% / 4%;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .machine,
    .scene:has(.trigger:hover) .machine {
      transform: none;
    }
  }
  .portrait {
    transition:
      filter 0.2s 0.16s,
      opacity 0.25s 0.12s;
  }
  .active .portrait {
    filter: brightness(1.45);
    opacity: 0;
    transition-delay: 0.22s;
  }
  .scene:not(.active) .glass::before {
    display: none;
  }
  @media (max-height: 550px) and (min-width: 650px) {
    .scene {
      width: 104px;
      margin-right: 50px;
    }
    .socket {
      width: 69%;
      left: 82%;
    }
  }
  .error {
    display: grid;
    place-content: center;
    height: 100%;
    font: bold 32cqw monospace;
    background: #eaf5f4;
  }
  .scene:has(.error) {
    --sx: 0.137;
    --sy: 0.136;
    width: 151px;
    pointer-events: none;
    margin: 0;
  }
  .scene:has(.error) .socket,
  .scene:has(.error) .trigger {
    display: none;
  }
</style>
