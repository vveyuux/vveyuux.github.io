<script lang="ts">
  import '../app.css';
  import { onMount } from 'svelte';
  import { play, sound, toggleSound } from '$lib/sound.svelte';
  let { children } = $props();
  let ready = $state(false);
  onMount(() => {
    ready = true;
    document.documentElement.classList.add('ready');
    try {
      sound.enabled = localStorage.getItem('sound') === 'on';
    } catch {}
  });
  function onClick(event: MouseEvent) {
    const target = event.target;

    if (target instanceof Element && target.closest('a,summary,.copy')) play();
  }
</script>

<svelte:window
  onclick={onClick}
  onpointerdown={() => document.documentElement.classList.remove('keys')}
  onkeydown={(e) => {
    if (e.key === 'Tab') document.documentElement.classList.add('keys');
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
<div id="home"></div>
<button
  class="sound"
  aria-pressed={sound.enabled}
  onclick={toggleSound}
  aria-label={sound.enabled ? 'Sound on' : 'Sound off'}
  hidden={!ready}
>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 9h4l6-5v16l-6-5H3z" />
    {#if sound.enabled}<path d="M16 8.5q3.5 3.5 0 7M19 5q7 7 0 14" />{:else}<path
        d="M17 9.5l5 5m0-5-5 5"
      />{/if}
  </svg>
</button>
{@render children()}
