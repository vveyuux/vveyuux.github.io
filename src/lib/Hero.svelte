<script lang="ts">
  import Light from './Light.svelte';
  import Arrival from './Arrival.svelte';
  import Machine from './Machine.svelte';
  import Disks from './Disks.svelte';
  import { onMount } from 'svelte';

  import type { Disk } from './drive';
  let settled = $state(false);
  let light = $state('noon');
  let machine: Machine;
  let mounted = $state<Disk | null>(null);
  let active = $state(false);
  let linked = $state(true);
  function link() {
    linked = !linked;
    try {
      localStorage.setItem('desk-keys', linked ? 'on' : 'off');
    } catch {}
  }
  let {
    copyEmail,
    copyLabel,
    canCopy,
  }: { copyEmail: () => Promise<void>; copyLabel: string; canCopy: boolean } = $props();
  onMount(() => {
    try {
      linked = localStorage.getItem('desk-keys') !== 'off';
    } catch {}
    if (location.hash === '#projects') {
      const projects = document.querySelector<HTMLElement>('.inline[data-disk="Projects"]');
      if (projects) machine.insert('Projects', projects, true);
    }
  });
</script>

<section class="intro" data-light={light} aria-label="Introduction">
  <Light bind:light {active} {linked} {link} />
  <div class="brand" aria-label="vveyuux">
    <img draggable="false" src="/assets/duck.svg" width="32" height="32" alt="" />
    vveyuux
  </div>
  <Machine bind:this={machine} bind:active bind:mounted bind:settled {linked}>
    <div class="desk" aria-hidden="true"></div>
    <div inert={active} class="on-desk">
      <Disks {mounted} open={(app, source) => machine.insert(app, source)} />
    </div>
  </Machine>
  <div class="letter" inert={active}>
    <h1><span>Veerayuth</span> <span>Bussararungsee</span></h1>
    <p>Software developer in Thailand. <br />I build web and mobile apps.</p>
    <nav class="socials" aria-label="Contact">
      <a href="https://github.com/vveyuux">GitHub<svg aria-hidden="true"><use href="#external" /></svg></a>
      <a href="https://linkedin.com/in/veerayuth-bussararungsee">
        LinkedIn<svg aria-hidden="true"><use href="#external" /></svg>
      </a>
      <a href="/resume.pdf" target="_blank" rel="noopener">
        Résumé<svg aria-hidden="true"><use href="#external" /></svg>
      </a>
      {#if canCopy}
        <button class="copy" onclick={copyEmail} aria-label="Copy email">
          <span aria-live="polite">{copyLabel === 'Copied!' ? copyLabel : 'Email'}</span><svg
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <rect x="8" y="8" width="13" height="13" rx="2" /><path d="M15 5V3H3v12h2" />
          </svg>
        </button>
      {:else}
        <a href="mailto:vbussararungsee.work@gmail.com">
          Email <svg aria-hidden="true"><use href="#external" /></svg>
        </a>
      {/if}
    </nav>
  </div>
</section>
<Arrival {settled} />
