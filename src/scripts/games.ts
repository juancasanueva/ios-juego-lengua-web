import { challenges } from '../data/challenges.ts';
import type { IslandId } from '../data/islands.ts';
import { play } from './sound.ts';

const all = <T extends Element = HTMLButtonElement>(root: ParentNode, selector: string) => [...root.querySelectorAll<T>(selector)];

class Round {
  private verdict: HTMLElement;
  over = false;
  constructor(readonly root: HTMLElement) { this.verdict = root.querySelector('.verdict')!; }

  private say(title: string, text: string) {
    const strong = document.createElement('strong');
    strong.textContent = title;
    this.verdict.replaceChildren(strong, ` ${text}`);
  }

  miss(text: string, target?: Element) {
    if (this.over) return;
    play('wrong');
    this.root.dataset.state = 'missed';
    this.say('¡Borrón!', text);
    target?.animate([{ translate: '0' }, { translate: '-8px' }, { translate: '7px' }, { translate: '-4px' }, { translate: '0' }], { duration: 320, easing: 'ease-out' });
  }

  win(text: string) {
    if (this.over) return;
    this.over = true;
    play('win');
    this.root.dataset.state = 'won';
    this.say('¡Eso es!', text);
    dispatchEvent(new CustomEvent('island-won', { detail: { stop: Number(this.root.dataset.stopIndex) } }));
  }
}

const games: Record<IslandId, (root: HTMLElement, round: Round) => void> = {
  thunder(root, round) {
    const { answer, written, why, hint } = challenges.thunder;
    const drums = all(root, '.drum');
    drums.forEach((drum, i) => drum.addEventListener('click', () => {
      play('drum');
      drum.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07, .86)' }, { transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' });
      if (round.over) return;
      if (i !== answer) return round.miss(hint, drum);
      play('thunder');
      drums.forEach((d, k) => { d.querySelector('span')!.textContent = written[k]; });
      drum.classList.add('is-struck');
      round.win(why);
    }));
  },

  dojo(root, round) {
    const { answer, words, why, hint } = challenges.dojo;
    const targets = all(root, '.word');
    let left = words.filter((w) => w.kind === answer).length;
    const slice = (word: HTMLButtonElement) => {
      if (round.over || word.classList.contains('is-cut')) return;
      if (word.dataset.kind !== answer) return round.miss(`«${word.dataset.word}» es ${word.dataset.kind}. ${hint}`, word);
      play('slice');
      word.classList.add('is-cut');
      word.disabled = true;
      if (--left === 0) round.win(why);
    };
    targets.forEach((word) => word.addEventListener('click', () => slice(word)));
    // Swiping through a word with the button or finger down cuts it, like in the game.
    let last: Element | null = null;
    root.querySelector('.dojo')!.addEventListener('pointermove', (event) => {
      const { buttons, clientX, clientY } = event as PointerEvent;
      if (!buttons) return;
      const word = document.elementFromPoint(clientX, clientY)?.closest<HTMLButtonElement>('.word') ?? null;
      if (word && word !== last) slice(word);
      last = word;
    });
  },

  factory(root, round) {
    const { answer, slots, result, why, hint } = challenges.factory;
    const pieces = all(root, '.piece');
    const holes = all<HTMLElement>(root, '.slot b');
    const placed: (HTMLButtonElement | undefined)[] = slots.map(() => undefined);
    pieces.forEach((piece) => piece.addEventListener('click', () => {
      if (round.over) return;
      const slot = Number(piece.dataset.slot);
      const same = placed[slot] === piece;
      placed[slot]?.setAttribute('aria-pressed', 'false');
      placed[slot] = same ? undefined : piece;
      holes[slot].textContent = same ? '' : piece.textContent;
      piece.setAttribute('aria-pressed', String(!same));
      play('place');
      if (placed.some((p) => !p)) return;
      if (placed.some((p, i) => p!.textContent !== answer[i])) return round.miss(hint, root.querySelector('.machine')!);
      root.querySelector('.machine output')!.textContent = result;
      round.win(why);
    }));
  },

  clock(root, round) {
    const { dials, why, hint } = challenges.clock;
    const state = dials.map((d) => d.start);
    all<HTMLElement>(root, '.dial').forEach((dial, i) => {
      const label = dial.querySelector<HTMLElement>('output')!;
      all(dial, 'button').forEach((button) => button.addEventListener('click', () => {
        if (round.over) return;
        const { options } = dials[i];
        const step = Number(button.dataset.step);
        state[i] = (state[i] + step + options.length) % options.length;
        label.textContent = options[state[i]];
        label.animate([{ transform: `translateX(${step * 24}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.16,1,.3,1)' });
        play('click');
      }));
    });
    root.querySelector('.safe__open')!.addEventListener('click', () => {
      if (state.every((value, i) => value === dials[i].answer)) round.win(why);
      else round.miss(hint, root.querySelector('.safe')!);
    });
  },

  bridge(root, round) {
    const { answer, why, hint } = challenges.bridge;
    all(root, '.gap').forEach((gap) => gap.addEventListener('click', () => {
      if (round.over) return;
      if (Number(gap.dataset.at) !== answer) return round.miss(hint, gap.parentElement!);
      play('slice');
      gap.classList.add('is-cut');
      round.win(why);
    }));
  },

  harbor(root, round) {
    const { answer, why, hint } = challenges.harbor;
    const hole = root.querySelector('.bottle b')!;
    all(root, '.sign').forEach((sign) => sign.addEventListener('click', () => {
      if (round.over) return;
      hole.textContent = sign.dataset.sign!;
      play('place');
      if (sign.dataset.sign === answer) round.win(why); else round.miss(hint, root.querySelector('.bottle')!);
    }));
  },

  lighthouse(root, round) {
    const { answer, why, hint } = challenges.lighthouse;
    all(root, '.clue').forEach((clue, i) => clue.addEventListener('click', () => {
      if (round.over) return;
      if (i !== answer) return round.miss(hint, clue);
      clue.classList.add('is-proof');
      round.win(why);
    }));
  },

  customs(root, round) {
    const { answer, why, hint } = challenges.customs;
    const mark = root.querySelector<HTMLElement>('.passport__stamp')!;
    all(root, '.stamp').forEach((stamp) => stamp.addEventListener('click', () => {
      if (round.over) return;
      play('stamp');
      const right = stamp.dataset.origin === answer;
      mark.textContent = stamp.dataset.origin!;
      mark.classList.toggle('is-wrong', !right);
      mark.animate([{ transform: 'rotate(-9deg) scale(2.4)', opacity: 0 }, { transform: 'rotate(-9deg) scale(1)', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' });
      if (right) round.win(why); else round.miss(hint);
    }));
  },

  theater(root, round) {
    const { answer, why, hint } = challenges.theater;
    const stage = root.querySelector<HTMLElement>('.stars-game')!;
    const lines = root.querySelector('svg')!;
    const left = all(root, '[data-left]'), right = all(root, '[data-right]');
    let chosen: { side: 'left' | 'right'; index: number } | undefined;
    let matched = 0;
    const link = (a: HTMLElement, b: HTMLElement) => {
      const box = stage.getBoundingClientRect(), from = a.getBoundingClientRect(), to = b.getBoundingClientRect();
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      const at = (value: number, size: number) => `${(value / size) * 100}%`;
      line.setAttribute('x1', at(from.right - box.left, box.width));
      line.setAttribute('y1', at(from.top + from.height / 2 - box.top, box.height));
      line.setAttribute('x2', at(to.left - box.left, box.width));
      line.setAttribute('y2', at(to.top + to.height / 2 - box.top, box.height));
      line.setAttribute('pathLength', '1');
      lines.append(line);
    };
    const pick = (side: 'left' | 'right', index: number, button: HTMLButtonElement) => {
      if (round.over || button.disabled) return;
      play('click');
      if (!chosen || chosen.side === side) {
        [...left, ...right].forEach((b) => b.setAttribute('aria-pressed', 'false'));
        button.setAttribute('aria-pressed', 'true');
        chosen = { side, index };
        return;
      }
      const l = side === 'left' ? index : chosen.index, r = side === 'right' ? index : chosen.index;
      [...left, ...right].forEach((b) => b.setAttribute('aria-pressed', 'false'));
      chosen = undefined;
      if (answer[l] !== r) return round.miss(hint, button);
      left[l].disabled = right[r].disabled = true;
      link(left[l], right[r]);
      play('star');
      if (++matched === answer.length) round.win(why);
    };
    left.forEach((b, i) => b.addEventListener('click', () => pick('left', i, b)));
    right.forEach((b, i) => b.addEventListener('click', () => pick('right', i, b)));
  },
};

for (const root of all<HTMLElement>(document, '[data-game]')) games[root.dataset.game as IslandId](root, new Round(root));
