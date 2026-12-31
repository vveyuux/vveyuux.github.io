<script lang="ts">
  import { onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import { cubicInOut } from 'svelte/easing';

  let { settled }: { settled: boolean } = $props();
  let complete = $state(0),
    total = $state(1),
    dismissed = $state(false),
    reduced = $state(false);
  const progress = $derived(Math.round((100 * (complete + Number(settled))) / total));
  const duck = [
    '        kkkkk   ',
    '       kyyhhyk  ',
    '      kyhyyyyyk ',
    '      kyyyyykyk ',
    '      kyyywyyyk ',
    '      kyyyyyoooo',
    'k      kyyyyorrk',
    'kyk    kyyykk   ',
    'kyykkkkyyyyyk   ',
    'kyyyhyyyyyyyk   ',
    ' kyywwwwyyywk   ',
    ' kyygyygggwk    ',
    '  kwwwwwwwk     ',
    '   kkkkkkk      ',
  ];
  const palette: Record<string, string> = {
    k: '#243e35',
    y: '#ffd13b',
    w: '#ffb734',
    g: '#df842e',
    o: '#ff8b32',
    r: '#dd5629',
    h: '#fff5ad',
  };
  function sprite(rows: string[]) {
    const ink: Record<string, string> = {};
    rows.forEach((line, y) =>
      [...line].forEach((key, x) => {
        if (key !== ' ') ink[key] = (ink[key] || '') + 'M' + x + ' ' + y + 'h1v1h-1z';
      }),
    );
    return Object.entries(ink);
  }
  const colors = sprite(duck);
  onMount(() => {
    reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (reduced || location.hash) {
      dismissed = true;
      return;
    }
    const image = (url: string) => {
      const im = new Image();
      im.src = url;
      return im.decode();
    };
    const resources = [
      document.fonts.load('400 64px "Jersey 10"'),
      document.fonts.load('500 24px Plex'),
      document.fonts.load('600 24px DM'),
      document.fonts.load('600 22px Caveat'),
      image('/assets/duck.svg'),
      image('/assets/case.webp'),
      new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    ];
    total = resources.length + 1;
    let live = true;
    const mark = () => {
      if (live) complete++;
    };
    for (const task of resources) task.then(mark, mark);
    const escape = setTimeout(() => (dismissed = true), 4300);
    return () => {
      live = false;
      clearTimeout(escape);
    };
  });
  $effect(() => {
    if (progress !== 100 || dismissed) return;
    const end = setTimeout(() => (dismissed = true), Math.max(340, 940 - performance.now()));
    return () => clearTimeout(end);
  });
</script>

{#if !dismissed}
  <div class="arrival" out:fade={{ duration: reduced ? 0 : 430, easing: cubicInOut }}>
    <div class="wall-edge" aria-hidden="true"></div>
    <div class="desk-edge" aria-hidden="true"></div>
    <div class="loading">
      <svg class="pond" viewBox="0 0 72 29" shape-rendering="crispEdges" aria-hidden="true">
        <path fill="#c4dcc2" d="M8 21h55v1h6v1h-7v1H13v-1H5v-1h3z" />
        <g class="wave" fill="#78ac9f">
          <path d="M3 21h8v1H3zM13 24h13v1H13zM24 26h21v1H24zM55 22h11v1H55zM46 25h7v1h-7z" />
        </g>
        <g class="swimmer">
          <g class="body">
            {#each colors as [key, d]}<path fill={palette[key]} {d} />{/each}
            <path class="eye" fill="#ffd13b" d="M12 3h1v1h-1z" />
          </g>
          <path d="M-5 13h12v1H-5zM9 13h9v1H9z" fill="#fffde9" />
          <path d="M3 14h9v1H3zM5 16h8v1H5z" fill="#e7bb50" opacity=".72" />
        </g>
        <path
          class="glint"
          fill="#58958c"
          d="M16 12h1v1h1v1h-1v1h-1v-1h-1v-1h1zM55 7h1v1h1v1h-1v1h-1V9h-1V8h1z"
        />
        <path fill="white" d="M9 17h6v1H9zM58 15h4v1h-4zM45 4h1v1h-1zM25 8h1v1h-1z" />
      </svg>
      <div
        class="track"
        role="progressbar"
        aria-label="Loading the desk"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow={progress}
      >
        <div class="fill" style:transform={'scaleX(' + progress / 100 + ')'}></div>
      </div>
    </div>
  </div>
{/if}

<style>
  .arrival {
    --wall-color: #d1e1d1;
    --desk-color: var(--wall-color);
    position: fixed;
    inset: 0;
    z-index: 30;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--wall-color) radial-gradient(ellipse at center, #fff9df, #edf1dc 49%, #bfd8cc);
    animation: failsafe 0s 5.5s forwards;
  }
  .arrival::before {
    content: '';
    position: absolute;
    inset: 0;
    opacity: 0.09;
    mix-blend-mode: multiply;
    background: url('./grain.svg?inline');
  }
  .loading {
    width: clamp(236px, 26vw, 320px);
    text-align: center;
    transform: translateY(-12%);
  }
  .pond {
    width: 100%;
    height: auto;
    display: block;
    stroke: none;
  }
  .track {
    position: relative;
    margin: 16px auto 0;
    width: 70%;
    background: #fffce9;
    padding: 3px;
    border: 2px solid #254839;
    box-shadow: 0 3px #25483933;
    clip-path: polygon(
      0 3px,
      3px 3px,
      3px 0,
      calc(100% - 3px) 0,
      calc(100% - 3px) 3px,
      100% 3px,
      100% calc(100% - 4px),
      calc(100% - 3px) calc(100% - 4px),
      calc(100% - 3px) 100%,
      3px 100%,
      3px calc(100% - 4px),
      0 calc(100% - 4px)
    );
  }
  .track::after {
    content: '';
    position: absolute;
    inset: 2px 3px;
    background: repeating-linear-gradient(
      to right,
      transparent 0 calc(6.25% - 2px),
      #fffce9 calc(6.25% - 2px) 6.25%
    );
  }
  .fill {
    height: 9px;
    background: linear-gradient(#86be89 0 25%, #438875 25% 76%, #275744 76%);
    transform-origin: left;
    transition: transform 0.32s steps(8);
    animation: begin 0.55s steps(12);
  }
  .swimmer {
    animation: swim 2.8s ease-in-out alternate infinite;
  }
  .body {
    animation: bob 0.95s steps(2) infinite;
  }
  .wave {
    animation: wave 1.4s steps(5) alternate infinite;
  }
  .glint,
  .eye {
    animation: blink 1.55s steps(1) infinite;
  }
  .glint {
    animation-delay: -0.82s;
    animation-duration: 0.68s;
  }
  @keyframes begin {
    from {
      transform: scaleX(0);
    }
  }
  @keyframes swim {
    from {
      transform: translate(21px, 9px);
    }
    to {
      transform: translate(37px, 9px);
    }
  }
  @keyframes wave {
    to {
      transform: translateX(-4px);
      opacity: 0.55;
    }
  }
  @keyframes bob {
    50% {
      transform: translateY(-1px);
    }
  }
  @keyframes blink {
    0%,
    44%,
    58%,
    100% {
      opacity: 0;
    }
    46% {
      opacity: 1;
    }
  }
  @keyframes failsafe {
    to {
      visibility: hidden;
      pointer-events: none;
    }
  }
  @media (scripting: none), (prefers-reduced-motion: reduce) {
    .arrival {
      display: none;
    }
  }
</style>
