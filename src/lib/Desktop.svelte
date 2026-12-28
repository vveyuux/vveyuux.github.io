<script lang="ts">
  import { projects } from './projects';
  import { play } from './sound.svelte';

  let dialog: HTMLDialogElement;
  let file = $state('Welcome');
  export function open() {
    file = 'Welcome';
    dialog.showModal();
    play('open');
  }

  function select(name: string) {
    file = name;
    play();
  }

  function reveal(id: string) {
    const project = document.getElementById(id);
    if (project instanceof HTMLDetailsElement) project.open = true;
    dialog.close();
    project?.querySelector('summary')?.focus({ preventScroll: true });
    project?.scrollIntoView({ block: 'center' });
  }
</script>

<dialog bind:this={dialog} onclose={() => play('close')} aria-label="Veerayuth’s desktop">
  <div class="desktop">
    <div class="bar">
      <img src="/assets/mark.svg" width="27" alt="" /> vveyuux OS
      <button class="exit" aria-label="Close desktop" onclick={() => dialog.close()}>×</button>
    </div>
    <div class="files">
      <button onclick={() => select('Projects')}><svg><use href="#folder" /></svg>Projects</button>
      <button onclick={() => select('About')}>
        <svg viewBox="0 0 32 28">
          <rect x="2" y="1" width="28" height="26" fill="white" /><path d="M10 8v5m12-5v5m-12 4v3h12v-3" />
        </svg>About me
      </button>
      <a href="/resume.pdf" target="_blank" rel="noopener">
        <svg viewBox="0 0 32 28">
          <path d="M6 1h14l6 6v20H6z" fill="white" /><path d="M20 1v7h6M10 13h12m-12 5h10" />
        </svg>Résumé
      </a>
    </div>
    <div class="window">
      <h2>{file}.txt</h2>
      <div class="screen-content" aria-live="polite">
        {#if file === 'Welcome'}
          Hi, I’m Veerayuth!<br /><br />Open a file to explore my work or learn a little about me.
        {:else if file === 'Projects'}
          {#each projects as project}
            <button onclick={() => reveal(project.id)}>{project.title} ↗</button>
          {/each}
        {:else}
          I’m a software developer in Thailand. I build web and mobile apps, and sometimes a tiny desktop like
          this one.
          <a href="#about" onclick={() => dialog.close()}>Read more ↓</a>
        {/if}
      </div>
    </div>
  </div>
</dialog>
