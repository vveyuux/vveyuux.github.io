<script lang="ts">
  import { onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import { cubicInOut } from 'svelte/easing';

  let { settled }: { settled: boolean } = $props();
  let started = $state(false),
    expired = $state(false);
  let reduced = $state(false);
  onMount(() => {
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || location.hash) {
      expired = true;
      return;
    }
    const now = performance.now();
    const first = setTimeout(() => (started = true), Math.max(0, 900 - now));
    const last = setTimeout(() => (expired = true), Math.max(0, 1850 - now));
    return () => {
      clearTimeout(first);
      clearTimeout(last);
    };
  });
</script>

{#if !expired && !(settled && started)}
  <div
    class="arrival"
    role="status"
    aria-label="Loading the desk"
    out:fade={{ duration: reduced ? 0 : 470, easing: cubicInOut }}
  >
    <svg viewBox="0 0 320 174" aria-hidden="true">
      <defs>
        <radialGradient id="pond">
          <stop stop-color="#85cdb4" stop-opacity=".44" /><stop
            offset="1"
            stop-color="#a3d6b9"
            stop-opacity="0"
          />
        </radialGradient>
        <radialGradient id="duck-yellow" cx=".39" cy=".22" r=".78">
          <stop stop-color="#fff185" /><stop offset=".53" stop-color="#ffca2e" /><stop
            offset=".94"
            stop-color="#ffac18"
          /><stop offset="1" stop-color="#d98313" />
        </radialGradient>
        <linearGradient id="wing" x1=".38" y1="0" x2=".6" y2="1">
          <stop stop-color="#ffe86c" /><stop offset="1" stop-color="#f8a21a" />
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="119" rx="154" ry="54" fill="url(#pond)" />
      <g class="waves">
        <ellipse cx="160" cy="113" rx="87" ry="11" />
        <ellipse cx="160" cy="114" rx="87" ry="11" style="animation-delay:-.78s" />
      </g>
      <g class="swim">
        <ellipse cx="157" cy="114" rx="43" ry="5.5" fill="#276550" opacity=".19" />
        <path fill="#f4aa20" opacity=".5" d="M130 118q29 3 54-1l-6 4-45 1zm21 7h24l-8 3h-20z" />
        <g class="bob">
          <path
            fill="url(#duck-yellow)"
            d="M119 81Q130 91 146 84Q176 74 190 90Q202 109 177 114Q151 120 133 111Q115 102 119 81Z"
          />
          <path fill="#dd8b18" d="M136 95q19-8 32 4q-14 18-32-4Z" />
          <path fill="url(#wing)" d="M132 91q13 4 19 1q20-4 18 8q-3 8-19 6q-14-2-18-15Z" />
          <circle fill="url(#duck-yellow)" cx="172" cy="71" r="24" />
          <path fill="#fff9cb" opacity=".82" d="M157 64q2-9 12-11q4 0 3 3q-7 1-11 9q-4 3-4-1" />
          <path fill="#c05512" d="M184 77l22 1q0 7-17 7q-5-1-5-8Z" />
          <path fill="#ff7728" d="M184 74q3-3 9-1q7 3 14 0q4 7-13 8q-13 1-10-7Z" />
          <g class="eye">
            <ellipse cx="179" cy="67" rx="3.2" ry="4.1" fill="#372920" /><circle
              cx="180"
              cy="65"
              r="1.1"
              fill="white"
            />
          </g>
        </g>
        <path fill="none" stroke="#fffcde" stroke-width="2.2" d="M113 111q19 6 42 5m26-2q17-3 26-1" />
      </g>
      <g class="glints" stroke="#fffef0" stroke-width="2.7">
        <path d="M82 126h23m-40-19h17m121 32h20m17-24h24" />
        <path d="M225 86v10m-4-5h8M95 73v12m-5-6h10" />
      </g>
    </svg>
  </div>
{/if}

<style>
  .arrival {
    position: fixed;
    inset: 0;
    z-index: 30;
    display: grid;
    place-items: center;
    background: radial-gradient(ellipse at center, #fff9df 0%, #edf1dc 48%, #bfd8cc);
    pointer-events: none;
    animation: failsafe 0s 4s forwards;
  }
  .arrival::after {
    content: '';
    position: absolute;
    inset: 0;
    background: url('./grain.svg?inline');
    opacity: 0.105;
    mix-blend-mode: multiply;
  }
  svg {
    width: clamp(242px, 32vw, 385px);
    height: auto;
    stroke: none;
    overflow: visible;
  }
  .waves {
    stroke: #4d9887;
    fill: none;
    stroke-width: 1.6;
  }
  .waves ellipse {
    transform-origin: 160px 113px;
    animation: ripple 1.56s ease-out infinite;
  }
  .swim {
    animation: swim 1.95s cubic-bezier(0.22, 0.61, 0.36, 1) both;
  }
  .bob {
    transform-origin: 155px 103px;
    animation: bob 0.74s ease-in-out infinite alternate;
  }
  .eye {
    transform-origin: 179px 67px;
    animation: blink 1.65s linear infinite;
  }
  .glints {
    animation: shine 1.28s alternate infinite;
  }
  @keyframes swim {
    from {
      transform: translateX(-52px);
    }
    to {
      transform: translateX(34px);
    }
  }
  @keyframes ripple {
    from {
      transform: scale(0.5, 0.4);
      opacity: 0.5;
    }
    to {
      transform: scale(1.56, 2);
      opacity: 0;
    }
  }
  @keyframes bob {
    0% {
      transform: translateY(1.4px) rotate(-3deg);
    }
    100% {
      transform: translateY(-2px) rotate(4deg);
    }
  }
  @keyframes shine {
    from {
      opacity: 0.36;
    }
    to {
      opacity: 0.96;
    }
  }
  @keyframes blink {
    0%,
    36%,
    44%,
    100% {
      transform: scaleY(1);
    }
    40% {
      transform: scaleY(0.06);
    }
  }
  @keyframes failsafe {
    to {
      visibility: hidden;
    }
  }
  @media (scripting: none), (prefers-reduced-motion: reduce) {
    .arrival {
      display: none;
    }
  }
</style>
