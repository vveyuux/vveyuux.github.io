<script lang="ts">
  import { play } from './sound.svelte';
  let { open }: { open: () => void } = $props();
  const rows = ['•1234567890−=', ' QWERTYUIOP[]', ' ASDFGHJKL;↵', '  ZXCVBNM,.↟', ' • ⁝        ⌥ '];
</script>

<div class="peripherals">
  <svg aria-hidden="true" viewBox="0 0 520 160" preserveAspectRatio="none">
    <path d="M155 55Q120 -5 238 -4C340 -10 508 -6 429 69" />
  </svg>
  <button class="keyboard" aria-label="Open desktop" onclick={open}>
    {#each rows as row}
      <span>
        {#each row.split(/( +|[^ ])/).filter(Boolean) as key}
          <i
            role="presentation"
            style:flex={key.trim() ? 1 : key.length * 1.4}
            onpointerenter={(e) => {
              if (e.pointerType === 'mouse') play('key');
            }}
          >
            {key}
          </i>
        {/each}
      </span>
    {/each}
  </button>
  <button class="mouse" aria-label="Click mouse to open desktop" onclick={open}></button>
</div>

<style>
  .peripherals {
    position: absolute;
    bottom: 1%;
    width: min(40vw, 58svh);
    right: 12%;
    height: 20%;
    perspective: 830px;
  }
  svg {
    width: 100%;
    height: 100%;
    stroke: #c6bba2;
    stroke-width: 4;
    filter: drop-shadow(1px 2px 1px #53381988);
  }
  .keyboard,
  .mouse {
    background: linear-gradient(#d5c7ab, #f7ecd3 34%, #e3d5b8);
    box-shadow:
      inset 2px 3px 2px #fff8,
      0 4px #a39981,
      0 8px #9f9073,
      0 10px 4px #412514a6,
      9px 16px 13px #572f175c;
    transition: translate 0.25s var(--out);
  }
  .keyboard {
    position: absolute;
    left: 1%;
    width: 73%;
    bottom: 10%;
    height: 78%;
    border-radius: 3%/10%;
    display: flex;
    flex-direction: column;
    gap: 4%;
    padding: 3% 2.2% 2%;
    transform: rotateX(47deg) rotateZ(6deg);
    transform-origin: 50% 30%;
    container-type: inline-size;
  }
  .keyboard span {
    display: flex;
    gap: 1%;
    flex: 1;
    min-height: 0;
  }
  i {
    display: grid;
    align-items: center;
    padding-bottom: 3px;
    color: #756f60;
    font: 600 2.2cqw monospace;
    background: #fbf3dd;
    border-radius: 16%;
    box-shadow:
      inset -1px -2px #ede3c9,
      0 3px 0 #aaa087,
      0 4px 2px #382c19;
  }
  span:nth-child(1) i:first-child {
    background: #ec743b;
    box-shadow:
      0 3px 0 #b45228,
      0 4px 2px #382c19;
  }
  .keyboard i:hover,
  .keyboard:active i {
    translate: 0 2px;
  }
  .mouse {
    position: absolute;
    bottom: 20%;
    width: 15%;
    height: 55%;
    right: 9%;
    border-radius: 35% 35% 44% 44%;
    transform: rotate(16deg) rotateX(30deg);
    background: radial-gradient(ellipse at 34% 45%, #fff4d9 0%, #e9ddc2 53%, #b6aa8f 83%);
  }
  .mouse::before {
    content: '';
    position: absolute;
    inset: 12% 11% 63%;
    background: linear-gradient(90deg, #ede6d4 49%, #8b806d 49% 51%, #ede6d4 51%);
    border-radius: 33% 33% 5% 5%;
    box-shadow: 0 2px #8b806d;
  }
  .mouse:hover {
    translate: 0 -4%;
  }
  @media (max-width: 780px) and (min-height: 576px), (max-aspect-ratio: 1/1), (max-width: 629px) {
    .peripherals {
      display: none;
    }
  }
</style>
