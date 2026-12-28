<script module lang="ts">
  export type App = 'About' | 'Projects' | 'Experience' | 'Arcade';
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { projects, archive } from './projects';
  import { play, sound, toggleSound } from './sound.svelte';
  import Snake from './Snake.svelte';

  let { app, close, active }: { app: App; close: () => void; active: boolean } = $props();
  const icons: App[] = ['About', 'Projects', 'Experience', 'Arcade'];
  let doc = $state<HTMLDivElement>();
  let current = $state<App | null>(null);
  let showArchive = $state(false);
  let selected = $state<number | null>(null);
  let project = $derived(projects[selected ?? 0]);
  let expanded = $state(false);
  let clock = $state('');
  let x = $state(0);
  let y = $state(0);
  let frame = $state<HTMLDivElement>();
  let desktop: HTMLDivElement;
  let drag: { x: number; y: number; minX: number; maxX: number; minY: number; maxY: number } | undefined;

  function show(name: App | null) {
    current = name;
    showArchive = false;
    selected = null;
    expanded = false;
    x = y = 0;
  }

  $effect(() => {
    if (active) show(app);
  });

  onMount(() => {
    const format = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Bangkok',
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
      clearInterval(timer);
      observer.disconnect();
    };
  });

  $effect(() => {
    if (showArchive && selected === null)
      doc
        ?.querySelector('.more-projects')
        ?.scrollIntoView({
          block: 'nearest',
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
    else if (doc) doc.scrollTop = 0;
  });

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

<div class="desktop">
  <div class="bar">
    <button
      class="home"
      aria-label="Show desktop"
      onclick={() => {
        show(null);
        play();
      }}
    >
      <img src="/assets/mark.svg" alt="" width="23" /> <b>Vee OS</b>
    </button>
    <button class="audio" aria-pressed={sound.enabled} onclick={toggleSound}>
      Sound {sound.enabled ? 'on' : 'off'}
    </button>
    <time>{clock}</time>
    <button class="exit" onclick={close}>↙ Zoom out</button>
  </div>
  <div class="workspace" bind:this={desktop}>
    <div class="sky"></div>
    <nav aria-label="Desktop">
      {#each icons as name}
        <button
          class={['icon', { chosen: name === current }]}
          onclick={() => {
            show(name);
            play('tap');
          }}
        >
          <svg viewBox="0 0 32 30" aria-hidden="true">
            {#if name === 'About'}
              <path fill="#fff" d="M5 2h22v26H5z" />
              <path fill="#83c7ca" d="M8 5h16v17H8z" />
              <path fill="white" d="M10 22v-4h3v-2h6v2h3v4zm3-14h6v6h-6z" />
            {:else if name === 'Projects'}
              <path fill="#ffcd66" d="M2 5h11v3h16v17H2z" />
              <path fill="#ffe299" d="M2 13h3v-2h26l-3 15H2z" />
            {:else if name === 'Experience'}
              <path fill="white" d="M6 2h14l6 6v20H6z" />
              <path d="M20 2v7h6M10 13h12m-12 4h12m-12 4h8" />
            {:else}
              <path fill="#fff" d="M5 7h22v3h2v4h2v11h-6v-2h-3v-3H10v3H7v2H1V14h2v-4h2z" />
              <path d="M9 11v8m-4-4h8" />
              <path fill="#ed886d" d="M19 14h3v3h-3zm5-3h3v3h-3z" />
            {/if}
          </svg>
          <span>{name}</span>
        </button>
      {/each}
    </nav>
    {#if current}
      {#key current}
        <div
          class={['window', { expanded }]}
          bind:this={frame}
          style:transform={'translate(' + x + 'px,' + y + 'px)'}
        >
          <div class="titlebar">
            <button
              class="square"
              aria-label="Close window"
              onclick={() => {
                show(null);
                play('close');
              }}
            >
              ×
            </button>
            <div
              class="drag"
              role="presentation"
              onpointerdown={grab}
              onpointermove={move}
              onlostpointercapture={() => (drag = undefined)}
            >
              <strong>
                {current === 'About' ? 'About me' : current === 'Arcade' ? 'Pixel Snake' : current}
              </strong>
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
              {expanded ? '❐' : '□'}
            </button>
          </div>
          {#if current === 'Arcade'}
            <Snake {active} />
          {:else}
            <div class="document" bind:this={doc} role="region" aria-label={current}>
              {#if current === 'About'}
                <div class="bio">
                  <img src="/assets/portrait.webp" width="320" height="320" alt="Veerayuth Bussararungsee" />
                  <h2>Veerayuth Bussararungsee</h2>
                  <small>Software Developer · Thailand</small>
                </div>
                <p>A scholarship got me into computer engineering. Solving logic problems kept me there.</p>
                <p>
                  I studied software development and AI at the University of the Thai Chamber of Commerce.
                  Today I build apps for the web and mobile at Sirisoft.
                </p>
                <div class="actions">
                  <a href="/resume.pdf" target="_blank" rel="noopener">Résumé ↗</a><a
                    href="mailto:vbussararungsee.work@gmail.com"
                  >
                    Email me ↗
                  </a>
                </div>
              {:else if current === 'Projects'}
                {#if selected === null}
                  <div class="list">
                    {#each projects as item, i}
                      <button
                        onclick={() => {
                          selected = i;
                          play();
                        }}
                      >
                        <img src={'/assets/' + item.id + '.png'} alt="" />
                        <span>{item.title}<small>{item.stack}</small></span>›
                      </button>
                    {/each}
                  </div>
                  {#if showArchive}
                    <div class="more-projects">
                      {#each archive.filter((item) => !('id' in item)) as entry}
                        <a target="_blank" rel="noopener" href={'https://github.com/' + entry.repo}>
                          {entry.title} ↗<small>{entry.stack}</small>
                        </a>
                      {/each}
                    </div>
                  {:else}
                    <button
                      class="more"
                      onclick={() => {
                        showArchive = true;
                        play();
                      }}
                    >
                      Show 3 more projects ↓
                    </button>
                  {/if}
                {:else}
                  <div class="detail">
                    <button
                      onclick={() => {
                        selected = null;
                        play();
                      }}
                    >
                      ← Projects
                    </button>
                    <h2>{project.title}</h2>
                    <p>{project.description}</p>
                    {#if project.repo}<a
                        href={'https://github.com/' + project.repo}
                        target="_blank"
                        rel="noopener"
                      >
                        View source ↗
                      </a>{/if}
                    <a href={'/assets/' + project.id + '.png'} target="_blank" rel="noopener">
                      <img src={'/assets/' + project.id + '.png'} alt={project.image} />
                    </a>
                  </div>
                {/if}
              {:else}
                <article>
                  <small>Sep 2024 – Present</small>
                  <h2>Software Developer</h2>
                  <a href="https://www.sirisoft.co.th/" target="_blank" rel="noopener">Sirisoft ↗</a>
                  <p>
                    I build web and mobile apps with AngularJS and Flutter for clients including the Rubber
                    Authority of Thailand. I test how they work across browsers and devices.
                  </p>
                </article>
                <article>
                  <small>Jul 2023 – Jan 2024</small>
                  <h2>Engineering Intern</h2>
                  <a href="https://scbtechx.io/th/home/" target="_blank" rel="noopener">SCB TechX ↗</a>
                  <p>
                    I helped build two internal tools where employees log hours and request overtime. I worked
                    on React dashboards and the backend logic managers use to review requests.
                  </p>
                </article>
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
    height: 100%;
    display: grid;
    grid-template-rows: auto 1fr;
    background: #96c6ca;
    color: #18292b;
    font:
      600 clamp(13px, 1.77cqw, 18px)/1.4 DM,
      sans-serif;
    --paper: #fbfaf1;
    --edge: 2px solid #18292b;
  }
  .desktop button,
  .desktop a {
    color: inherit;
  }
  .desktop button:focus-visible,
  .desktop a:focus-visible,
  .document:focus-visible {
    outline: 2px solid #076179;
    outline-offset: -3px;
  }
  .bar {
    background: var(--paper);
    display: flex;
    align-items: center;
    border-bottom: var(--edge);
    gap: 1.5cqw;
    padding: 0 4%;
  }
  .bar button {
    display: flex;
    gap: 0.5em;
    align-items: center;
    padding: 0.55em;
    min-height: 40px;
  }
  .bar button:hover,
  .square:hover,
  .actions a:hover {
    color: white;
    background: #18292b;
  }
  .bar button:hover img {
    filter: invert(1);
  }
  .home {
    margin-right: auto;
  }
  .workspace {
    position: relative;
    min-height: 0;
    isolation: isolate;
  }
  .sky {
    position: absolute;
    inset: 0;
    background: linear-gradient(#81c4cb, #d4eded);
    z-index: -1;
    overflow: hidden;
  }
  .sky::before,
  .sky::after {
    content: '';
    position: absolute;
    inset: 0;
  }
  .sky::before {
    background: url(/assets/clouds.svg) 0 16%/60% auto repeat-x;
    animation: drift 75s linear infinite;
  }
  .sky::after {
    background: url(/assets/hills.svg) center bottom/cover no-repeat;
  }
  @keyframes drift {
    to {
      background-position: 150% 16%;
    }
  }
  nav {
    position: absolute;
    left: 2%;
    top: 4%;
    bottom: 5%;
    width: 17%;
    display: flex;
    flex-direction: column;
    justify-content: space-evenly;
  }
  .icon {
    display: flex;
    align-items: center;
    flex-direction: column;
    gap: 4px;
    min-height: 0;
    padding: 3px;
    font:
      600 clamp(12px, 1.65cqw, 16px) DM,
      sans-serif;
  }
  .icon svg {
    flex-shrink: 1;
    width: clamp(28px, 6cqw, 56px);
    height: clamp(22px, 9cqh, 54px);
    stroke-width: 1.5;
    stroke-linejoin: miter;
    stroke-linecap: square;
    filter: drop-shadow(2px 2px 0 #20303750);
    transition: transform 0.24s var(--out);
  }
  .icon:hover svg {
    transform: translateY(-4px) rotate(-5deg);
  }
  .icon:active svg {
    transform: scale(0.9);
  }
  .icon span {
    padding: 1px 5px;
    background: var(--paper);
  }
  .chosen span,
  .icon:hover span {
    background: #18292b;
    color: white;
  }
  .window {
    position: absolute;
    inset: 6% 6% 8% 21%;
    background: var(--paper);
    border: var(--edge);
    box-shadow: 4px 5px #18292b;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    animation: spawn 0.32s var(--out);
    transition: inset 0.25s var(--out);
  }
  @keyframes spawn {
    from {
      scale: 0.93;
      opacity: 0;
      translate: 0 10px;
    }
  }
  .window.expanded {
    inset: 1% 2% 4%;
  }
  .titlebar,
  .drag {
    display: flex;
    align-items: center;
  }
  .titlebar {
    border-bottom: var(--edge);
    padding: 2px;
    user-select: none;
  }
  .square {
    font: bold 21px/1 monospace;
    width: 36px;
    height: 32px;
  }
  .drag {
    flex: 1;
    justify-content: center;
    cursor: grab;
    touch-action: none;
    background: repeating-linear-gradient(#172c2b 0 1px, transparent 1px 4px) center/100% 16px no-repeat;
  }
  .drag:active {
    cursor: grabbing;
  }
  .drag strong {
    background: var(--paper);
    padding: 3px 12px;
  }
  .document {
    overflow: auto;
    overscroll-behavior: contain;
    padding: clamp(15px, 3.4cqw, 40px);
    font-weight: 450;
    scrollbar-color: #405859 #e7efea;
  }
  .document > * {
    animation: appear 0.3s var(--out);
  }
  @keyframes appear {
    from {
      opacity: 0;
      transform: translateY(6px);
    }
  }
  .document a,
  .detail button {
    text-decoration: underline;
    text-underline-offset: 3px;
    font-weight: 650;
  }
  .document a:hover,
  .detail button:hover {
    color: #007186;
  }
  .bio {
    display: grid;
    grid-template-columns: 25% 1fr;
    align-items: end;
    gap: 6px 5%;
  }
  .bio img {
    width: 100%;
    height: auto;
    grid-row: span 2;
    border: var(--edge);
    box-shadow: 3px 3px;
    filter: grayscale(1);
  }
  .bio small {
    align-self: start;
  }
  h2 {
    font-size: clamp(20px, 3.5cqw, 38px);
    font-weight: 650;
    letter-spacing: -0.045em;
    line-height: 1.08;
    margin: 0.3em 0;
  }
  p {
    margin: 1em 0;
    line-height: 1.55;
  }
  small {
    display: block;
    font:
      500 0.86em/1.5 ui-monospace,
      monospace;
  }
  article + article {
    margin-top: 1.5em;
    border-top: 1px dashed;
    padding-top: 1.5em;
  }
  .actions {
    display: flex;
    gap: 1em;
    flex-wrap: wrap;
  }
  .actions a {
    display: inline-flex;
    padding: 0.42em 0.9em;
    border: var(--edge);
    box-shadow: 2px 2px #18292b;
    text-decoration: none;
  }
  .list {
    margin-bottom: 1.4em;
  }
  .list button {
    width: 100%;
    display: grid;
    grid-template-columns: 17% 1fr auto;
    gap: 4%;
    align-items: center;
    text-align: left;
    font-weight: 650;
    padding: 0.8em 0.2em;
    border-bottom: 1px solid #18333340;
  }
  .list button:hover {
    background: #d9ebea;
  }
  .list img {
    width: 100%;
    aspect-ratio: 1.25;
    object-fit: cover;
    object-position: top;
    border: 1px solid;
  }
  .detail img {
    display: block;
    width: 100%;
    max-height: 48cqh;
    object-fit: contain;
    margin-top: 1.2em;
  }
  @container (max-width: 580px) {
    nav {
      flex-direction: row;
      width: 100%;
      left: 0;
      top: 2%;
      bottom: auto;
      height: 16%;
    }
    .icon {
      font-size: clamp(10px, 3.2cqw, 14px);
      justify-content: center;
      gap: 1px;
    }
    .icon svg {
      height: min(7cqh, 9cqw);
    }
    .icon span {
      padding: 1px 3px;
    }
    .window {
      inset: 20% 4% 6%;
    }
    .document {
      font-size: 15px;
    }
    .bar {
      gap: 0;
      padding-inline: 3%;
    }
    .bar time {
      display: none;
    }
    .home img {
      width: 18px;
    }
    .bio {
      grid-template-columns: 1fr;
    }
    .bio img {
      width: 66px;
    }
    .list button {
      grid-template-columns: 1fr auto;
    }
    .list img {
      display: none;
    }
    .square {
      height: 36px;
    }
  }
  @container (max-height: 320px) {
    .bar button {
      min-height: 26px;
      padding-block: 3px;
    }
    .square {
      height: 24px;
    }
    .icon {
      flex-direction: row;
      gap: 0;
    }
    .icon svg {
      display: none;
    }
    .window {
      bottom: 5%;
    }
  }
  @container (max-width: 580px) and (min-height: 450px) {
    .window {
      inset: 17% 4% 5%;
    }
    nav {
      height: 13%;
    }
  }
  .more {
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .more-projects a {
    display: block;
    padding: 0.75em 0;
    border-bottom: 1px solid #18333340;
    text-decoration: none;
  }
  .more-projects {
    animation: appear 0.25s var(--out);
  }
</style>
