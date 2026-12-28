import { createWorkstation, type Orientation } from './workstation';

const canvas = new OffscreenCanvas(1, 1);
const machine = createWorkstation(canvas);

function stop() {
  postMessage(null);
  close();
}

if (!machine) stop();
else {
  canvas.addEventListener('webglcontextlost', stop);
  self.onmessage = ({ data }: MessageEvent<Orientation>) => {
    const unit = data.closeUp ? 896 : 384;
    machine.resize(1.5 * unit, 2.25 * unit);
    machine.render({ ...data, x: 0.75 * unit, y: 1.25 * unit, sx: unit, sy: unit });
    const image = canvas.transferToImageBitmap();
    postMessage({ image, orientation: data }, { transfer: [image] });
  };
}
