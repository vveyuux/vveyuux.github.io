<script lang="ts">
  import Hero from '$lib/Hero.svelte';
  import { projects } from '$lib/projects';
  import { onMount } from 'svelte';

  const profile = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: 'https://vveyuux.github.io/',
    mainEntity: {
      '@type': 'Person',
      name: 'Veerayuth Bussararungsee',
      alternateName: 'vveyuux',
      jobTitle: 'Software Developer',
      image: 'https://vveyuux.github.io/assets/veerayuth.jpg',
      url: 'https://vveyuux.github.io/',
      sameAs: ['https://github.com/vveyuux', 'https://linkedin.com/in/veerayuth-bussararungsee'],
    },
  };
  let copyLabel = $state('Copy email');
  let canCopy = $state(false);
  let timer: ReturnType<typeof setTimeout>;
  onMount(() => {
    canCopy = Boolean(navigator.clipboard);
    return () => clearTimeout(timer);
  });

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText('vbussararungsee.work@gmail.com');
      copyLabel = 'Copied!';
    } catch {
      canCopy = false;
    }
    clearTimeout(timer);
    timer = setTimeout(() => (copyLabel = 'Copy email'), 2500);
  }
</script>

<svelte:head>
  <link rel="preload" href="/assets/fonts/plex.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
  <link rel="preload" href="/assets/case.webp" as="image" fetchpriority="high" />
  <title>Veerayuth Bussararungsee</title>
  <meta
    name="description"
    content="Explore Veerayuth Bussararungsee’s web and mobile projects, from a shared electricity bill calculator to a chatbot that detects emotion. Based in Thailand."
  />
  <link rel="canonical" href="https://vveyuux.github.io/" />
  <meta property="og:title" content="Veerayuth Bussararungsee" />
  <meta
    property="og:description"
    content="Web and mobile development, projects and experience in Thailand."
  />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://vveyuux.github.io/" />
  <meta property="og:image" content="https://vveyuux.github.io/website-thumbnail.png" />
  <meta property="og:image:alt" content="Veerayuth’s interactive desktop" />
  <meta name="twitter:card" content="summary_large_image" />
  {@html `<script type="application/ld+json">${JSON.stringify(profile)}</script>`}
</svelte:head>

<main id="main">
  <Hero {copyEmail} {copyLabel} {canCopy} />

  <div class="fallback" id="projects">
    <h2>Projects</h2>
    {#each projects as project}
      <details>
        <summary>{project.title}</summary>
        <p>{project.description}</p>
        {#if project.repo}<a href={'https://github.com/' + project.repo}>View source</a>{/if}
      </details>
    {/each}
    <a href="/project/">All projects</a>
    <h2>Experience</h2>
    <p>
      Software Developer at Sirisoft since September 2024. Previously a software engineering intern at SCB
      TechX from July 2023 to January 2024.
    </p>
    <h2>About</h2>
    <p>
      Veerayuth Bussararungsee, Computer Engineering graduate from the University of the Thai Chamber of
      Commerce.
    </p>
    <a href="mailto:vbussararungsee.work@gmail.com">vbussararungsee.work@gmail.com</a>
  </div>
</main>
