<script lang="ts">
  import type { App } from './Desktop.svelte';
  let { name }: { name: App | 'Duck' } = $props();
</script>

<svg viewBox="0 0 32 32" aria-hidden="true" shape-rendering="crispEdges">
  {#if name === 'About'}
    <path fill="white" d="M5 2h16l6 6v22H5z" /><path d="M21 2v7h6M9 24h14M9 27h8" />
    <path fill="currentColor" stroke="none" d="M13 7h6v2h1v5h-2v2h3v2h2v3H9v-3h2v-2h3v-2h-2V9h1z" />
  {:else if name === 'Experience'}
    <path d="M11 8V4h10v4M13 7V6h6v1" />
    <path fill="white" d="M2 8h28v19H2z" /><path d="M3 9v6H5v2h22v-2h2V9M6 10h20M4 25h24" />
    <path fill="white" d="M13 15h6v5h-6z" /><path d="M15 18h2" />
  {:else if name === 'Projects'}
    <path fill="white" d="M2 26V6h10l2 2h14v18z" />
    <path fill="white" d="M5 15v-5h18V8h4v9zM2 27V15h3v-2h25v14z" /><path d="M5 25h22V15M6 18h11" />
  {:else if name === 'Arcade'}
    <path fill="white" d="M3 20h26v9H3zM4 20l4-5h16l4 5z" />
    <path d="M22 18h4M5 25h10v2M6 23h9M24 23h2v3h-2z" />
    <path fill="white" d="M11 9h4v10h-4z" /><path
      fill="currentColor"
      d="M9 2h8v2h2v6h-2v2H9v-2H7V4h2z"
    /><path stroke="white" d="M10 7V5h3" />
  {:else if name === 'Duck'}
    <path
      fill="#f3b642"
      d="M2 13l5 3h6v-3h-2V7h2V4h3V2h8v2h2v3h2v7h-2v3h-3v2h2v5h-3v3h-3v2H8v-2H5v-3H3v-6H2z"
    />
    <path fill="#fb884b" d="M23 12h8v3h-8z" /><path d="M23 8v2M7 20h9v3h-5" />
  {:else}
    <path d="M5 3h22v26H5zM9 9h14v6H9zM11 24v-3h10v3M12 12h2m4 0h2" />
  {/if}
</svg>

<style>
  svg {
    width: 100%;
    height: 100%;
    stroke-width: 1.45;
    stroke-linejoin: miter;
    stroke-linecap: square;
    display: block;
  }
</style>
