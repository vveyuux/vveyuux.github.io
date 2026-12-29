import type { Pose } from './workstation';

export const tube = { width: 0.7, height: 0.54, z: 0.461, y: 0.162 };

export function project(p: Pose, x: number, y: number, z: number) {
  const cy = Math.cos(p.yaw),
    sy = Math.sin(p.yaw);
  return {
    x: p.x + p.sx * (cy * x + sy * z),
    y: p.y - p.sy * (Math.cos(p.pitch) * y + Math.sin(p.pitch) * (sy * x - cy * z)),
  };
}

export function glassMatrix(p: Pose, w: number, h: number) {
  const { x, y } = project(p, -tube.width / 2, tube.y + tube.height / 2, tube.z);
  const a = (p.sx * tube.width * Math.cos(p.yaw)) / w;
  const b = (-p.sy * tube.width * Math.sin(p.yaw) * Math.sin(p.pitch)) / w;
  const d = (p.sy * tube.height * Math.cos(p.pitch)) / h;
  return 'matrix(' + [a, b, 0, d, x, y].join(',') + ')';
}

export const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v));
export const mix = (from: number, to: number, t: number) => from + (to - from) * t;
export function smooth(v: number) {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
}

export class Spring {
  target = 0;
  velocity = 0;
  value = 0;
  constructor(
    private stiffness = 240,
    private friction = 24,
  ) {}
  reset(value = 0) {
    this.value = this.target = value;
    this.velocity = 0;
  }
  tick(seconds: number) {
    for (let time = seconds; time > 0; time -= 1 / 120) {
      const dt = Math.min(1 / 120, time);
      this.velocity += ((this.target - this.value) * this.stiffness - this.velocity * this.friction) * dt;
      this.value += this.velocity * dt;
    }
    if (Math.abs(this.target - this.value) < 0.0002 && Math.abs(this.velocity) < 0.003)
      this.reset(this.target);
    return this.value;
  }
  get moving() {
    return this.value !== this.target || this.velocity !== 0;
  }
}

export function caseMask(p: Pose) {
  const corners = [-1, 1]
    .flatMap((side) => [
      ...[-0.54, 0.61].flatMap((y) => [-0.47, 0.425].map((z) => project(p, side * 0.486, y, z))),
      ...[-0.445, 0.421].map((z) => project(p, side * 0.46, -0.632, z)),
    ])
    .sort((a, b) => a.x - b.x || a.y - b.y);
  function hull(points: typeof corners) {
    const line: typeof corners = [];
    for (const v of points) {
      while (line.length > 1) {
        const a = line[line.length - 2],
          b = line[line.length - 1];
        if ((b.x - a.x) * (v.y - a.y) > (b.y - a.y) * (v.x - a.x)) break;
        line.pop();
      }
      line.push(v);
    }
    line.pop();
    return line;
  }
  const face = [...hull(corners), ...hull(corners.reverse())].map((v) => v.x + 'px ' + v.y + 'px');
  return 'polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,' + face.join(',') + ',' + face[0] + ')';
}
