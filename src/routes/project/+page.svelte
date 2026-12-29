<script lang="ts">
  import PageMeta from '$lib/PageMeta.svelte';
  import { archive } from '$lib/projects';
</script>

<PageMeta
  title="Projects — Veerayuth Bussararungsee"
  url="https://vveyuux.github.io/project/"
  description="A collection of Veerayuth’s software projects in web development, machine learning and games, with links to source code."
/>

<main id="main" class="content archive">
  <a href="/">← Back home</a>
  <h1>All projects</h1>
  {#each archive as project}
    <svelte:element
      this={project.repo ? 'a' : 'div'}
      class="row"
      href={project.repo ? 'https://github.com/' + project.repo : undefined}
    >
      <span>{project.year}</span>
      <strong>{project.title}</strong>
      <span>{project.stack}</span>
      {#if project.repo}<svg><use href="#external" /></svg>{/if}
    </svelte:element>
  {/each}
</main>
