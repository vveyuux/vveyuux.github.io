import type { Orientation, Part, PartPose } from './workstation';

type Frame = { image: ImageBitmap; orientation: Orientation };
export type PaintPart = (canvas: HTMLCanvasElement, pose: PartPose) => void;

export function startRenderer(canvas: HTMLCanvasElement, invalidate: () => void) {
  if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') return null;
  const context = canvas.getContext('bitmaprenderer');
  if (!context) return null;
  const worker = new Worker(new URL('./workstation.worker.ts', import.meta.url), { type: 'module' });
  const parts = new Map<Part, { surface: ImageBitmapRenderingContext; pose: PartPose; queued?: PartPose }>();
  const paint: PaintPart = (node, pose) => {
    if (stopped || !node) return;
    let entry = parts.get(pose.part);
    if (!entry) {
      const surface = node.getContext('bitmaprenderer');
      if (!surface) return;
      entry = { surface, pose };
      parts.set(pose.part, entry);
    } else {
      const prev = entry.pose;
      if (prev.yaw === pose.yaw && prev.pitch === pose.pitch && prev.depth === pose.depth) return;
      entry.pose = pose;
      if (entry.queued) return;
    }
    entry.queued = pose;
    worker.postMessage(pose);
  };
  let next: Frame | null = null;
  let current: Orientation | null = null;
  let busy = false;
  let stopped = false;

  function dispose() {
    stopped = true;
    worker.terminate();
    for (const { surface } of parts.values()) {
      surface.transferFromImageBitmap(null);
      delete (surface.canvas as HTMLCanvasElement).dataset.drawn;
    }
    parts.clear();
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
  worker.onmessage = ({ data }: MessageEvent<Frame | { part: Part; image: ImageBitmap } | null>) => {
    if (!data) return fallback();
    if ('part' in data) {
      const item = parts.get(data.part);
      if (!item) {
        data.image.close();
        return;
      }
      item.surface.transferFromImageBitmap(data.image);
      const canvas = item.surface.canvas as HTMLCanvasElement;
      if (!canvas.hasAttribute('data-drawn')) canvas.dataset.drawn = '';
      if (item.queued !== item.pose) {
        item.queued = item.pose;
        worker.postMessage(item.pose);
      } else item.queued = undefined;
      return;
    }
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
        current.switched !== target.switched ||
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
    paint,
    dispose,
    get failed() {
      return stopped;
    },
  };
}
