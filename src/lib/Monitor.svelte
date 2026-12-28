<script lang="ts">
  import type { Disk } from './drive';
  import { projects } from './projects';
  import Lake from './Lake.svelte';
  import Icon from './Icon.svelte';
  import { clamp } from './camera';
  import { onDestroy } from 'svelte';
  let { mounted, reading, sleeping }: { mounted: Disk | null; reading: boolean; sleeping: boolean } =
    $props();
  let x = $state(0.53),
    y = $state(0.5),
    shown = $state(false),
    click = $state(0);
  let hide: ReturnType<typeof setTimeout>;
  export function point(dx: number, dy: number, press: boolean) {
    x = clamp(x + dx, 0.03, 0.9);
    y = clamp(y + dy, 0.06, 0.87);
    shown = true;
    if (press) click++;
    clearTimeout(hide);
    hide = setTimeout(() => (shown = false), 4800);
  }
  export function overPreview() {
    return x > 0.05 && x < 0.95 && y > 0.19 && y < 0.93;
  }
  export function hidePointer() {
    clearTimeout(hide);
    shown = false;
    click = 0;
  }
  onDestroy(() => clearTimeout(hide));
</script>

<div class="monitor" aria-hidden="true">
  {#if sleeping}
    <div class="sleep">
      <div class="matrix">
        {#each Array(14) as _, i}
          <span style:--i={i}>10011010</span>
        {/each}
      </div>
      <div class="travel">
        <svg class="duck" viewBox="0 0 32 32" shape-rendering="crispEdges">
          <defs>
            <pattern id="phosphor" width="2" height="2" patternUnits="userSpaceOnUse">
              <rect width="1.85" height="1.85" fill="#77ff9f" />
            </pattern>
          </defs>
          <path
            fill="url(#phosphor)"
            fill-rule="evenodd"
            d="M2 12L8 16H14V14H12V8H14V6H16V4H24V6H26V10H28V12H32V16H26V18H22V20H24V24H22V26H18V28H8V26H6V24H4V20H2ZM20 8H24V12H20ZM8 20H16V22H8Z"
          />
        </svg>
      </div>
    </div>
  {:else if mounted}
    <div class={['preview', { reading }]}>
      <div class="bar">◆ &nbsp; Vee OS &nbsp; &nbsp; A:/</div>
      <div class={['preview-body', { targeted: !reading && shown && overPreview() }]}>
        {#if reading}
          <b>Reading disk…</b>
          <div class="progress"></div>
        {:else}
          <div class="headline"><Icon name={mounted} />{mounted === 'Arcade' ? 'Pixel Snake' : mounted}</div>
          {#if mounted === 'Projects'}
            {#each projects as project}
              <div class="row">▸ {project.title}</div>
            {/each}
          {:else if mounted === 'Experience'}
            <div class="row">Sirisoft / Developer</div>
            <div class="row">SCB TechX / Intern</div>
          {:else}
            <svg class="snake" viewBox="0 0 100 22">
              <path d="M1 18H24V5H45V17H70V8H82" stroke-width="6" stroke-linecap="square" /><rect
                x="91"
                y="5"
                width="6"
                height="6"
                fill="#be4624"
              />
            </svg>
            <div class="row">Press to play</div>
          {/if}
        {/if}
      </div>
    </div>
  {:else}<Lake />{/if}
  {#if !sleeping && shown}
    <span class="pointer" style:left={x * 100 + '%'} style:top={y * 100 + '%'}>
      <svg viewBox="0 0 18 23"><path d="M2 1v18l4-4 3 6 4-2-3-6h6z" /></svg>
      {#key click}{#if click}<i></i>{/if}{/key}
    </span>
  {/if}
</div>

<style>
  .monitor,
  .sleep,
  .matrix,
  .travel,
  .preview {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }
  .monitor {
    pointer-events: none;
    container-type: size;
    height: 77.142857cqw;
    transform-origin: top left;
    transform: scaleY(var(--stretch));
  }
  .sleep {
    background: radial-gradient(ellipse, #10382d 0%, #041611 86%);
    animation: warm 0.35s ease;
  }
  .matrix {
    display: flex;
    justify-content: space-evenly;
    color: #66ffaa;
    opacity: 0.24;
    mask-image: linear-gradient(transparent, #000 25% 74%, transparent);
  }
  .matrix span {
    font: bold 4.5cqw monospace;
    writing-mode: vertical-lr;
    text-orientation: upright;
    animation: rain 4.2s linear infinite;
    animation-delay: calc(-0.7s * var(--i));
  }
  @keyframes rain {
    from {
      transform: translateY(-100%);
    }
    to {
      transform: translateY(100%);
    }
  }
  .travel {
    width: 35%;
    height: 100%;
    overflow: visible;
    animation: across 3.65s linear infinite alternate;
  }
  .duck {
    stroke: none;
    position: absolute;
    top: 0;
    width: 100%;
    height: auto;
    filter: drop-shadow(0 0 1.6cqw #55ff97aa);
    animation: down 2.36s linear infinite alternate;
  }
  @keyframes across {
    from {
      translate: 2cqw 0;
    }
    to {
      translate: 63cqw 0;
    }
  }
  @keyframes down {
    from {
      translate: 0 0;
    }
    to {
      translate: 0 calc(100cqh - 35cqw);
    }
  }
  .preview {
    background: repeating-conic-gradient(#629a98 0 25%, #a2cfc7 0 50%) 0 0/2cqw 2cqw;
    color: #153836;
    font:
      700 5cqw/1.23 ui-monospace,
      monospace;
  }
  .bar {
    padding: 1.2cqh 5cqw;
    background: #d9fff2;
    border-bottom: 0.8cqw solid;
  }
  .preview-body {
    position: absolute;
    inset: 19% 5% 7%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 2.6cqh;
    background: #dbfff0;
    box-shadow: 1.5cqw 1.5cqw;
    border: 0.8cqw solid;
    padding: 2cqw 4cqw;
    animation: warm 0.23s var(--out);
  }
  .preview-body.targeted {
    background: #effff9;
    outline: 1.4cqw solid #265354;
  }
  .preview-body .row {
    letter-spacing: -0.025em;
    font:
      600 5.45cqw/1.1 DM,
      sans-serif;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .headline {
    display: flex;
    align-items: center;
    gap: 4cqw;
    font:
      750 10.4cqw/1 DM,
      sans-serif;
    letter-spacing: -0.04em;
  }
  .headline :global(svg) {
    width: 11.6cqw;
    height: 11.6cqw;
  }
  .snake {
    height: 14cqh;
    width: 100%;
  }
  .progress {
    height: 10cqh;
    border: 1cqw solid;
    padding: 0.9cqw;
  }
  .progress::after {
    content: '';
    display: block;
    width: 100%;
    height: 100%;
    background: repeating-linear-gradient(90deg, #163d32 0 4cqw, transparent 4cqw 5cqw);
    animation: read 0.75s steps(12);
  }
  @keyframes read {
    from {
      width: 0;
    }
  }
  .pointer {
    position: absolute;
    width: 9%;
    aspect-ratio: 18/23;
    filter: drop-shadow(0.6cqw 1cqw 0.4cqw #0006);
  }
  .pointer svg {
    width: 100%;
    height: 100%;
    display: block;
    fill: #fff;
    stroke: #102b27;
    stroke-width: 2;
  }
  .pointer i {
    position: absolute;
    left: -100%;
    top: -75%;
    width: 200%;
    aspect-ratio: 1;
    border: 1.4cqw solid white;
    border-radius: 50%;
    opacity: 0;
    animation: ping 0.37s ease-out;
  }
  @keyframes ping {
    from {
      opacity: 1;
      scale: 0.3;
    }
    to {
      opacity: 0;
      scale: 1.7;
    }
  }
  @keyframes warm {
    from {
      opacity: 0;
    }
  }
</style>
