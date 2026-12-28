<script lang="ts">
  import Machine from './Machine.svelte';
  import { onMount } from 'svelte';
  import { play } from './sound.svelte';

  let machine: Machine;
  let active = $state(false);
  onMount(() => {
    if (location.hash === '#projects') machine.open('Projects');
  });
  let {
    copyEmail,
    copyLabel,
    canCopy,
  }: {
    copyEmail: () => Promise<void>;
    copyLabel: string;
    canCopy: boolean;
  } = $props();
</script>

<section class="intro" aria-label="Introduction">
  <Machine bind:this={machine} bind:active />
  <div class="letter" inert={active}>
    <h1>Hey, I’m Veerayuth</h1>
    <p>
      I’m a software developer based in Thailand. I build web and mobile apps, and I like making everyday
      tasks a little easier.
    </p>
    <p>
      Explore my
      <button class="inline" onclick={() => machine.open('Projects')} onpointerenter={() => play('tick')}>
        projects<span class="peek" aria-hidden="true">
          <img src="/assets/bill-preview.webp" loading="lazy" alt="" />Electric Bill Calculator
        </span>
      </button>,
      <button class="inline" onclick={() => machine.open('Experience')} onpointerenter={() => play('tick')}>
        experience<span class="peek jobs" aria-hidden="true">
          <b>Sirisoft</b>Software Developer<b>SCB TechX</b>Engineering Intern
        </span>
      </button>, or
      <button class="inline" onclick={() => machine.open('Arcade')} onpointerenter={() => play('tick')}>
        play a game<span class="peek snake-preview" aria-hidden="true">▟▀▀▙ ▪</span>
      </button>.
    </p>
    <div class="socials">
      <a aria-label="GitHub" data-tooltip="GitHub" href="https://github.com/vveyuux">
        <svg viewBox="0 0 24 24" class="solid" aria-hidden="true">
          <path
            d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.58.11.79-.25.79-.56v-2.16c-3.21.69-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.26 5.68.42.36.79 1.06.79 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7Z"
          />
        </svg>
      </a>
      <a
        aria-label="LinkedIn"
        data-tooltip="LinkedIn"
        href="https://linkedin.com/in/veerayuth-bussararungsee"
      >
        <svg viewBox="0 0 24 24" class="solid" aria-hidden="true">
          <path
            fill-rule="evenodd"
            d="M3 1.5h18A1.5 1.5 0 0 1 22.5 3v18a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 21V3A1.5 1.5 0 0 1 3 1.5Zm1.7 8v10H8v-10Zm1.65-5.1a1.9 1.9 0 1 0 .01 3.8 1.9 1.9 0 0 0-.01-3.8Zm4 5.1v10h3.2v-5c0-2.9 3.55-3.15 3.55 0v5h3.15v-5.9c0-5.35-5.12-5.2-6.8-3v-1.1Z"
          />
        </svg>
      </a>

      <a
        class="resume"
        data-tooltip="Résumé"
        aria-label="Résumé"
        href="/resume.pdf"
        target="_blank"
        rel="noopener"
      >
        <svg viewBox="0 0 24 24"><path d="M5 2.5h9l5 5v14H5zM14 3v5h5M9 12h6M9 16h4" /></svg>
      </a>
      {#if canCopy}
        <button class="copy" aria-label="Copy email" data-tooltip={copyLabel} onclick={copyEmail}>
          <svg><use href="#email" /></svg><span class="sr-only" aria-live="polite">{copyLabel}</span>
        </button>
      {:else}
        <a aria-label="Email Veerayuth" href="mailto:vbussararungsee.work@gmail.com">
          <svg><use href="#email" /></svg>
        </a>
      {/if}
    </div>
  </div>
</section>
