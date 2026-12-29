export const sockets = [-0.267, -0.042, 0.183];
export const jackY = -0.466;
export const jackZ = 0.428;
export const restingYaw = -0.43;
export const restingPitch = 0.18;

export function paperPoint(u: number, v: number) {
  const curl = Math.pow(Math.max(0, (v - 0.22) / 0.78), 2);
  return [
    0.489 + curl * (0.021 + 0.017 * u * u),
    0.418 - 0.427 * v + 0.025 * (u - 0.5) + 0.011 * curl * u,
    0.193 - 0.477 * u - 0.022 * v,
  ] as const;
}

export function writeNote(sheet: OffscreenCanvas | HTMLCanvasElement) {
  sheet.width = sheet.height = 384;
  const pen = sheet.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!pen) return;
  const tone = pen.createLinearGradient(4, 0, 40, 380);
  tone.addColorStop(0, '#ffdf7e');
  tone.addColorStop(0.155, '#ffec94');
  tone.addColorStop(0.162, '#fff3a1');
  tone.addColorStop(0.75, '#ffef94');
  tone.addColorStop(1, '#ffdf79');
  pen.fillStyle = tone;
  pen.fillRect(0, 0, 384, 384);
  pen.fillStyle = '#413727';
  pen.font = '600 79px Caveat, cursive';
  pen.textAlign = 'center';
  ['Always', 'trying new', 'things!'].forEach((text, i) => pen.fillText(text, 192, 101 + 84 * i, 334));
  pen.strokeStyle = '#c35831';
  pen.lineWidth = 6;
  pen.lineCap = 'round';
  pen.beginPath();
  pen.moveTo(103, 311);
  pen.quadraticCurveTo(170, 285, 288, 294);
  pen.moveTo(147, 326);
  pen.quadraticCurveTo(207, 309, 271, 310);
  pen.stroke();
}
