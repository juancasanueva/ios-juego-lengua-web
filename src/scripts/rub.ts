import { play } from './sound.ts';

/** The final battle splashes your screen: rub the ink away to see what is under it. */
const panel = document.querySelector<HTMLElement>('.rub')!;
const canvas = panel.querySelector('canvas')!;
const context = canvas.getContext('2d', { willReadFrequently: true })!;
let last: { x: number; y: number } | undefined;
let strokes = 0;
let done = false;

function splat(x: number, y: number, radius: number, seed: number) {
  context.beginPath();
  const points = 64;
  for (let i = 0; i <= points; i++) {
    const a = (i / points) * Math.PI * 2;
    const r = radius * (1 + 0.2 * Math.sin(a * 5 + seed) + 0.12 * Math.sin(a * 9 + seed * 2.3));
    context.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  context.fill();
}

function flood() {
  if (done) return;
  const { width, height } = canvas.getBoundingClientRect();
  if (!width) return;
  canvas.width = width;
  canvas.height = height;
  context.globalCompositeOperation = 'source-over';
  context.fillStyle = '#0c0c1f';
  // Overlapping stains whose centres keep far enough from the edge to show their ragged outline.
  const radius = Math.max(height / 5.2, 52);
  const margin = radius * 1.34;
  const columns = Math.ceil((width - margin * 2) / radius), rows = Math.ceil((height - margin * 2) / radius);
  let seed = 1;
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= columns; c++) splat(margin + (c / columns) * (width - margin * 2), margin + (r / rows) * (height - margin * 2), radius, seed++);
  context.fillStyle = '#ffcf4a';
  context.font = '34px "Bagel Fat One"';
  context.textAlign = 'center';
  context.fillText('¡Frota la tinta!', width / 2, height / 2 + 12);
}

function clean() {
  if (done) return;
  done = true;
  panel.classList.add('is-clean');
  play('win');
  dispatchEvent(new CustomEvent('island-won', { detail: { stop: 11 } }));
}

function measure() {
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  let ink = 0, total = 0;
  for (let i = 3; i < data.length; i += 4 * 97) { total++; if (data[i] > 40) ink++; }
  if (ink / total < 0.42) clean();
}

canvas.addEventListener('pointermove', (event) => {
  if (done || (event.pointerType !== 'mouse' && !event.buttons)) return;
  const box = canvas.getBoundingClientRect();
  const at = { x: event.clientX - box.left, y: event.clientY - box.top };
  context.globalCompositeOperation = 'destination-out';
  context.lineWidth = 78;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(last?.x ?? at.x, last?.y ?? at.y);
  context.lineTo(at.x, at.y + 0.1);
  context.stroke();
  last = at;
  if (++strokes % 40 === 1) play('ink', 0.4);
  if (strokes % 8 === 0) measure();
});
for (const type of ['pointerleave', 'pointerup', 'pointercancel']) canvas.addEventListener(type, () => { last = undefined; });
// Keyboard and screen reader users never meet the ink.
panel.addEventListener('focusin', clean);
new ResizeObserver(flood).observe(canvas);
