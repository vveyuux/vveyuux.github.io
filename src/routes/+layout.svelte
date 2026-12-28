<script lang="ts">
  import '../app.css';
  import { onMount, tick } from 'svelte';
  import { play, sound } from '$lib/sound.svelte';
  let { children } = $props();
  let ready = $state(false);
  let menu = $state(false);
  let toggle: HTMLButtonElement;
  function closeMenu() {
    if (menu) {
      menu = false;
      toggle.focus();
    }
  }
  onMount(() => {
    ready = true;
    try {
      sound.enabled = localStorage.getItem('sound') === 'on';
    } catch {}
  });
  function toggleSound() {
    sound.enabled = !sound.enabled;
    play('open');
    try {
      localStorage.setItem('sound', sound.enabled ? 'on' : 'off');
    } catch {}
  }
  function onClick(event: MouseEvent) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (!target.closest('.menu')) menu = false;
    if (target.closest('a, summary, .menu, .copy')) play();
  }
</script>

<svelte:window
  onclick={onClick}
  onkeydown={(event) => {
    if (event.key === 'Escape') closeMenu();
  }}
/>
<svg class="symbols" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <symbol id="external" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13" /></symbol>
  <symbol id="email" viewBox="0 0 24 24">
    <rect x="2" y="4.5" width="20" height="15" rx="3" /><path d="m3 6 8 6q1 .75 2 0l8-6" />
  </symbol>
  <symbol id="down" viewBox="0 0 24 24"><path d="M12 3v18m-7-7 7 7 7-7" /></symbol>
  <symbol id="folder" viewBox="0 0 32 28">
    <path fill="#e6efff" d="M2 4h10l3 3h14v17H2z" /><path fill="currentColor" d="M2 11h29l-3 14H1Z" />
  </symbol>
</svg>
<a class="skip" href="#main">Skip to content</a>
<header id="home" class={{ ready, 'menu-open': menu }}>
  <a class="brand" href="/" aria-label="vveyuux home">
    <img width="40" height="28" src="/assets/mark.svg" alt="" />vveyuux
  </a>
  <nav id="navigation" aria-label="Main">
    <a href="/#projects">Projects</a>
    <a href="/#experience">Experience</a>
    <a href="/#about">About</a>
  </nav>
  <div class="tools">
    <button
      class="sound"
      aria-pressed={sound.enabled}
      onclick={toggleSound}
      aria-label={sound.enabled ? 'Sound on' : 'Sound off'}
      hidden={!ready}
    >
      <span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
      <span class="sound-text">Sound {sound.enabled ? 'on' : 'off'}</span>
    </button>
    <a class="pill" href="/#contact">Let’s talk <svg><use href="#external" /></svg></a>
    <button
      bind:this={toggle}
      class="menu"
      aria-controls="navigation"
      aria-expanded={menu}
      onclick={async () => {
        menu = !menu;
        if (menu) {
          await tick();
          document.querySelector<HTMLElement>('nav a')?.focus();
        }
      }}
      aria-label="Menu"
      hidden={!ready}
    ></button>
  </div>
</header>
{@render children()}
<footer>© Veerayuth Bussararungsee <a href="#home">Back to top <svg><use href="#down" /></svg></a></footer>
