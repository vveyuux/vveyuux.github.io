<script lang="ts">
  import type { Disk } from './drive';
  import Icon from './Icon.svelte';
  import { play } from './sound.svelte';
  let { open, mounted }: { mounted: Disk | null; open: (app: Disk, source: HTMLElement) => void } = $props();
  const disks = ['Projects', 'Experience', 'Arcade'] as const;
</script>

<nav aria-label="Floppy disks">
  {#each disks as disk, i}
    <button
      class={['inline', { mounted: mounted === disk }]}
      aria-label={mounted === disk ? 'Eject ' + disk : 'Insert ' + disk}
      style:--order={i}
      data-disk={disk}
      onclick={(e) => open(disk, e.currentTarget)}
      onpointerenter={(e) => {
        if (e.pointerType === 'mouse') play('tick');
      }}
    >
      <span class="eject" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M3 14h18L12 4zM4 19h16" /></svg>Eject
      </span>
      <span class="disk">
        <span class="shutter"></span>
        <span class="paper"><Icon name={disk} /><span>{disk}</span></span>
      </span>
    </button>
  {/each}
</nav>

<style>
  nav {
    position: absolute;
    left: 8%;
    bottom: calc(var(--room) * 0.045 + var(--safe-bottom));
    display: flex;
    align-items: center;
    gap: 1.8vw;
    z-index: 1;
  }
  button {
    --angle: -9deg;
    position: relative;
    width: min(10.1vw, 16.5svh, 180px);
    aspect-ratio: 1/0.86;
    perspective: 650px;
    animation: land 0.55s var(--out) backwards;
    animation-delay: calc(0.19s + var(--order) * 0.08s);
    -webkit-tap-highlight-color: transparent;
  }
  button[data-disk='Experience'] {
    --angle: 4deg;
  }
  button[data-disk='Arcade'] {
    --angle: -4deg;
  }
  .mounted .disk,
  button:global([data-transit]) .disk {
    visibility: hidden;
  }
  .eject {
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.32s ease-in-out;
    position: absolute;
    inset: 10% 8%;
    display: grid;
    justify-items: center;
    align-content: center;
    gap: 0.25em;
    transform: rotate(var(--angle));
    border: 1.6px dashed #73512b;
    border-radius: 8%;
    background: #f2cc9344;
    font:
      650 clamp(12px, 1.25vw, 20px)/1.1 DM,
      sans-serif;
    color: #53391f;
  }
  .mounted .eject {
    opacity: 1;
    transition: opacity 0.52s ease-out;
  }
  .mounted:hover .eject {
    background: #ffeac780;
  }
  .eject svg {
    width: 1.25em;
    height: 1.25em;
    fill: currentColor;
  }
  .disk {
    display: block;
    position: absolute;
    inset: -5% 0 5%;
    border-radius: 6%;
    background: linear-gradient(130deg, #fffe 0%, #ffffff12 4%, #0001 91%, #0002), var(--plastic);
    transform: rotateX(34deg) rotateZ(var(--angle));
    box-shadow:
      inset 1px 2px 2px #fffa,
      inset -1px -2px 1px #0002,
      0 4px color-mix(in srgb, var(--plastic), black 40%),
      2px 7px 4px #57230d94,
      6px 13px 12px #793f1e35;
    transition:
      transform 0.38s var(--out),
      box-shadow 0.38s;
    container-type: inline-size;
  }
  .disk::after,
  .disk::before {
    content: '';
    width: 6%;
    aspect-ratio: 1;
    border-radius: 1px;
    position: absolute;
    bottom: 6%;
    background: #432e1ccc;
    box-shadow:
      0 1px 1px #fffa,
      inset 1px 1px 1px #0007;
  }
  .disk::before {
    left: 3%;
  }
  .disk::after {
    right: 3%;
  }
  .shutter {
    position: absolute;
    inset: 0 16% 62% 25%;
    background: linear-gradient(97deg, #9e9990, #dddcd4 17%, #a8a69c 26%, #fff 44%, #d1d0c7 84%, #99958d);
    border-radius: 0 0 7% 7%;
    box-shadow:
      inset 1px 1px white,
      0 1px 2px #0007,
      -8cqw 0 #0003;
  }
  .shutter::after {
    content: '';
    position: absolute;
    inset: 12% 16% 13% 60%;
    background: var(--plastic);
    border-radius: 2px;
    box-shadow:
      inset 0 2px 3px #0007,
      0 1px white;
  }
  .paper {
    position: absolute;
    inset: 43% 12% 2%;
    background: linear-gradient(#fdf4da 84%, var(--plastic) 84% 92%, #fff0cd 92%);
    border-radius: 5%;
    color: #252e2b;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2cqw;
    flex-direction: column;
    padding-bottom: 5%;
    box-shadow: 0 -1px 2px #0006;
    font:
      680 12cqw/1 DM,
      sans-serif;
    letter-spacing: -0.04em;
  }
  .paper :global(svg) {
    width: 16%;
    height: auto;
  }
  @keyframes land {
    from {
      opacity: 0;
      translate: 0 25%;
    }
  }
  button:is(:hover, :focus-visible) .disk {
    transform: translateY(-15%) rotateX(12deg) rotateZ(-1deg) scale(1.12);
    box-shadow:
      inset 1px 2px 2px #fffc,
      0 4px color-mix(in srgb, var(--plastic), black 40%),
      6px 21px 17px #55270855;
  }
  button:active .disk {
    transform: translateY(-4%) rotateX(20deg) scale(1.04);
  }
  @media (max-width: 780px) and (min-height: 576px), (max-aspect-ratio: 1/1), (max-width: 559px) {
    nav {
      inset: auto 0 calc(var(--room) * 0.024 + var(--safe-bottom));
      gap: 4vw;
      justify-content: center;
    }
    button {
      width: min(24vw, var(--room) * 0.135, 146px);
    }
    .paper {
      font-size: 13.5cqw;
    }
  }
</style>
