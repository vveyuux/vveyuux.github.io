import { clamp, mix, smooth } from './camera';

export type Disk = 'Projects' | 'Experience' | 'Arcade';

export function moveDisk(
  source: HTMLElement,
  drive: HTMLElement,
  slot: { x: number; y: number },
  unit: number,
  eject: boolean,
) {
  const rect = source.getBoundingClientRect();
  const disk = source.cloneNode(true) as HTMLElement;
  const driveWidth = parseFloat(drive.style.width) * 0.9;
  const theta = new DOMMatrix(drive.style.transform);
  const angle = Math.atan2(theta.b, theta.a);
  const dx = slot.x - rect.left - rect.width / 2;
  const dy = slot.y - rect.bottom;
  const scale = driveWidth / rect.width;
  const depth = driveWidth * 0.22;
  const edgeHeight = clamp(unit * 0.019, 3, 7);
  Object.assign(disk.style, {
    position: 'fixed',
    top: rect.top + 'px',
    left: rect.left + 'px',
    width: rect.width + 'px',
    height: rect.height + 'px',
    pointerEvents: 'none',
    animation: 'none',
    transition: 'none',
    zIndex: '20',
    transformOrigin: '50% 100%',
    filter: getComputedStyle(source.parentElement!).filter,
  });
  disk.classList.remove('mounted');
  delete disk.dataset.transit;
  disk.querySelector('.eject')?.remove();
  disk.inert = true;
  disk.setAttribute('aria-hidden', 'true');
  document.body.append(disk);
  const face = disk.querySelector<HTMLElement>('.disk')!;
  const initial = getComputedStyle(eject ? face : source.querySelector('.disk')!);
  const lip = document.createElement('span');
  lip.className = 'disk-edge';
  disk.append(lip);
  const duration = eject ? 780 : 980;
  const options = { duration, direction: eject ? 'reverse' : 'normal', fill: 'both' } as const;
  const path: Keyframe[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const fly = smooth(t / 0.68);
    const feed = smooth((t - 0.68) / 0.32);
    const arc = Math.sin(fly * Math.PI);
    const travel = depth * (1 - feed);
    const width = mix(1, scale, fly) + arc * 0.12;
    const height = mix(1, depth / rect.height, fly) + arc * 0.13;
    const x = dx * fly - Math.sin(angle) * travel * fly;
    const y = dy * fly + Math.cos(angle) * travel * fly - arc * unit * 0.39;
    path.push({
      offset: t,
      transform:
        'translate(' +
        x +
        'px,' +
        y +
        'px) rotate(' +
        (angle * fly - arc * 0.139) +
        'rad) scale(' +
        width +
        ',' +
        height +
        ')',
    });
  }
  const motion = disk.animate(path, options);
  const surface = face.animate(
    [
      { transform: initial.transform, boxShadow: initial.boxShadow, offset: 0 },
      { transform: 'translateY(3%) rotateX(11deg)', offset: 0.31 },
      { transform: 'translateY(5%)', boxShadow: 'none', offset: 0.68 },
      { transform: 'translateY(5%)', boxShadow: 'none' },
    ],
    options,
  );
  const mask = face.animate(
    path.map(({ offset }) => ({
      offset,
      clipPath: 'inset(' + 100 * smooth((Number(offset) - 0.68) / 0.32) + '% -20% -30% -20%)',
    })),
    options,
  );
  const edge = lip.animate(
    [{ opacity: 0, offset: 0 }, { opacity: 0, offset: 0.36 }, { opacity: 1, offset: 0.66 }, { opacity: 1 }],
    options,
  );
  lip.style.height = (edgeHeight * rect.height) / depth + 'px';
  return {
    finished: motion.finished.catch(() => {}),
    remove() {
      for (const animation of [motion, surface, mask, edge]) animation.cancel();
      disk.remove();
    },
  };
}
