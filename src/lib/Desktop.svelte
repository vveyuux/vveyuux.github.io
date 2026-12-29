<script module lang="ts">
  export type App = 'About' | 'Projects' | 'Experience' | 'Arcade' | 'Missing';
</script>

<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { archive, featured } from './projects';
  import { currentRole, experience, linkedIn } from './experience';
  import { play, sound, toggleSound } from './sound.svelte';
  import Icon from './Icon.svelte';
  import PixelPortrait from './PixelPortrait.svelte';
  import Snake from './Snake.svelte';

  let {
    app,
    close,
    active,
    shutdown,
  }: { app: App; close: () => void; active: boolean; shutdown: () => void } = $props();
  const titles: Record<App, string> = {
    About: 'About me',
    Projects: 'Projects',
    Experience: 'Work history',
    Arcade: 'Pixel Snake',
    Missing: 'Missing file',
  };
  let icons = $derived<App[]>(app === 'About' || app === 'Missing' ? ['About'] : ['About', app]);
  let doc = $state<HTMLDivElement>();
  let menu = $state<'desk' | 'view' | null>(null);
  let wallpaper = $state('Dither');
  let first = $state(true);
  let closed = $state(false);
  let closeTimer: ReturnType<typeof setTimeout>;
  let current = $state<App | null>(null);
  let showArchive = $state(false);
  let selected = $state<number | null>(null);
  let project = $derived(selected === null ? null : archive[selected]);
  let listScroll = 0;
  let expanded = $state(false);
  let clock = $state('');
  let x = $state(0);
  let y = $state(0);
  let frame = $state<HTMLDivElement>();
  let desktop: HTMLDivElement;
  let drag: { x: number; y: number; minX: number; maxX: number; minY: number; maxY: number } | undefined;

  function show(name: App | null) {
    menu = null;
    closed = false;
    current = name;
    showArchive = false;
    selected = null;
    expanded = false;
    x = y = 0;
  }

  function choose(name: App | null) {
    first = false;
    clearTimeout(closeTimer);
    menu = null;
    if (name === null && current && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      closed = true;
      closeTimer = setTimeout(() => show(null), 160);
    } else show(name);
    play(name ? 'tap' : 'close');
  }

  function dismiss(e: PointerEvent) {
    if (!(e.target instanceof Element) || !e.target.closest('.dropdown')) menu = null;
  }
  function setWallpaper(value: string) {
    wallpaper = value;
    menu = null;
    play();
    try {
      localStorage.setItem('wallpaper', value);
    } catch {}
  }

  $effect(() => {
    if (active) {
      first = true;
      show(app);
    }
  });

  onMount(() => {
    try {
      wallpaper = localStorage.getItem('wallpaper') || 'Dither';
    } catch {}
    const format = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
    function update() {
      clock = format.format(new Date());
    }
    update();
    const timer = setInterval(update, 10000);
    const observer = new ResizeObserver(() => (x = y = 0));
    observer.observe(desktop);
    return () => {
      clearTimeout(closeTimer);
      clearInterval(timer);
      observer.disconnect();
    };
  });

  async function revealProjects() {
    showArchive = true;
    play();
    await tick();
    const firstExtra = doc?.querySelector<HTMLButtonElement>('.extra');
    firstExtra?.focus({ preventScroll: true });
    firstExtra?.scrollIntoView({
      block: 'start',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  async function selectProject(index: number | null) {
    const previous = selected;
    if (index !== null) listScroll = doc?.scrollTop ?? 0;
    selected = index;
    play();
    await tick();
    if (!doc) return;
    doc.scrollTop = index === null ? listScroll : 0;
    const target =
      index === null
        ? doc.querySelectorAll<HTMLButtonElement>('.list button')[previous ?? 0]
        : doc.querySelector<HTMLButtonElement>('.detail button');
    target?.focus({ preventScroll: true });
  }

  function grab(e: PointerEvent) {
    if (!frame || expanded || !(e.currentTarget instanceof HTMLElement)) return;
    const bounds = desktop.getBoundingClientRect();
    const box = frame.getBoundingClientRect();
    drag = {
      x: e.clientX - x,
      y: e.clientY - y,
      minX: x + bounds.left - box.left + 5,
      maxX: x + bounds.right - box.right - 5,
      minY: y + bounds.top - box.top + 5,
      maxY: y + bounds.bottom - box.bottom - 5,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    x = Math.max(drag.minX, Math.min(e.clientX - drag.x, drag.maxX));
    y = Math.max(drag.minY, Math.min(e.clientY - drag.y, drag.maxY));
  }
</script>

<svelte:window onpointerdown={dismiss} />
<svelte:document
  onkeydown={(e) => {
    if (e.key === 'Escape' && menu) {
      e.stopPropagation();
      menu = null;
    }
  }}
/>
<div class={['desktop', { boot: first, away: !active }]} role="application" aria-label="Vee desktop">
  <div class="bar">
    <button class="logo" aria-label="Show desktop" onclick={() => choose(null)}><Icon name="Duck" /></button>
    <div class="dropdown">
      <button
        aria-expanded={menu === 'desk'}
        onclick={() => {
          menu = menu === 'desk' ? null : 'desk';
          play();
        }}
      >
        Desk
      </button>
      {#if menu === 'desk'}
        <div class="menu">
          {#each icons as name}
            <button onclick={() => choose(name)}>{titles[name]}</button>
          {/each}
          <hr />
          <button onclick={() => choose(null)}>Show desktop</button>
          <button onclick={shutdown}>Shut down</button>
        </div>
      {/if}
    </div>
    <div class="dropdown">
      <button
        aria-expanded={menu === 'view'}
        onclick={() => {
          menu = menu === 'view' ? null : 'view';
          play();
        }}
      >
        View
      </button>
      {#if menu === 'view'}
        <div class="menu">
          <small>Wallpaper</small>
          {#each ['Dither', 'Alpine', 'Graph paper'] as wall}
            <button aria-pressed={wallpaper === wall} onclick={() => setWallpaper(wall)}>
              {wall}
              {wallpaper === wall ? '✓' : ''}
            </button>
          {/each}
        </div>
      {/if}
    </div>
    <button
      class="audio"
      aria-label={sound.enabled ? 'Sound on' : 'Sound off'}
      aria-pressed={sound.enabled}
      onclick={toggleSound}
    >
      <svg viewBox="0 0 24 24">
        <path d="M3 9h4l6-5v16l-6-5H3z" />{#if sound.enabled}<path
            d="M16 8q4 4 0 8m3-11q7 7 0 14"
          />{:else}<path d="M16 10l5 5m0-5-5 5" />{/if}
      </svg>
    </button>
    <time>{clock}</time>
    <button class="exit" onclick={close}>
      <svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7" /><path d="m16 16 6 6M6 10h8" /></svg>Zoom out
    </button>
  </div>
  <div class="workspace" bind:this={desktop}>
    <div class={['sky', { alpine: wallpaper === 'Alpine', grid: wallpaper === 'Graph paper' }]}></div>
    <nav aria-label="Desktop">
      {#each icons as name, i}
        <button class={['icon', { chosen: name === current }]} style:--order={i} onclick={() => choose(name)}>
          <span class="glyph"><Icon {name} /></span>
          <span class="label">{name}</span>
        </button>
      {/each}
    </nav>
    {#if current}
      {#key current}
        <div class="trail" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <div
          class={['window', { expanded, closed }]}
          bind:this={frame}
          style:transform={'translate(' + x + 'px,' + y + 'px)'}
        >
          <div class="titlebar">
            <button class="square" aria-label="Close window" onclick={() => choose(null)}>
              <span>×</span>
            </button>
            <div
              class="drag"
              role="presentation"
              onpointerdown={grab}
              onpointermove={move}
              onlostpointercapture={() => (drag = undefined)}
              ondblclick={() => {
                expanded = !expanded;
                x = y = 0;
              }}
            >
              <strong>{titles[current]}</strong>
            </div>
            <button
              class="square"
              aria-label={expanded ? 'Restore window' : 'Maximize window'}
              onclick={() => {
                expanded = !expanded;
                x = y = 0;
                play();
              }}
            >
              <span>{expanded ? '−' : '+'}</span>
            </button>
          </div>
          {#if current === 'Arcade'}
            <Snake active={active && !menu} />
          {:else}
            <div class="document" bind:this={doc} role="region" aria-label={current}>
              {#if current === 'About'}
                <div class="bio">
                  <PixelPortrait />
                  <h2>Veerayuth<br />Bussararungsee</h2>
                  <small>{currentRole.title} / Thailand</small>
                </div>
                <p>
                  I work at {currentRole.shortName} in Bangkok. Outside work, I build tools for everyday problems,
                  like keeping my Git accounts separate or splitting one electricity bill between two homes.
                </p>
                <p>I studied computer engineering at the University of the Thai Chamber of Commerce.</p>
                <div class="actions">
                  <a href="/resume.pdf" target="_blank" rel="noopener">Résumé ↗</a><a
                    href="mailto:vbussararungsee.work@gmail.com"
                  >
                    Email me ↗
                  </a>
                </div>
              {:else if current === 'Missing'}
                <div class="lost">
                  <Icon name="Missing" />
                  <h2>404</h2>
                  <p>This address doesn’t match a file on my desktop.</p>
                  <div class="actions">
                    <a href="/">Go home</a><a href="/#projects">Open projects</a>
                  </div>
                </div>
              {:else if current === 'Projects'}
                {#if project}
                  <div class="detail">
                    <button onclick={() => selectProject(null)}>← Projects</button>
                    <h2>{project.title}</h2>
                    <small>{project.year} / {project.stack}</small>
                    <p>{project.description}</p>
                    {#if project.repo}
                      <div class="sources">
                        {#if project.releases}
                          <a href={project.releases} target="_blank" rel="noopener">
                            Download {project.title} ↗
                          </a>
                        {/if}
                        <a href={'https://github.com/' + project.repo} target="_blank" rel="noopener">
                          View source ↗
                        </a>
                      </div>
                    {/if}
                    {#if project.image}
                      <img draggable="false" src={project.image.src} alt={project.image.alt} />
                    {/if}
                  </div>
                {:else}
                  <div class="list">
                    {#each showArchive ? archive : featured as item, i}
                      <button class={{ extra: i >= featured.length }} onclick={() => selectProject(i)}>
                        {#if i < featured.length && item.image}
                          <img draggable="false" src={item.image.src} alt="" />
                        {:else}
                          <small class="year">{item.year}</small>
                        {/if}
                        <span>{item.title}<small>{item.stack}</small></span><span aria-hidden="true">›</span>
                      </button>
                    {/each}
                  </div>
                  {#if !showArchive && archive.length > featured.length}
                    <button class="more" onclick={revealProjects}>
                      Show {archive.length - featured.length} more projects ↓
                    </button>
                  {:else}
                    <a href="/project/">Open project archive ↗</a>
                  {/if}
                {/if}
              {:else}
                {#each experience as job}
                  <article>
                    <small>{job.period} / <span>Bangkok / {job.mode}</span></small>
                    <h2>{job.title}</h2>
                    {#if job.url}
                      <a href={job.url} target="_blank" rel="noopener">{job.company} ↗</a>
                    {:else}
                      <strong>{job.company}</strong>
                    {/if}
                    <p>{job.description}</p>
                  </article>
                {/each}
                <a href={linkedIn} target="_blank" rel="noopener">View on LinkedIn ↗</a>
              {/if}
            </div>
          {/if}
        </div>
      {/key}
    {/if}
  </div>
</div>

<style>
  .desktop {
    --ink: #252c2b;
    --paper: #f7faf7;
    --rule: 1.5px solid var(--ink);
    --shadow: 3px 3px 0 var(--ink);
    --window: 7% 21% 8% 5%;
    height: 100%;
    display: grid;
    grid-template-rows: auto 1fr;
    background: #d7e0de;
    color: var(--ink);
    font:
      600 clamp(14px, 1.7cqw, 18px)/1.36 DM,
      sans-serif;
    letter-spacing: -0.01em;
    cursor:
      url(/assets/arrow.svg) 2 2,
      auto;
  }
  .desktop :is(button, a) {
    color: inherit;
    cursor:
      url(/assets/point.svg) 9 1,
      pointer;
    transition:
      background 0.11s,
      color 0.11s;
  }
  :global(html.keys) .desktop :is(button, a):focus-visible {
    color: #fff;
    background: #173833;
  }
  .bar {
    background: var(--paper);
    display: flex;
    align-items: stretch;
    gap: 0.25em;
    border-bottom: var(--rule);
    padding: 0 4.6%;
    user-select: none;
    z-index: 4;
  }
  .bar button {
    padding: 0.36em 0.65em;
    min-height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.4em;
    font-weight: 580;
  }
  .bar .logo {
    width: 2.5em;
    padding: 0.12em 0.36em;
  }
  .logo :global(svg) {
    width: 1.7em;
    height: 1.7em;
  }
  .bar .audio {
    margin-left: auto;
  }
  .audio svg {
    width: 1.2em;
    height: 1.2em;
  }
  .bar button:is(:hover, [aria-expanded='true']),
  .actions :is(a, button):hover,
  .list button:hover,
  .square:hover span {
    color: var(--paper);
    background: var(--ink);
  }
  time {
    align-self: center;
    font-variant-numeric: tabular-nums;
    font-size: 0.92em;
    margin-right: 0.5em;
  }
  .dropdown {
    position: relative;
    display: grid;
  }
  .menu {
    position: absolute;
    top: 100%;
    left: 0;
    min-width: 11em;
    background: var(--paper);
    border: var(--rule);
    box-shadow: var(--shadow);
    padding: 4px;
    animation: show 0.16s var(--out);
  }
  .menu small {
    font-size: 12px;
    padding: 0.45em;
    color: #566765;
  }
  .menu button {
    width: 100%;
    justify-content: flex-start;
  }
  hr {
    border: 0;
    border-top: 1px dotted;
    margin: 3px;
  }
  .workspace {
    position: relative;
    min-height: 0;
    isolation: isolate;
  }
  .sky {
    position: absolute;
    inset: 0;
    z-index: -1;
    background: repeating-conic-gradient(#899593 0 25%, #eef4ef 0 50%) 0 0/4px 4px;
  }
  .sky.grid {
    background:
      linear-gradient(#1c555438 1px, transparent 1px), linear-gradient(90deg, #1c555438 1px, transparent 1px),
      #e1e7df;
    background-size: 20px 20px;
  }
  .sky.alpine {
    background:
      url(/assets/hills.svg) bottom/cover no-repeat,
      url(/assets/clouds.svg) center 12%/60% auto repeat-x,
      linear-gradient(#90babc, #dbebea);
  }
  nav {
    position: absolute;
    right: 1.5%;
    top: 3%;
    bottom: 5%;
    width: 18%;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    padding-top: 1.6cqh;
    gap: clamp(12px, 4cqh, 32px);
  }
  .icon {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 0;
    padding: 3px;
    min-width: 0;
    font-size: clamp(13px, 1.62cqw, 17px);
  }
  .boot .icon {
    animation: show 0.24s var(--out) backwards;
    animation-delay: calc(0.45s + var(--order) * 0.05s);
  }
  .glyph {
    display: block;
    width: min(6cqw, 8.8cqh, 57px);
    aspect-ratio: 1;
    filter: drop-shadow(1px 2px 0 #f7fcf9);
    transition: transform 0.24s var(--out);
  }
  .icon span.label {
    padding: 1px 6px;
    background: var(--paper);
  }
  .icon.chosen span.label,
  .icon:hover span.label {
    color: var(--paper);
    background: var(--ink);
  }
  @media (hover: hover) and (pointer: fine) {
    .icon:hover .glyph {
      transform: translateY(-3px) rotate(-5deg);
    }
  }
  .window,
  .trail {
    position: absolute;
    inset: var(--window);
  }
  .trail {
    pointer-events: none;
  }
  .trail i {
    position: absolute;
    inset: 0;
    border: 2px solid;
    opacity: 0;
    animation: ring 0.28s steps(6) both;
  }
  .boot .trail i {
    animation-delay: 0.51s;
  }
  .trail i:nth-child(2) {
    animation-delay: 0.045s;
  }
  .trail i:nth-child(3) {
    animation-delay: 0.09s;
  }
  .trail i:nth-child(4) {
    animation-delay: 0.135s;
  }
  .boot .trail i:nth-child(2) {
    animation-delay: 0.55s;
  }
  .boot .trail i:nth-child(3) {
    animation-delay: 0.59s;
  }
  .boot .trail i:nth-child(4) {
    animation-delay: 0.63s;
  }
  @keyframes ring {
    0% {
      transform: scale(0.1);
      opacity: 0.8;
    }
    100% {
      transform: none;
      opacity: 0;
    }
  }
  .window {
    background: var(--paper);
    border: var(--rule);
    box-shadow: var(--shadow);
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    animation: spawn 0.23s 0.08s var(--out) backwards;
  }
  .boot .window {
    animation-delay: 0.79s;
  }
  .window.closed,
  .away .window {
    animation: shrink 0.16s ease-out both;
    pointer-events: none;
  }
  .window.expanded {
    inset: 1.5% 2% 5%;
  }
  @keyframes spawn {
    from {
      scale: 0.92;
      opacity: 0;
      translate: 0 5px;
    }
  }
  @keyframes shrink {
    to {
      scale: 0.86;
      opacity: 0;
    }
  }
  .titlebar,
  .drag {
    display: flex;
    align-items: center;
  }
  .titlebar {
    border-bottom: var(--rule);
    user-select: none;
  }
  .square {
    width: 2.3em;
    height: 2.2em;
    display: grid;
    place-items: center;
  }
  .square span {
    display: grid;
    place-content: center;
    width: 1.1em;
    height: 1.1em;
    background: var(--paper);
    border: 1.5px solid var(--ink);
    font-size: 1.05em;
    font-weight: 700;
    line-height: 1;
  }
  .drag {
    flex: 1;
    justify-content: center;
    cursor: grab;
    touch-action: none;
    background: repeating-linear-gradient(var(--ink) 0 1px, transparent 1px 3px) center/100% 16px no-repeat;
  }
  .drag:active {
    cursor: grabbing;
  }
  .drag strong {
    background: var(--paper);
    padding: 4px 13px;
    font-weight: 650;
  }
  .document {
    min-width: 0;
    overflow: auto;
    overscroll-behavior: contain;
    padding: clamp(18px, 3.2cqw, 43px);
    font-weight: 430;
    scrollbar-color: #576863 #e9f0ec;
    scrollbar-width: thin;
  }
  .document > * {
    animation: show 0.24s var(--out);
  }
  @keyframes show {
    from {
      opacity: 0;
      transform: translateY(5px);
    }
  }
  .document a,
  .detail button,
  .more {
    text-decoration: underline;
    text-underline-offset: 3px;
    font-weight: 600;
  }
  .document a:hover,
  .detail button:hover,
  .more:hover {
    color: #03615b;
  }
  .bio {
    display: grid;
    grid-template-columns: 24% minmax(0, 1fr);
    align-items: end;
    gap: 0.7em 5%;
  }
  .bio small {
    align-self: start;
  }
  .bio h2 {
    margin: 0;
    font-size: clamp(20px, 3.65cqw, 44px);
  }
  h2 {
    font-size: clamp(20px, 3cqw, 36px);
    line-height: 1.03;
    letter-spacing: -0.05em;
    font-weight: 640;
    margin: 0.32em 0;
  }
  p {
    line-height: 1.47;
    margin: 1em 0;
  }
  small {
    display: block;
    font-size: 0.85em;
    font-weight: 500;
    line-height: 1.48;
  }
  article + article {
    margin-top: 1.55em;
    padding-top: 1.55em;
    border-top: 1px dashed;
  }
  article small span {
    white-space: nowrap;
  }
  .actions,
  .sources {
    display: flex;
    align-items: center;
    gap: 1em;
    flex-wrap: wrap;
  }
  .actions :is(a, button) {
    padding: 0.4em 1.05em;
    border: var(--rule);
    border-radius: 6px;
    text-decoration: none;
    font-weight: 600;
    box-shadow: 1px 2px 0 var(--ink);
  }
  .list {
    margin-bottom: 1.15em;
  }
  .list button {
    display: grid;
    grid-template-columns: 16% 1fr auto;
    width: 100%;
    gap: 4%;
    align-items: center;
    text-align: left;
    text-decoration: none;
    font-weight: 640;
    padding: 0.75em 0.4em;
    border-bottom: 1px solid #1c2d2640;
  }
  .list img {
    width: 100%;
    aspect-ratio: 1.36;
    object-fit: cover;
    object-position: top;
    border: 1px solid;
    filter: grayscale(0.87);
  }
  .detail img {
    width: 100%;
    max-height: 44cqh;
    object-fit: contain;
    display: block;
    margin-top: 1.2em;
  }
  .detail h2 {
    margin-top: 0.8em;
  }
  .list .year {
    text-align: center;
    font-variant-numeric: tabular-nums;
  }
  .lost {
    text-align: center;
    display: flex;
    align-items: center;
    flex-direction: column;
    justify-content: center;
    min-height: 100%;
  }
  .lost :global(svg) {
    width: 64px;
    height: 64px;
  }
  .lost h2 {
    font-size: 8cqw;
    font-weight: 750;
    line-height: 1;
    margin-bottom: 0;
  }
  @container (max-width: 620px) {
    .desktop {
      --window: 17% 4% 5%;
      font-size: 14px;
    }
    .bar {
      gap: 0;
      padding: 0 3%;
    }
    .bar button {
      padding: 0.4em 0.5em;
    }
    .bar time {
      display: none;
    }
    .bar .logo {
      width: 2.1em;
    }
    .bar .exit {
      padding-right: 0.3em;
    }
    .menu {
      min-width: 10em;
    }
    nav {
      flex-direction: row;
      justify-content: flex-start;
      padding: 0 5%;
      gap: 5cqw;
      width: 100%;
      left: 0;
      top: 1%;
      bottom: auto;
      height: 15%;
    }
    .icon {
      font-size: clamp(11px, 3.2cqw, 15px);
      gap: 2px;
    }
    .icon span.label {
      padding-inline: 3px;
    }
    .glyph {
      width: min(8cqh, 9cqw);
    }
    .square {
      width: 38px;
      height: 37px;
    }
    .document {
      padding: clamp(14px, 4.4cqw, 25px);
      font-size: 15px;
    }
    .bio {
      grid-template-columns: 26% 1fr;
      gap: 10px;
    }
    .bio h2 {
      font-size: clamp(18px, 5.7cqw, 27px);
    }
    .bio small {
      font-size: clamp(10px, 3.1cqw, 14px);
    }
    .actions {
      gap: 0.8em;
    }
    .actions :is(a, button) {
      padding: 0.45em 0.75em;
    }
    .list button {
      grid-template-columns: 1fr auto;
    }
    .list img,
    .list .year {
      display: none;
    }
    .lost .actions {
      justify-content: center;
    }
  }
  @container (max-width:340px) {
    .bar {
      font-size: 13px;
    }
    .bar button {
      padding-inline: 0.4em;
    }
    .bio {
      grid-template-columns: 1fr;
    }
    .bio :global(div) {
      width: 58px;
    }
    .actions {
      font-size: 14px;
    }
  }
  @container (max-height:340px) {
    .desktop {
      --window: 17% 4% 5%;
    }
    .bar button {
      min-height: 28px;
      padding-block: 2px;
    }
    .square {
      height: 26px;
    }
    nav {
      flex-direction: row;
      justify-content: flex-start;
      padding: 0 5%;
      gap: 5cqw;
      width: 100%;
      left: 0;
      top: 1%;
      bottom: auto;
      height: 15%;
    }
    .icon {
      flex-direction: row;
      font-size: 13px;
    }
    .icon .glyph {
      display: none;
    }
    .bio {
      grid-template-columns: 15% 1fr;
    }
    .bio h2 {
      font-size: 18px;
    }
  }
</style>
