<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { fade } from 'svelte/transition';
  import { cubicInOut } from 'svelte/easing';
  import { play } from './sound.svelte';

  let {
    active,
    linked,
    link,
    light = $bindable('noon'),
  }: { active: boolean; linked: boolean; link: () => void; light: string } = $props();
  const times = [
    {
      id: 'dawn',
      label: 'Dawn',
      hour: 4,
      sky: '#977ba1',
      wall: '#e3b7a8',
      desk: '#d49c7c',
      glow: '#ffedc4',
      angle: 149,
      x: 14,
    },
    {
      id: 'morning',
      label: 'Morning',
      hour: 6,
      sky: '#84acaa',
      wall: '#d2d9c1',
      desk: '#edb17a',
      glow: '#fff1c8',
      angle: 139,
      x: 22,
    },
    {
      id: 'late',
      label: 'Late AM',
      hour: 9,
      sky: '#7baea9',
      wall: '#c8dfd0',
      desk: '#e3af76',
      glow: '#fff9da',
      angle: 123,
      x: 35,
    },
    {
      id: 'noon',
      label: 'Noon',
      hour: 12,
      sky: '#729888',
      wall: '#cadace',
      desk: '#dfab71',
      glow: '#fff9de',
      angle: 105,
      x: 52,
    },
    {
      id: 'afternoon',
      label: 'Afternoon',
      hour: 14,
      sky: '#96aa8d',
      wall: '#e1c79d',
      desk: '#f2ae7c',
      glow: '#fff0cb',
      angle: 62,
      x: 69,
    },
    {
      id: 'sunset',
      label: 'Sunset',
      hour: 17,
      sky: '#985f69',
      wall: '#f2a77f',
      desk: '#f9a185',
      glow: '#ffe3ac',
      angle: 32,
      x: 81,
    },
    {
      id: 'evening',
      label: 'Evening',
      hour: 19,
      sky: '#202b4f',
      wall: '#48476b',
      desk: '#735f53',
      glow: '#ea9781',
      angle: 25,
      x: 88,
    },
    {
      id: 'midnight',
      label: 'Midnight',
      hour: 22,
      sky: '#0e192b',
      wall: '#224055',
      desk: '#57524b',
      glow: '#7db3bc',
      angle: 150,
      x: 78,
    },
  ];
  let choice = $state('auto');
  let local = $state('noon');
  let clock = $state('');
  let open = $state(false);
  let reduced = $state(false);
  let controls: HTMLDivElement;
  let button: HTMLButtonElement;
  let scene = $derived(times.find((t) => t.id === light) ?? times[3]);
  $effect(() => {
    const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const original = theme?.content;
    document.documentElement.style.setProperty('--wall-color', scene.wall);
    document.documentElement.style.setProperty('--desk-color', scene.desk);
    if (theme) theme.content = scene.wall;
    return () => {
      document.documentElement.style.removeProperty('--wall-color');
      document.documentElement.style.removeProperty('--desk-color');
      if (theme && original) theme.content = original;
    };
  });
  const isNight = (id: string) => id === 'evening' || id === 'midnight';
  function update() {
    const date = new Date();
    clock = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    local = times.filter((t) => date.getHours() >= t.hour).at(-1)?.id ?? 'midnight';
    light = choice === 'auto' ? local : choice;
  }
  function select(id: string) {
    choice = id;
    update();
    play('tap');
    try {
      localStorage.setItem('desk-light', id);
    } catch {}
    open = false;
    button.focus({ preventScroll: true });
  }
  async function keys(e: KeyboardEvent) {
    if (e.key === 'Escape' && open) {
      e.preventDefault();
      open = false;
      button.focus({ preventScroll: true });
      return;
    }
    if (e.key === 'ArrowDown' && e.target === button) {
      e.preventDefault();
      open = true;
      await tick();
      controls.querySelector<HTMLButtonElement>('.picker [aria-pressed=true]')?.focus();
    }
  }
  function dismiss(e: Event) {
    if (open && !controls.contains(e.target as Node)) open = false;
  }
  onMount(() => {
    try {
      const value = localStorage.getItem('desk-light');
      if (value && times.some((t) => t.id === value)) choice = value;
    } catch {}
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      reduced = media.matches;
      update();
    };
    sync();
    const id = setInterval(update, 15000);
    document.addEventListener('visibilitychange', update);
    media.addEventListener('change', sync);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', update);
      media.removeEventListener('change', sync);
    };
  });
</script>

<svelte:window onpointerdown={dismiss} onfocusin={dismiss} onkeydown={keys} />
{#key scene.id}
  <div
    class={['wall', { dark: isNight(scene.id) }]}
    aria-hidden="true"
    style:--sky={scene.sky}
    style:--wall={scene.wall}
    style:--glow={scene.glow}
    style:--x={scene.x + '%'}
    style:--angle={scene.angle + 'deg'}
    in:fade={{ duration: reduced ? 0 : 1100, easing: cubicInOut }}
    out:fade={{ duration: 0, delay: reduced ? 0 : 1100 }}
  >
    <div class="rays"></div>
    <div class="motes">
      {#each Array(23) as _, i}
        <i
          style:left={((i * 67 + i * i * 5.21 + 39) % 94) + 3 + '%'}
          style:top={((i * 12.77 + i * i * 0.84 + 7) % 63) + 2 + '%'}
          style:animation-delay={-i * 1.79 + 's'}
        ></i>
      {/each}
    </div>
  </div>
{/key}
<div role="group" aria-label="Lighting" class="lighting" bind:this={controls} inert={active}>
  <button
    class="keyboard-link"
    aria-label="Link physical keyboard"
    aria-pressed={linked}
    title={linked ? 'Disconnect physical keyboard' : 'Link physical keyboard'}
    onclick={() => {
      link();
      play('tick');
      open = false;
    }}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1.5" y="5.4" width="21" height="13.2" rx="2.4" />
      <path stroke-width="2.1" stroke-dasharray=".26 3.2" d="M5 9.3h14.3M5 12.1h14.3" />
      <path d="M8 15.3h8" />
      {#if !linked}<path stroke-width="2" d="M3 2l18 20" />{/if}
    </svg>
  </button>
  <button
    class="light-control"
    bind:this={button}
    aria-label={'Lighting / ' + scene.label + (choice === 'auto' ? ' / Automatic' : '')}
    title="Change lighting"
    aria-expanded={open}
    onclick={() => {
      open = !open;
      play('tick');
    }}
  >
    <svg class="sky-icon" viewBox="0 0 24 24" aria-hidden="true">
      <g class={{ visible: isNight(light) }}>
        <path d="M20.8 14a9 9 0 0 1-10.6-11A9.2 9.2 0 1 0 20.8 14Z" /><path d="M17 2v6m-3-3h6" />
      </g>
      <g class={{ visible: light === 'sunset' || light === 'dawn' }}>
        <path d="M2 16h20M6 20h12M6 16a6 6 0 0 1 12 0M12 3v3M3.5 7l2 2m15-2-2 2" />
      </g>
      <g class={{ visible: !isNight(light) && light !== 'sunset' && light !== 'dawn' }}>
        <circle cx="12" cy="12" r="4.6" /><path
          d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"
        />
      </g>
    </svg>
    <svg class="caret" viewBox="0 0 12 8"><path d="M2 2l4 4 4-4" /></svg>
  </button>
  {#if open}
    <div
      class="picker"
      role="group"
      aria-label="Room lighting"
      transition:fade={{ duration: reduced ? 0 : 145 }}
    >
      <button
        class="auto"
        aria-pressed={choice === 'auto'}
        onclick={() => select(choice === 'auto' ? local : 'auto')}
      >
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" /></svg>
        Local time <span>{clock}</span><i></i>
      </button>
      <div class="hours">
        {#each times as t}
          <button aria-pressed={choice === t.id} data-time={t.id} onclick={() => select(t.id)}>
            <span
              class={['swatch', { night: isNight(t.id) }]}
              style:--sky={t.sky}
              style:--wall={t.wall}
              style:--glow={t.glow}
              style:--x={t.x + '%'}
              style:--y={7 + Math.abs(t.hour - 12) * 7 + '%'}
            >
              <i></i>
            </span>
            {t.label}
          </button>
        {/each}
      </div>
    </div>
  {/if}
</div>

<style>
  .wall,
  .rays,
  .motes {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .wall {
    overflow: hidden;
    background:
      radial-gradient(ellipse at var(--x) 18%, var(--glow), transparent 61%),
      linear-gradient(120deg, var(--wall) 17%, var(--sky));
  }
  .wall.dark {
    background:
      radial-gradient(ellipse 48% 68% at 68% 70%, #8aefff2e, transparent 72%),
      radial-gradient(
        ellipse 47% 60% at var(--x) -9%,
        color-mix(in srgb, var(--glow) 68%, var(--wall)),
        transparent 98%
      ),
      linear-gradient(142deg, var(--sky), var(--wall));
  }
  .rays {
    inset: -10%;
    background: repeating-linear-gradient(
      var(--angle),
      transparent 0 68px,
      color-mix(in srgb, var(--glow) 58%, transparent) 70px 126px
    );
    mask-image: linear-gradient(97deg, transparent 15%, #0003 40%, #000 66%, #0006);
    filter: blur(13px);
    animation: drift 20s ease-in-out infinite alternate;
  }
  .dark .rays {
    opacity: 0.24;
  }
  .wall::after {
    content: '';
    position: absolute;
    inset: 0;
    opacity: 0.12;
    mix-blend-mode: multiply;
    background: url('./grain.svg?inline');
  }
  .dark::after {
    mix-blend-mode: screen;
    opacity: 0.045;
  }
  .motes i {
    position: absolute;
    width: 2px;
    height: 2px;
    border-radius: 50%;
    background: #fffcdf;
    box-shadow: 0 0 5px 1px #fffbe788;
    animation: dust 11s ease-in-out infinite;
    opacity: 0;
  }
  @keyframes drift {
    to {
      transform: translate(-2%, 1%);
    }
  }
  @keyframes dust {
    0% {
      opacity: 0;
      transform: translate(-9px, 24px);
    }
    45% {
      opacity: 0.54;
    }
    100% {
      opacity: 0;
      transform: translate(20px, -21px);
    }
  }
  .lighting {
    display: flex;
    align-items: center;
    gap: clamp(1px, 0.45vw, 8px);
    position: absolute;
    margin-top: var(--safe-top);
    right: calc(var(--edge) + 44px);
    top: clamp(16px, 4.4svh, 65px);
    z-index: 8;
    transition:
      opacity 0.22s 0.56s,
      visibility 0s 0.56s;
  }
  .lighting[inert] {
    opacity: 0;
    visibility: hidden;
    transition-delay: 0s, 0.22s;
  }
  .keyboard-link,
  .light-control {
    color: inherit;
    transition: transform 0.2s var(--out);
    display: flex;
    align-items: center;
    justify-content: center;
    height: 44px;
    width: 49px;
    gap: 6px;
  }
  .keyboard-link {
    width: 44px;
  }
  .keyboard-link svg,
  .light-control svg {
    width: 23px;
    height: 23px;
  }
  .light-control .caret {
    width: 11px;
    height: 9px;
    transition: rotate 0.18s;
  }
  .light-control[aria-expanded='true'] .caret {
    rotate: 180deg;
  }
  .sky-icon g {
    opacity: 0;
    transform-origin: center;
    transform: rotate(-18deg);
    transition:
      opacity 0.38s ease-in-out,
      transform 0.45s var(--out);
  }
  .sky-icon g.visible {
    opacity: 1;
    transform: rotate(0deg);
  }
  @media (max-width: 360px) {
    .lighting {
      right: calc(var(--edge) + 36px);
    }
    .keyboard-link {
      width: 38px;
    }
  }
  .picker {
    position: absolute;
    right: -43px;
    top: calc(100% + 7px);
    width: min(350px, 100vw - 2 * var(--edge));
    padding: 14px 14px 16px;
    border-radius: 20px;
    background: #fffaf0;
    color: #233831;
    box-shadow:
      inset 0 0 0 1px #ffffffe0,
      0 5px 28px #19121433,
      0 2px 4px #24211522;
  }
  .auto {
    display: flex;
    align-items: center;
    gap: 9px;
    font-size: 15px;
    font-weight: 640;
    padding: 6px 6px 14px;
    border-bottom: 1px solid #20383224;
    width: 100%;
  }
  .auto svg {
    width: 20px;
    height: 20px;
  }
  .auto span {
    margin-left: auto;
    font-size: 14px;
    font-weight: 520;
    font-variant-numeric: tabular-nums;
  }
  .auto i {
    position: relative;
    width: 34px;
    border-radius: 15px;
    height: 21px;
    background: #938c7d;
  }
  .auto i::after {
    content: '';
    position: absolute;
    left: 3px;
    top: 3px;
    width: 15px;
    height: 15px;
    background: white;
    border-radius: 50%;
  }
  .auto[aria-pressed='true'] i {
    background: #286452;
  }
  .auto[aria-pressed='true'] i::after {
    left: 16px;
  }
  .hours {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px 7px;
    padding-top: 14px;
  }
  .hours button {
    font:
      620 clamp(10px, 3.1vw, 12px)/1 DM,
      sans-serif;
    letter-spacing: -0.025em;
  }
  .swatch {
    position: relative;
    display: block;
    overflow: hidden;
    height: 41px;
    margin: 0 2px 8px;
    border-radius: 8px;
    background: linear-gradient(var(--sky), var(--wall) 60%, var(--glow));
    box-shadow: inset 0 0 0 1px #37251619;
  }
  button[aria-pressed='true'] .swatch {
    box-shadow:
      0 0 0 2px #fffaf0,
      0 0 0 4px #275c4c;
  }
  .hours button:hover .swatch {
    filter: brightness(1.09);
  }
  .swatch::after,
  .swatch::before {
    content: '';
    position: absolute;
    inset: 0;
    background: color-mix(in srgb, var(--sky) 75%, #223f3a);
    clip-path: polygon(0 71%, 16% 51%, 35% 76%, 63% 39%, 83% 63%, 100% 49%, 100% 100%, 0 100%);
  }
  .swatch::after {
    background: color-mix(in srgb, var(--sky) 40%, #223f3a);
    clip-path: polygon(0 65%, 34% 83%, 51% 71%, 69% 81%, 100% 64%, 100% 100%, 0 100%);
  }
  .swatch i {
    position: absolute;
    background: #fff5c8;
    width: 13px;
    height: 13px;
    left: clamp(10%, var(--x), 74%);
    top: min(var(--y), 47%);
    border-radius: 50%;
    box-shadow: 0 0 14px 5px var(--glow);
  }
  .swatch.night i {
    top: 11%;
    left: 28%;
    background: transparent;
    box-shadow: -4px 2px #fff7ce;
  }
  @media (max-width: 780px) and (min-height: 576px), (max-aspect-ratio: 1/1), (max-width: 559px) {
    .lighting {
      top: clamp(10px, 2.2svh, 26px);
    }
  }
  @media (max-height: 575px) and (min-width: 560px) and (orientation: landscape) {
    .lighting {
      top: 10px;
    }
  }
  @media (max-width: 629px) and (max-height: 645px) and (orientation: portrait) {
    .lighting {
      top: 7px;
    }
  }
</style>
