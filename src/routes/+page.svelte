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
      copyLabel = 'Select the address to copy';
    }
    clearTimeout(timer);
    timer = setTimeout(() => (copyLabel = 'Copy email'), 2500);
  }
</script>

<svelte:head>
  <title>Veerayuth Bussararungsee — Software Developer in Thailand</title>
  <meta
    name="description"
    content="Explore Veerayuth Bussararungsee’s web and mobile projects, from a shared electricity bill calculator to a chatbot that detects emotion. Based in Thailand."
  />
  <link rel="canonical" href="https://vveyuux.github.io/" />
  <meta property="og:title" content="Veerayuth Bussararungsee — Software Developer" />
  <meta
    property="og:description"
    content="Web and mobile development, projects and experience in Thailand."
  />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://vveyuux.github.io/" />
  <meta property="og:image" content="https://vveyuux.github.io/website-thumbnail.png" />
  <meta property="og:image:alt" content="Veerayuth’s smiling desktop computer" />
  <meta name="twitter:card" content="summary_large_image" />
  {@html `<script type="application/ld+json">${JSON.stringify(profile)}</script>`}
</svelte:head>

<main id="main">
  <Hero />
  <div class="content">
    <section id="projects">
      <div class="section-title">
        <h2>Selected projects</h2>
        <a href="/project/">All projects <svg><use href="#external" /></svg></a>
      </div>
      {#each projects as project}
        <details id={project.id}>
          <summary style:--image={'url(/assets/' + project.id + '.png)'}>
            <svg><use href="#folder" /></svg>{project.title}<span>{project.stack}</span>
          </summary>
          <div class="project">
            <div>
              <p>{project.description}</p>
              {#if project.repo}
                <a href={'https://github.com/' + project.repo}>
                  View on GitHub <svg><use href="#external" /></svg>
                </a>
              {/if}
            </div>
            <a href={'/assets/' + project.id + '.png'}>
              <img
                loading="lazy"
                src={'/assets/' + project.id + '.png'}
                alt={'Open full image • ' + project.image}
              />
            </a>
          </div>
        </details>
      {/each}
    </section>
    <section id="experience">
      <h2>Experience</h2>
      <article>
        <span>Sep 2024 – Present</span>
        <div>
          <h3>Software Developer</h3>
          <a href="https://www.sirisoft.co.th/">Sirisoft <svg><use href="#external" /></svg></a>
          <p>
            I build web and mobile apps with AngularJS and Flutter for clients including the Rubber Authority
            of Thailand. I also test how they work across browsers and devices.
          </p>
        </div>
      </article>
      <article>
        <span>Jul 2023 – Jan 2024</span>
        <div>
          <h3>Software Engineering Intern</h3>
          <a href="https://scbtechx.io/th/home/">SCB TechX <svg><use href="#external" /></svg></a>
          <p>
            I worked on two internal tools where employees log their hours and request overtime. I built React
            dashboards and the backend logic managers use to review requests.
          </p>
        </div>
      </article>
    </section>
    <section id="about">
      <img
        src="/assets/veerayuth.jpg"
        srcset="/assets/portrait.webp 320w, /assets/veerayuth.jpg 800w"
        sizes="(max-width: 740px) 140px, 276px"
        width="800"
        height="800"
        loading="lazy"
        alt="Veerayuth Bussararungsee"
      />
      <div>
        <h2>About me</h2>
        <p>
          I’m Veerayuth Bussararungsee, a software developer in Thailand. A scholarship got me into computer
          engineering. Solving logic problems kept me there.
        </p>
        <p>
          I studied software development and AI at the University of the Thai Chamber of Commerce. These days,
          I’m happiest turning a complicated task into a few simple steps on a screen.
        </p>
      </div>
    </section>
    <section id="contact">
      <h2>Let’s talk</h2>
      <a href="mailto:vbussararungsee.work@gmail.com">
        vbussararungsee.work@gmail.com <svg><use href="#external" /></svg>
      </a>
      <button class="copy" hidden={!canCopy} onclick={copyEmail} aria-live="polite">{copyLabel}</button>
    </section>
  </div>
</main>
