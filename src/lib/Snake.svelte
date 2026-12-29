<script lang="ts">
  import { onMount } from 'svelte';
  import { play } from './sound.svelte';

  let { active }: { active: boolean } = $props();
  const size = 16;
  const keys = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'];
  const steps = [-1, -size, size, 1];
  let body = $state([134, 133, 132, 131]);
  let food = $state(139);
  let mode = $state<'Start' | 'Pause' | 'Resume' | 'Retry' | 'Won'>('Start');
  let direction = $state(1);
  let next = 1;
  let best = $state(0);
  const score = $derived(body.length - 4);
  const status = $derived(
    mode === 'Retry' ? 'Game over' : mode === 'Won' ? 'You won!' : mode === 'Resume' ? 'Paused' : '',
  );

  function toggle() {
    if (mode === 'Retry' || mode === 'Won') {
      body = [134, 133, 132, 131];
      food = 139;
      next = direction = 1;
    }
    mode = mode === 'Pause' ? 'Resume' : 'Pause';
    play();
  }

  function turn(index: number) {
    if (mode !== 'Pause') toggle();
    if (steps[index] !== -direction) next = steps[index];
  }

  let origin: [number, number] | undefined;
  function swipe(e: PointerEvent) {
    if (!origin) return;
    const dx = e.clientX - origin[0],
      dy = e.clientY - origin[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 13) return;
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 0) : dy > 0 ? 2 : 1);
    origin = [e.clientX, e.clientY];
  }

  function step() {
    if (!active || mode !== 'Pause') return;
    direction = next;
    const head = body[0] + direction;
    if (
      head < 0 ||
      head >= size * size ||
      Math.abs((head % size) - (body[0] % size)) > 1 ||
      body.slice(0, -1).includes(head)
    ) {
      mode = 'Retry';
      play('close');
      return;
    }
    body.unshift(head);
    if (head !== food) {
      body.pop();
      return;
    }
    play('tick');
    best = Math.max(best, body.length - 4);
    try {
      localStorage.setItem('snake-best', String(best));
    } catch {}
    const free = Array.from({ length: size * size }, (_, i) => i).filter((i) => !body.includes(i));
    if (!free.length) {
      mode = 'Won';
      return;
    }
    food = free[Math.floor(Math.random() * free.length)];
  }
  function key(e: KeyboardEvent) {
    if (!active || e.metaKey || e.ctrlKey || e.altKey) return;
    const index = keys.indexOf(e.key);
    if (index !== -1) {
      e.preventDefault();
      turn(index);
    } else if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      toggle();
    }
  }
  onMount(() => {
    try {
      best = Number(localStorage.getItem('snake-best')) || 0;
    } catch {}
    const timer = setInterval(step, 185);
    return () => clearInterval(timer);
  });
</script>

<svelte:window
  onkeydown={key}
  onblur={() => {
    if (mode === 'Pause') mode = 'Resume';
  }}
/>
<div class="arcade">
  <svg
    class="board"
    onpointerdown={(e) => {
      origin = [e.clientX, e.clientY];
      e.currentTarget.setPointerCapture(e.pointerId);
    }}
    onpointermove={swipe}
    onlostpointercapture={() => (origin = undefined)}
    viewBox="0 0 16 16"
    aria-label="Snake game board"
    role="img"
  >
    <defs>
      <pattern id="field" width="1" height="1" patternUnits="userSpaceOnUse">
        <rect x=".42" y=".42" width=".16" height=".16" fill="#507979" opacity=".25" />
      </pattern>
    </defs>
    <rect width="16" height="16" fill="url(#field)" />
    {#each body as block, i}
      <rect
        x={(block % size) + 0.04}
        y={Math.floor(block / size) + 0.04}
        width=".92"
        height=".92"
        fill={i === 0 ? '#122c2a' : i % 2 ? '#326652' : '#428463'}
      />
    {/each}
    <g
      transform={'translate(' +
        ((body[0] % size) + 0.5) +
        ' ' +
        (Math.floor(body[0] / size) + 0.5) +
        ') rotate(' +
        (direction === 1 ? 0 : direction === -1 ? 180 : direction === size ? 90 : -90) +
        ')'}
    >
      <path d="M0 -.32h.22v.19H0zm0 .45h.22v.19H0z" fill="#fbfce1" />
    </g>
    {#if mode !== 'Won'}
      <g transform={'translate(' + (food % size) + ' ' + Math.floor(food / size) + ')'}>
        <path fill="#b63720" d="M.2 .18h.6v.14h.15v.44H.8v.17H.2V.76H.05V.32H.2z" />
        <path fill="#16502e" d="M.43 .22V0h.36v.12H.6v.1z" />
        <path fill="#ffbe89" d="M.22 .35H.4v.15H.22z" />
      </g>
    {/if}
    {#if status}
      <rect y="5.8" width="16" height="2.4" fill="#153a2e" />
      <text x="8" y="7.42" text-anchor="middle" fill="#e4f9d5">{status}</text>
    {/if}
  </svg>
  <div class="controls">
    <div class="score" aria-live="polite">
      <span class="sr-only">{status}</span>
      {#key score}<span>Score {score}</span>{/key}<br />Best {best}
    </div>
    <button class="start" onclick={toggle}>{mode === 'Won' ? 'Replay' : mode}</button>
    <div class="pad">
      {#each keys as key, i}
        <button aria-label={key} onclick={() => turn(i)}>{['←', '↑', '↓', '→'][i]}</button>
      {/each}
    </div>
  </div>
</div>

<style>
  .arcade {
    display: flex;
    align-items: center;
    justify-content: space-evenly;
    container-type: size;
    container-name: game;
    overflow: auto;
  }
  .board {
    touch-action: none;
    background: #d5e6ce;
    box-shadow:
      inset 0 2px 6px #203d2636,
      2px 2px;
    border: 2px solid;
    stroke: none;
    width: min(54cqw, 88cqh);
    height: auto;
    flex: none;
  }
  .board text {
    font-size: 1.35px;
    font-weight: 700;
  }
  .score span:last-child {
    display: inline-block;
    animation: pop 0.2s var(--out);
  }
  @keyframes pop {
    from {
      color: #b63720;
      transform: scale(1.18);
    }
  }
  .controls {
    display: grid;
    justify-items: center;
    gap: 4cqh;
    font-size: clamp(12px, 3cqw, 18px);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
  }
  .start,
  .pad button {
    background: white;
    border: 1px solid;
    box-shadow: 2px 2px;
    padding: 0.5em;
    touch-action: manipulation;
  }
  .start {
    min-width: 6em;
    color: #fff;
    background: var(--ink);
    box-shadow:
      inset 0 0 0 2px var(--paper),
      2px 2px var(--ink);
    border-color: var(--ink);
  }
  button:active {
    transform: translate(2px, 2px);
    box-shadow: none;
  }
  .pad {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 3px;
  }
  .pad button {
    width: clamp(26px, 9cqw, 46px);
    height: clamp(26px, 9cqw, 46px);
    padding: 0;
  }
  .pad button:nth-child(2) {
    grid-area: 1/2;
  }
  .pad button:not(:nth-child(2)) {
    grid-row: 2;
  }
  @container (max-aspect-ratio: 1/1) {
    .arcade {
      flex-direction: column;
    }
  }
  @container game (max-aspect-ratio: 1.1/1) {
    .board {
      width: min(84cqw, 56cqh);
    }
    .controls {
      grid-template-columns: auto auto;
      gap: 8px 20px;
      font-size: 13px;
    }
    .pad {
      grid-area: 1/2/3/3;
    }
    .pad button {
      width: min(14cqw, 14cqh);
      height: min(14cqw, 14cqh);
    }
  }
  @container game (max-height: 180px) {
    .pad button {
      height: 24px;
    }
    .controls {
      gap: 4px;
    }
  }
</style>
