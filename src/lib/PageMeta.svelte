<script lang="ts">
  let {
    title,
    url,
    description,
    socialDescription = description,
  }: {
    title: string;
    url: string;
    description: string;
    socialDescription?: string;
  } = $props();

  const thumbnail = 'https://vveyuux.github.io/website-thumbnail.png?v=2';
  const alt =
    'A yellow rubber duck sits on a vintage computer displaying Veerayuth Bussararungsee’s name over a pixel art sunset.';
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href={url} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={socialDescription} />
  <meta property="og:type" content="website" />
  <meta property="og:url" content={url} />
  <meta property="og:image" content={thumbnail} />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content={alt} />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content={thumbnail} />
  <meta name="twitter:image:alt" content={alt} />
</svelte:head>
