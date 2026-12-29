import type { Orientation } from './workstation';

type Frame = { image: ImageBitmap; orientation: Orientation };

export function startRenderer(canvas: HTMLCanvasElement, invalidate: () => void) {
  if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') return null;
  const context = canvas.getContext('bitmaprenderer');
  if (!context) return null;
  const worker = new Worker(new URL('./workstation.worker.ts', import.meta.url), { type: 'module' });
  let next: Frame | null = null;
  let current: Orientation | null = null;
  let busy = false;
  let stopped = false;

  function dispose() {
    stopped = true;
    worker.terminate();
    next?.image.close();
    next = null;
    current = null;
    canvas.hidden = true;
  }

  function fallback() {
    dispose();
    invalidate();
  }
  worker.onerror = fallback;
  worker.onmessage = ({ data }: MessageEvent<Frame | null>) => {
    if (!data) return fallback();
    next = data;
    invalidate();
  };

  const render = (target: Orientation) => {
    if (stopped) return null;
    if (next) {
      context.transferFromImageBitmap(next.image);
      current = next.orientation;
      next = null;
      busy = false;
    }
    if (
      !busy &&
      (!current ||
        current.yaw !== target.yaw ||
        current.pitch !== target.pitch ||
        current.on !== target.on ||
        current.perched !== target.perched ||
        current.bounce !== target.bounce ||
        current.keyboard !== target.keyboard ||
        current.mouse !== target.mouse ||
        current.paper !== target.paper ||
        current.closeUp !== target.closeUp)
    ) {
      busy = true;
      worker.postMessage(target);
    }
    return current;
  };
  return {
    render,
    dispose,
    get failed() {
      return stopped;
    },
  };
}
