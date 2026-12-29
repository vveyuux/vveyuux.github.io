<script lang="ts">
  import Hero from '$lib/Hero.svelte';
  import PageMeta from '$lib/PageMeta.svelte';
  import { currentRole, experience, linkedIn } from '$lib/experience';
  import { archive } from '$lib/projects';
  import { onMount } from 'svelte';

  const profile = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: 'https://vveyuux.github.io/',
    mainEntity: {
      '@type': 'Person',
      name: 'Veerayuth Bussararungsee',
      alternateName: 'vveyuux',
      jobTitle: currentRole.title,
      worksFor: { '@type': 'Organization', name: currentRole.company },
      image: 'https://vveyuux.github.io/assets/veerayuth.jpg',
      url: 'https://vveyuux.github.io/',
      sameAs: ['https://github.com/vveyuux', linkedIn],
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
  <link
    rel="preload"
    href="/assets/fonts/jersey-10.woff2"
    as="font"
    type="font/woff2"
    crossorigin="anonymous"
  />
  <link rel="preload" href="/assets/fonts/plex.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
  <link rel="preload" href="/assets/case.webp" as="image" fetchpriority="high" />
  {@html `<script type="application/ld+json">${JSON.stringify(profile)}</script>`}
</svelte:head>

<PageMeta
  title={profile.mainEntity.name}
  url={profile.url}
  description="Veerayuth Bussararungsee is a software engineer in Thailand. Explore his work history and projects, including PushAs, a desktop app for managing Git accounts."
  socialDescription="Software engineer in Thailand. Explore my work history, PushAs and other projects."
/>

<main id="main">
  <Hero {copyEmail} {copyLabel} {canCopy} />

  <div class="fallback" id="projects">
    <h2>Projects</h2>
    {#each archive as project}
      <details>
        <summary>{project.title}</summary>
        <small>{project.year} / {project.stack}</small>
        <p>{project.description}</p>
        {#if project.releases}<a href={project.releases}>Download {project.title}</a>{/if}
        {#if project.repo}<a href={'https://github.com/' + project.repo}>View source</a>{/if}
      </details>
    {/each}
    <a href="/project/">All projects</a>
    <h2 id="experience">Experience</h2>
    {#each experience as job}
      <article>
        <h3>{job.title} at {job.company}</h3>
        <small>{job.period} / Bangkok / {job.mode}</small>
        <p>{job.description}</p>
      </article>
    {/each}
    <h2>About</h2>
    <p>
      Veerayuth Bussararungsee, Computer Engineering graduate from the University of the Thai Chamber of
      Commerce.
    </p>
    <a href="mailto:vbussararungsee.work@gmail.com">vbussararungsee.work@gmail.com</a>
  </div>
</main>
