import { createWorkstation, createParts, type PartPose, type Orientation } from './workstation';

const canvas = new OffscreenCanvas(1, 1);
async function prepare() {
  try {
    const type = await new FontFace('Caveat', 'url(/assets/fonts/caveat.woff2)', { weight: '600' }).load();
    (self as unknown as { fonts: FontFaceSet }).fonts.add(type);
  } catch {}
  return createWorkstation(canvas);
}

function stop() {
  postMessage(null);
  close();
}

const prepared = prepare().catch(() => null);
canvas.addEventListener('webglcontextlost', stop);
let parts: ReturnType<typeof createParts> | undefined;
self.onmessage = async ({ data }: MessageEvent<Orientation | PartPose>) => {
  const machine = await prepared;
  if (!machine) return stop();
  if ('part' in data) {
    parts ??= createParts(stop);
    const image = parts(data);
    postMessage({ image, part: data.part }, { transfer: [image] });
    return;
  }
  const unit = data.closeUp ? 896 : 384;
  machine.resize(1.5 * unit, 2.25 * unit);
  machine.render({ ...data, x: 0.75 * unit, y: 1.25 * unit, sx: unit, sy: unit });
  const image = canvas.transferToImageBitmap();
  postMessage({ image, orientation: data }, { transfer: [image] });
};
