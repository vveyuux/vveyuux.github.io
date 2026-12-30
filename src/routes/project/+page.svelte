<script lang="ts">
  import PageMeta from '$lib/PageMeta.svelte';
  import { archive } from '$lib/projects';
</script>

<PageMeta
  title="Projects — Veerayuth Bussararungsee"
  url="https://vveyuux.github.io/project/"
  description="Veerayuth Bussararungsee’s projects include PushAs, a calculator for splitting electricity bills, machine learning experiments and browser games."
/>

<main id="main" class="content archive">
  <a href="/">← Back home</a>
  <h1>All projects</h1>
  {#each archive as project}
    <svelte:element
      this={project.repo ? 'a' : 'div'}
      class="row"
      aria-label={project.repo ? project.title + ' on GitHub' : undefined}
      href={project.repo ? 'https://github.com/' + project.repo : undefined}
    >
      <span>{project.year}</span>
      <div>
        <strong>{project.title}</strong>
        <span>{project.stack}</span>
        <p>{project.description}</p>
      </div>
      {#if project.repo}<svg aria-hidden="true"><use href="#external" /></svg>{/if}
    </svelte:element>
  {/each}
</main>
