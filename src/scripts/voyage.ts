import { smooth, voyageAt } from './world/path.ts';
import type { RGB, World } from './world/world.ts';

const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const mix = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => v + (b[i] - v) * t) as RGB;
const css = (c: RGB) => `rgb(${c.map(Math.round).join(' ')})`;

const root = document.documentElement;
const voyage = document.querySelector<HTMLElement>('#viaje')!;
const canvas = document.querySelector<HTMLCanvasElement>('#mundo')!;
const sky = document.querySelector<HTMLElement>('.sky')!;
const stops = [...voyage.querySelectorAll<HTMLElement>('[data-stop]')];
const routeLinks = [...document.querySelectorAll<HTMLAnchorElement>('.route a')];
const words = [...document.querySelectorAll<HTMLElement>('[data-blot]')];
const skies = stops.map(({ dataset }) => ({ top: rgb(dataset.top!), bottom: rgb(dataset.bottom!), dark: dataset.text === 'light' ? 1 : 0 }));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

let tops: number[] = [], end = 0;
let rooms: [number, number][] = [];
let world: World | undefined;
let painted = '';
const won = new Set<number>();

function measure() {
  const offset = (el: HTMLElement) => el.getBoundingClientRect().top + scrollY;
  tops = stops.map(offset);
  end = offset(voyage) + voyage.offsetHeight;
  // Text taller than the screen (a phone on its side) is read to the end before it sticks.
  stops.forEach((stop) => {
    const pin = stop.querySelector<HTMLElement>('.stop__pin')!;
    pin.style.top = `${Math.min(innerHeight - pin.offsetHeight, 0)}px`;
  });
  // Between the header and the text there is a strip for the island (only used on phones).
  rooms = stops.map((stop) => [64 / innerHeight, stop.querySelector<HTMLElement>('.panel, .hero__copy')!.offsetTop / innerHeight]);
  world?.resize(rooms);
}

/** Islands regain their colour when their game is won or, for those who only read, halfway through. */
function restoreBehind(stop: number, hold: number) {
  for (let i = 2; i < Math.min(stop + 1, 11); i++) if (i < stop || hold > 0.5) world?.restore(i - 1);
  if (stop === 11 && document.querySelector('.rub.is-clean')) world?.restore(10);
}

let previous = performance.now();
function frame(now: number) {
  const delta = (now - previous) / 1000;
  previous = now;
  requestAnimationFrame(frame);
  const y = scrollY;
  const { stop, travel, hold } = voyageAt(y, innerHeight, tops, end);

  const inVoyage = y < end - innerHeight * 0.35;
  root.classList.toggle('in-voyage', inVoyage && y > innerHeight * 0.5);
  if (y > end) return;

  const next = Math.min(stop + 1, skies.length - 1);
  const blend = smooth(travel);
  // The story starts under the hero's blue sky and darkens as the Borrón rises.
  const top = mix(skies[stop].top, skies[next].top, blend);
  const bottom = mix(skies[stop].bottom, skies[next].bottom, blend);
  const paint = `${css(top)},${css(bottom)}`;
  if (paint !== painted) {
    sky.style.background = `linear-gradient(${paint})`;
    painted = paint;
  }
  const here = travel > 0.5 ? next : stop;
  routeLinks.forEach((link) => {
    const current = Number(link.dataset.to) === here;
    if (current) link.setAttribute('aria-current', 'step'); else link.removeAttribute('aria-current');
  });
  words.forEach((word) => word.classList.toggle('is-blotted', stop > 1 || (stop === 1 && hold > Number(word.dataset.blot))));

  restoreBehind(stop, hold);
  const position = still ? Math.round(stop + travel) : stop + travel;
  world?.render({ position, hold, skyTop: top, skyBottom: bottom, dark: skies[stop].dark + (skies[next].dark - skies[stop].dark) * blend }, delta);
}

addEventListener('island-won', (event) => {
  const { stop } = (event as CustomEvent<{ stop: number }>).detail;
  world?.restore(stop - 1, true);
  if (stop > 10) return;
  won.add(stop);
  document.querySelector('.stars b')!.textContent = String(won.size);
  document.querySelector('.stars')!.setAttribute('aria-label', `${won.size} de 9 islas ganadas`);
  document.querySelector(`.route a[data-to="${stop}"]`)?.classList.add('is-won');
  document.querySelector('[data-tally]')!.textContent =
    won.size === 9 ? 'Has ganado las nueve islas. Eñe está impresionado.' : `Has ganado ${won.size} de las 9 islas. En el juego te esperan todas enteras.`;
});
addEventListener('outfit', (event) => world?.wear((event as CustomEvent<string | null>).detail));

new ResizeObserver(measure).observe(document.body);
addEventListener('resize', measure);
document.fonts.ready.then(measure);
measure();
requestAnimationFrame(frame);

async function openWorld() {
  const { World } = await import('./world/world.ts');
  const candidate = new World(canvas, still);
  await candidate.load();
  world = candidate;
  world.resize(rooms);
  root.classList.add('has-world');
}
openWorld().catch((error) => {
  // Without WebGL the page keeps the rendered pictures of every island.
  console.warn('The 3D archipelago is not available', error);
  root.classList.add('no-world');
});
