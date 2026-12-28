<script lang="ts">
  import { onMount } from 'svelte';
  import Desktop from './Desktop.svelte';
  import { play } from './sound.svelte';

  let desktop: Desktop;
  let clock = $state('');
  let computer: HTMLButtonElement;
  onMount(() => {
    const format = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Bangkok',
      hour: '2-digit',
      minute: '2-digit',
    });
    const update = () => (clock = format.format(new Date()));
    update();
    const timer = setInterval(update, 10000);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    function follow(event: PointerEvent) {
      if (motion.matches || event.pointerType !== 'mouse') return;
      const x = (event.clientX / innerWidth - 0.5) * 18;
      const y = (event.clientY / innerHeight - 0.5) * 12;
      computer.style.setProperty('--look', `translate(${x}%, ${y}%)`);
    }
    window.addEventListener('pointermove', follow);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pointermove', follow);
    };
  });
</script>

<section class="intro" aria-label="Introduction">
  <div class="greeting">
    <button
      class="computer"
      aria-label="Click me! Explore Veerayuth’s desktop"
      aria-haspopup="dialog"
      bind:this={computer}
      disabled={!clock}
      onclick={() => desktop.open()}
      onpointerenter={() => play('tick')}
    >
      <img
        src="/assets/computer.webp"
        srcset="/assets/computer-small.webp 540w, /assets/computer.webp 960w"
        sizes="(max-width: 740px) min(62vw, 34svh, 330px), clamp(274px, 41svh, 446px)"
        width="960"
        height="640"
        fetchpriority="high"
        alt="Beige vintage computer with a smiling blue screen"
      />
      <svg class="face" viewBox="0 0 100 70" aria-hidden="true">
        <g class="eyes"><path d="M15 5h12v23H15zm58 0h12v23H73z" /></g>
        <path d="M20 40h10v9h10v6h20v-6h10v-9h10v11H70v7H60v6H40v-6H30v-7H20Z" />
      </svg>
      <svg class="spark" viewBox="0 0 64 64" aria-hidden="true">
        <path
          d="M22 14Q23 34 40 35Q24 36 22 56Q20 37 5 35Q21 33 22 14ZM47 2Q48 15 59 16Q48 17 47 30Q46 17 36 16Q46 15 47 2Z"
        />
      </svg>
      <span class="hint" aria-hidden="true">
        Click me!
        <svg viewBox="0 0 96 58">
          <path d="M92 5C94 48 51 55 51 33C51 17 80 29 57 48Q37 62 5 41M10 56 4 40l18-2" />
        </svg>
      </span>
    </button>
    <h1>
      Hey, I’m <span>
        Veerayuth<svg viewBox="0 0 320 20" preserveAspectRatio="none" aria-hidden="true">
          <path d="M4 16Q123 -4 316 9Q168 4 51 18" />
        </svg>
      </span><b>.</b>
    </h1>
    <p>
      A <strong>software developer</strong> based in Thailand.<br />I build simple, intuitive web and mobile
      apps.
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
      <a aria-label="Email Veerayuth" data-tooltip="Email" href="mailto:vbussararungsee.work@gmail.com">
        <svg><use href="#email" /></svg>
      </a>
      <a class="resume" href="/resume.pdf" target="_blank" rel="noopener">
        Résumé <svg><use href="#external" /></svg>
      </a>
    </div>
  </div>
  <div class="edges">
    <span>
      <svg viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="10" /><ellipse cx="12" cy="12" rx="4.5" ry="10" /><path d="M2 12h20" />
      </svg>
      Thailand <time>{clock}</time>
    </span>
    <a href="#projects">Scroll down <svg><use href="#down" /></svg></a>
  </div>
</section>
<Desktop bind:this={desktop} />
