<script lang="ts">
  let image: HTMLImageElement;
  let canvas: HTMLCanvasElement;

  function render() {
    if (!canvas || !image) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const n = 144;
    ctx.drawImage(image, 20, 0, 280, 280, 0, 0, n, n);
    const pixels = ctx.getImageData(0, 0, n, n);
    const ramp = [
      [27, 34, 35, 255],
      [89, 102, 98, 255],
      [151, 163, 161, 255],
      [207, 214, 209, 255],
      [246, 249, 246, 255],
    ];
    const tones = new Float32Array(n * n + n + 1);
    for (let i = 0; i < n * n; i++) {
      const x = i % n;
      const v = pixels.data[4 * i + 1] * 0.9 + pixels.data[4 * i] * 0.1;
      const gray = (v - 143) * 1.2 + 132 + tones[i];
      const level = Math.max(0, Math.min(4, Math.round(gray / 64)));
      const diff = gray - level * 64;
      if (x < n - 1) tones[i + 1] += diff * 0.4375;
      if (x > 0) tones[i + n - 1] += diff * 0.1875;
      tones[i + n] += diff * 0.3125;
      if (x < n - 1) tones[i + n + 1] += diff * 0.0625;
      pixels.data.set(ramp[level], 4 * i);
    }
    ctx.putImageData(pixels, 0, 0);
  }
</script>

<div>
  <canvas width="144" height="144" bind:this={canvas} aria-hidden="true"></canvas>
  <img
    draggable="false"
    bind:this={image}
    src="/assets/portrait.webp"
    alt="Veerayuth Bussararungsee"
    onload={render}
    width="320"
    height="320"
  />
</div>

<style>
  div {
    position: relative;
    grid-row: 1 / span 2;
    aspect-ratio: 1;
    border: var(--rule);
    box-shadow: 3px 3px var(--ink);
    align-self: center;
  }
  img,
  canvas {
    width: 100%;
    height: 100%;
    display: block;
  }
  canvas {
    position: absolute;
    inset: 0;
    image-rendering: pixelated;
    transition: opacity 0.24s;
  }
  @media (hover: hover) {
    div:hover canvas {
      opacity: 0;
    }
  }
</style>
