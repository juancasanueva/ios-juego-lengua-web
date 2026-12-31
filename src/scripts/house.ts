import { dice } from '../data/dice.ts';
import { outfits } from '../data/outfits.ts';
import { play } from './sound.ts';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The press: three dice that suggest a story.
const story = document.querySelector<HTMLElement>('[data-story]')!;
const cubes = [...document.querySelectorAll<HTMLElement>('.die')];
const faces = [1, 4, 1];
let turns = 0;
document.querySelector('[data-roll]')!.addEventListener('click', () => {
  turns++;
  faces.forEach((face, i) => {
    faces[i] = (face + 1 + Math.floor(Math.random() * (dice[i].faces.length - 1))) % dice[i].faces.length;
    cubes[i].style.setProperty('--turn', String(turns));
    setTimeout(() => { cubes[i].querySelector('b')!.textContent = dice[i].faces[faces[i]]; }, still ? 0 : 260 + i * 90);
  });
  play('page');
  const [who, where, what] = faces.map((face, i) => dice[i].faces[face]);
  setTimeout(() => { story.textContent = `${who[0].toUpperCase()}${who.slice(1)}, ${where}, y ${what}.`; }, still ? 0 : 520);
});

// The wardrobe: whatever Eñe wears here, he also wears in the 3D world.
const wardrobe = document.querySelector<HTMLElement>('.wardrobe')!;
const choices = [...wardrobe.querySelectorAll<HTMLButtonElement>('[data-outfit]')];
const looks = [...wardrobe.querySelectorAll<HTMLElement>('[data-look]')];
choices.forEach((choice) => choice.addEventListener('click', () => {
  const outfit = outfits.find((o) => o.id === choice.dataset.outfit)!;
  choices.forEach((c) => c.setAttribute('aria-pressed', String(c === choice)));
  looks.forEach((look) => { look.hidden = look.dataset.look !== outfit.id; });
  wardrobe.querySelector('[data-name]')!.textContent = outfit.name;
  wardrobe.querySelector('[data-author]')!.textContent = outfit.author;
  wardrobe.querySelector('[data-fact]')!.textContent = outfit.fact;
  play('place');
  dispatchEvent(new CustomEvent('outfit', { detail: outfit.id }));
}));
