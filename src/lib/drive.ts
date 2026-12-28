export type Disk = 'Projects' | 'Experience' | 'Arcade';

export function moveDisk(source: HTMLElement, slot: { x: number; y: number }, unit: number, eject: boolean) {
  const rect = source.getBoundingClientRect();
  const disk = source.cloneNode(true) as HTMLElement;
  const dx = slot.x - rect.left - rect.width / 2,
    dy = slot.y - rect.top - rect.height / 2;
  const scale = (unit * 0.37) / rect.width;
  const pose = (x: number, y: number, angle: number, w: number, h: number) =>
    'translate(' + x + 'px,' + y + 'px) rotate(' + angle + 'deg) scale(' + w + ',' + h + ')';
  Object.assign(disk.style, {
    position: 'fixed',
    top: rect.top + 'px',
    left: rect.left + 'px',
    width: rect.width + 'px',
    height: rect.height + 'px',
    pointerEvents: 'none',
    animation: 'none',
    zIndex: '20',
    perspective: '800px',
  });
  disk.inert = true;
  disk.classList.remove('mounted');
  disk.setAttribute('aria-hidden', 'true');
  document.body.append(disk);
  const target = disk.querySelector<HTMLElement>('.disk')!;
  const duration = eject ? 610 : 820;
  const direction = eject ? 'reverse' : 'normal';
  const options = { duration, direction, fill: 'both', easing: 'cubic-bezier(.32,.08,.36,.92)' } as const;
  const motion = disk.animate(
    [
      { transform: 'none' },
      { transform: pose(dx * 0.22, dy * 0.38 - unit * 0.36, -11, 1.1, 1.1), offset: 0.28 },
      { transform: pose(dx - unit * 0.055, dy + unit * 0.16, 5, scale * 1.05, scale * 1.05), offset: 0.7 },
      { transform: pose(dx, dy + unit * 0.049, 3.5, scale, scale), offset: 0.84 },
      { transform: pose(dx, dy - unit * 0.034, 3.5, scale, scale) },
    ],
    options,
  );
  const face = target.animate(
    [
      { transform: getComputedStyle(eject ? target : source.querySelector('.disk')!).transform },
      { transform: 'rotateX(5deg)', offset: 0.23 },
      { transform: 'rotateX(65deg)', clipPath: 'inset(0% 0 0 0)', offset: 0.7 },
      { transform: 'rotateX(74deg)', clipPath: 'inset(0% 0 0 0)', offset: 0.84 },
      { transform: 'rotateX(75deg)', clipPath: 'inset(100% 0 0 0)' },
    ],
    options,
  );
  return {
    finished: motion.finished.catch(() => {}),
    remove() {
      motion.cancel();
      face.cancel();
      disk.remove();
    },
  };
}
