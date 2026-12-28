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
  let direction = 1;
  let next = 1;
  let best = $state(0);
  const score = $derived(body.length - 4);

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
    if (!active) return;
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
    {#each body as block, i}
      <rect
        x={(block % size) + 0.04}
        y={Math.floor(block / size) + 0.04}
        width=".92"
        height=".92"
        fill={i === 0 ? '#122c2a' : '#38716a'}
      />
    {/each}
    <circle cx={(food % size) + 0.5} cy={Math.floor(food / size) + 0.5} r=".45" fill="#b63328" />
  </svg>
  <div class="controls">
    <div class="score">Score {score}<br />Best {best}</div>
    <button class="start" onclick={toggle}>{mode}</button>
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
    border: 2px solid;
    stroke: none;
    width: min(54cqw, 88cqh);
    height: auto;
    flex: none;
  }
  .controls {
    display: grid;
    justify-items: center;
    gap: 4cqh;
    font: bold clamp(12px, 3cqw, 18px) monospace;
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
