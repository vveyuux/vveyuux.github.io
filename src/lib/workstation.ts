import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CanvasTexture,
  PlaneGeometry,
  DoubleSide,
  SRGBColorSpace,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  Scene,
  SphereGeometry,
  WebGLRenderer,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { sockets, jackY, jackZ, paperPoint, writeNote } from './case';

const cream = 0xe4dac4;

function shell() {
  const parts: BufferGeometry[] = [];
  const model = new Group();
  const plastic = new MeshStandardMaterial({ vertexColors: true, roughness: 0.69 });
  const shade = new Color();
  function part(geometry: BufferGeometry, color: number, x: number, y: number, z: number) {
    const buffer = geometry.index ? geometry.toNonIndexed() : geometry;
    buffer.translate(x, y, z);
    shade.setHex(color);
    const n = buffer.getAttribute('position').count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) shade.toArray(colors, i * 3);
    buffer.setAttribute('color', new Float32BufferAttribute(colors, 3));
    parts.push(buffer);
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, r = 0) {
    part(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new BoxGeometry(w, h, d), color, x, y, z);
  }

  box(0, 0.035, -0.086, 0.972, 1.14, 0.77, cream, 0.043);
  box(0, 0.033, 0.302, 0.959, 1.127, 0.042, 0x948979, 0.02);
  box(0, 0.035, 0.367, 1, 1.17, 0.115, cream, 0.032);
  box(0, -0.545, -0.015, 0.88, 0.068, 0.815, 0x736e64, 0.02);
  box(0, -0.592, -0.012, 0.92, 0.081, 0.866, 0xbab19b, 0.019);
  for (const x of [-0.36, 0.36])
    for (const z of [-0.297, 0.285]) box(x, -0.641, z, 0.086, 0.025, 0.125, 0x4e4b44, 0.009);

  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      box(side * 0.486, -0.419 + i * 0.018, -0.212, 0.003, 0.008, 0.307, 0x6b655a);
      box(side * 0.486, -0.414 + i * 0.018, -0.212, 0.003, 0.003, 0.307, 0xfff7dd);
    }
    for (let i = 0; i < 10; i++)
      box(side * (0.254 + 0.018 * i), 0.605, -0.193, 0.008, 0.002, 0.328, 0x918676);
    box(side * 0.397, -0.454, -0.472, 0.036, 0.036, 0.008, 0x8e8779, 0.004);
    box(side * 0.397, 0.47, -0.472, 0.036, 0.036, 0.008, 0x8e8779, 0.004);
  }
  box(0, 0.53, -0.446, 0.68, 0.17, 0.1, 0xddd3bb, 0.027);
  box(0, 0.53, -0.498, 0.54, 0.064, 0.015, 0x847d70, 0.007);
  box(0, 0.52, -0.506, 0.49, 0.043, 0.008, 0x5b5549, 0.004);
  box(0, -0.315, -0.469, 0.67, 0.205, 0.049, 0xaaa18c, 0.018);
  for (let i = 0; i < 4; i++) {
    box(i * 0.132 - 0.191, -0.331, -0.495, 0.093, 0.056, 0.01, 0x484642, 0.005);
    box(i * 0.132 - 0.191, -0.331, -0.501, 0.08, 0.038, 0.01, 0x1b2120, 0.004);
  }
  for (let i = 0; i < 28; i++) box(-0.35 + i * 0.026, 0.192, -0.471, 0.013, 0.22, 0.003, 0x777468);

  box(0.179, -0.334, 0.425, 0.436, 0.082, 0.02, 0xc0b49f, 0.009);
  box(0.179, -0.337, 0.437, 0.406, 0.025, 0.008, 0x33302b, 0.004);

  box(0.344, -0.39, 0.431, 0.062, 0.029, 0.018, 0x7e796b, 0.006);
  box(0.344, -0.386, 0.442, 0.056, 0.024, 0.013, 0xf7edd7, 0.005);
  box(-0.357, -0.342, 0.426, 0.091, 0.09, 0.018, 0xa79580, 0.008);
  const rocker = new Mesh(
    new RoundedBoxGeometry(0.079, 0.078, 0.038, 2, 0.008),
    new MeshStandardMaterial({ color: 0xe36732 }),
  );
  rocker.position.set(-0.357, -0.339, 0.442);
  const mark = new Mesh(new BoxGeometry(0.01, 0.029, 0.003), new MeshBasicMaterial({ color: 0xfff1cf }));
  mark.position.set(0, 0.006, 0.019);
  rocker.add(mark);
  model.add(rocker);
  for (let i = 0; i < 7; i++) box(-0.252 + i * 0.021, -0.344, 0.425, 0.009, 0.063, 0.004, 0x655e50, 0.002);
  box(-0.042, jackY, 0.425, 0.667, 0.096, 0.008, 0xd8cdb7, 0.006);
  box(-0.042, jackY + 0.046, 0.428, 0.659, 0.004, 0.004, 0xb9ad94);
  box(-0.042, jackY - 0.046, 0.428, 0.659, 0.004, 0.004, 0xfff5dd);
  for (const x of sockets) {
    box(x, jackY - 0.003, jackZ, 0.14, 0.065, 0.007, 0xfff1d4, 0.004);
    box(x, jackY + 0.001, jackZ + 0.003, 0.136, 0.062, 0.008, 0x9b8d77, 0.005);
    box(x, jackY, jackZ + 0.006, 0.119, 0.047, 0.007, 0x3e3d37, 0.004);
    box(x, jackY + 0.002, jackZ + 0.01, 0.104, 0.035, 0.003, 0x191c1c);
    box(x, jackY - 0.009, jackZ + 0.012, 0.091, 0.009, 0.002, 0x948976);
    for (const d of [-0.029, -0.01, 0.01, 0.029])
      box(x + d, jackY - 0.004, jackZ + 0.013, 0.008, 0.004, 0.002, 0xd4b376);
  }
  const merged = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  model.add(new Mesh(merged, plastic));
  model.add(bezel());
  const black = new MeshBasicMaterial({ color: 0x161c1c });
  const crt = new Mesh(new RoundedBoxGeometry(0.742, 0.575, 0.028, 3, 0.014), black);
  crt.position.set(0, 0.162, 0.448);
  model.add(crt);
  const led = new Mesh(new SphereGeometry(0.012, 12, 8), new MeshBasicMaterial());
  led.position.set(0.391, -0.469, 0.425);
  model.add(led);
  return { model, led, rocker };
}

function plug(tag: number) {
  const head = new Group();
  function layer(w: number, h: number, d: number, y: number, z: number, color: number, r: number) {
    const mesh = new Mesh(
      new RoundedBoxGeometry(w, h, d, 1, r),
      new MeshStandardMaterial({ color, roughness: 0.57 }),
    );
    mesh.position.set(0, y, z);
    head.add(mesh);
    return mesh;
  }
  const metal = new Group();
  metal.position.z = 0.023;
  function blade(w: number, h: number, d: number, x: number, y: number, z: number, color: number) {
    const mesh = layer(w, h, d, y, z, color, 0.002);
    mesh.position.x = x;
    metal.add(mesh);
  }
  blade(0.095, 0.033, 0.078, 0, 0, -0.038, 0xbdbdb5);
  blade(0.095, 0.002, 0.005, 0, 0.017, -0.076, 0xf9f5df);
  for (const x of [-0.021, 0.021]) blade(0.014, 0.002, 0.018, x, 0.017, -0.047, 0x484944);
  head.add(metal);
  layer(0.121, 0.052, 0.081, 0, 0.062, 0xeee4cb, 0.009);
  layer(0.122, 0.054, 0.011, 0, 0.046, tag, 0.004);
  layer(0.051, 0.031, 0.027, -0.002, 0.11, 0xbead8f, 0.006);
  for (let i = 0; i < 3; i++)
    layer(0.044 - i * 0.006, 0.034 - i * 0.003, 0.008, -0.004, 0.119 + i * 0.009, 0xe6d8b9, 0.003);
  head.position.z = -0.062;
  return { head, metal };
}

function memo() {
  const sheet = new OffscreenCanvas(384, 384);
  writeNote(sheet);
  const map = new CanvasTexture(sheet);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const page = new PlaneGeometry(1, 1, 12, 18);
  const shadow = new PlaneGeometry(1, 1, 12, 18);
  const uv = page.attributes.uv;
  const colors: number[] = [];
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = 1 - uv.getY(i);
    const [x, y, z] = paperPoint(u, v);
    page.attributes.position.setXYZ(i, x, y, z);
    shadow.attributes.position.setXYZ(i, 0.487, y - 0.003 - 0.016 * v * v, z - 0.009 * v);
    colors.push(0.105, 0.078, 0.036);
  }
  page.computeVertexNormals();
  shadow.setAttribute('color', new Float32BufferAttribute(colors, 3));
  const paper = new Mesh(
    page,
    new MeshStandardMaterial({ map, transparent: true, side: DoubleSide, roughness: 1 }),
  );
  const shade = new Mesh(shadow, new MeshBasicMaterial({ vertexColors: true, transparent: true }));
  shade.renderOrder = 1;
  paper.renderOrder = 2;
  return { paper, shade };
}

function bezel() {
  const rings = [
    [0.911, 0.748, 0.045, 0.425, 0xeee4ce],
    [0.891, 0.728, 0.039, 0.437, 0xefe6d2],
    [0.869, 0.707, 0.032, 0.508, 0xe4dac6],
    [0.848, 0.686, 0.027, 0.52, 0xf1e9d6],
    [0.834, 0.672, 0.026, 0.519, 0xeddfc5],
    [0.819, 0.657, 0.024, 0.514, 0xaa9d87],
    [0.77, 0.608, 0.031, 0.462, 0x918775],
    [0.762, 0.6, 0.035, 0.454, 0x615d53],
    [0.755, 0.593, 0.036, 0.456, 0x51514c],
    [0.739, 0.577, 0.037, 0.467, 0x363936],
    [0.72, 0.558, 0.037, 0.468, 0x13191b],
    [0.694, 0.533, 0.04, 0.46, 0x121819],
  ];
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const count = 36;
  rings.forEach(([w, h, r, z, color], i) => {
    for (let j = 0; j < count; j++) {
      const corner = Math.floor(j / 9);
      const a = ((corner + (j % 9) / 8) * Math.PI) / 2;
      const x = (w / 2 - r) * (corner === 0 || corner === 3 ? 1 : -1) + Math.cos(a) * r;
      const y = (h / 2 - r) * (corner < 2 ? 1 : -1) + Math.sin(a) * r;
      positions.push(x, y + 0.162, z);
      const tint = new Color(color);
      if (i === 6 || i === 5) tint.multiplyScalar(1 - y * 1.22 - x * 0.22);
      colors.push(tint.r, tint.g, tint.b);
      if (i) {
        const b = i * count + j,
          c = i * count + ((j + 1) % count);
        indices.push(b - count, c - count, b, b, c - count, c);
      }
    }
  });
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new Mesh(geo, new MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }));
}

function makeDuck() {
  const duck = new Group();
  duck.position.set(-0.224, 0.616, 0.11);
  const lemon = new MeshStandardMaterial({ color: 0xffbd15, roughness: 0.42 });
  const gold = new MeshStandardMaterial({ color: 0xffcc2c, roughness: 0.4 });
  const orange = new MeshStandardMaterial({ color: 0xf36916, roughness: 0.55 });
  const black = new MeshStandardMaterial({ color: 0x211f18, roughness: 0.23 });
  function oval(x: number, y: number, z: number, w: number, h: number, d: number, material: Material) {
    const mesh = new Mesh(new SphereGeometry(1, 28, 18), material);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    duck.add(mesh);
    return mesh;
  }
  oval(0, 0.079, -0.02, 0.12, 0.085, 0.16, lemon);
  oval(0, 0.109, -0.14, 0.073, 0.045, 0.086, lemon).rotation.x = 0.6;
  oval(0, 0.201, 0.052, 0.103, 0.1, 0.1, gold);
  oval(0, 0.18, 0.153, 0.074, 0.023, 0.055, orange);
  oval(0, 0.164, 0.147, 0.061, 0.015, 0.046, orange);
  for (const side of [-1, 1]) {
    oval(0.061 * side, 0.217, 0.126, 0.012, 0.014, 0.011, black);
    oval(0.104 * side, 0.091, -0.034, 0.032, 0.044, 0.085, gold).rotation.x = 0.25;
  }
  return duck;
}

export type Orientation = {
  pitch: number;
  yaw: number;
  on: boolean;
  switched: boolean;
  closeUp: boolean;
  paper: number;
};
export type Pose = Omit<Orientation, 'closeUp'> & { x: number; y: number; sx: number; sy: number };

function illuminate(scene: Scene) {
  const key = new DirectionalLight(0xfffaf1, 1.92);
  key.position.set(-3, 5, 4);
  const rim = new DirectionalLight(0xfff7e5, 0.8);
  rim.position.set(2, 3, -4);
  scene.add(key, rim, new HemisphereLight(0xfffdf9, 0xe0d8cc, 1.89));
}

export type Part = 'keyboard' | 'mouse' | 'duck' | 'paper';
export type PartPose = { part: Part; pitch: number; yaw: number; depth: number };
export function createParts(onLost: () => void) {
  const canvas = new OffscreenCanvas(192, 192);
  canvas.addEventListener('webglcontextlost', onLost);
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  camera.position.z = 8;
  const holder = new Group();
  const bird = makeDuck();
  bird.position.set(0, -0.162, 0);
  const { paper } = memo();
  const origin = paperPoint(0.5, 0.5);
  paper.position.set(-origin[0], -origin[1], -origin[2]);
  const plugs = { keyboard: plug(0x429f99), mouse: plug(0xe87936) };
  scene.add(holder);
  illuminate(scene);
  return ({ part, pitch, yaw, depth }: PartPose) => {
    holder.clear();
    if (part === 'duck') {
      holder.add(bird);
      bird.rotation.set(depth * 0.52, 0.68 - yaw * 0.28, depth * 0.24);
      bird.scale.set(1 - depth * 0.23, 1 + depth * 0.45, 1 - depth * 0.23);
    } else if (part === 'paper') {
      holder.add(paper);
    } else {
      const { head, metal } = plugs[part];
      metal.scale.z = 1 - 0.85 * depth;
      holder.add(head);
    }
    holder.rotation.set(pitch, yaw, 0, 'XYZ');
    camera.zoom = 2 / (part === 'duck' ? 0.468 : part === 'paper' ? 0.74 : 0.36);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    return canvas.transferToImageBitmap();
  };
}
export function createWorkstation(canvas: OffscreenCanvas) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!context) return null;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  camera.position.z = 8;
  const { model, led, rocker } = shell();
  const { paper, shade } = memo();
  model.add(paper, shade);
  scene.add(model);
  illuminate(scene);
  let width = 0,
    height = 0;
  function resize(w: number, h: number) {
    if (w === width && h === height) return;
    width = w;
    height = h;
    renderer.setSize(w, h, false);
  }
  function render(p: Pose) {
    model.rotation.set(p.pitch, p.yaw, 0, 'XYZ');
    paper.visible = shade.visible = p.paper > 0;
    paper.material.opacity = p.paper;
    shade.material.opacity = p.paper * 0.28;
    rocker.rotation.x = p.switched ? -0.23 : 0.26;
    rocker.material.color.setHex(p.switched ? 0xe36732 : 0x833a24);
    led.material.color.setHex(p.on ? 0x9cff63 : 0x4f4738);
    camera.left = -p.x / p.sx;
    camera.right = (width - p.x) / p.sx;
    camera.top = p.y / p.sy;
    camera.bottom = (p.y - height) / p.sy;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  return { resize, render };
}
