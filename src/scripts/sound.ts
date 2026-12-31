/** The game's own sounds. Silent until the visitor turns them on. */
type Effect = 'drum' | 'thunder' | 'correct' | 'wrong' | 'slice' | 'stamp' | 'place' | 'click' | 'win' | 'page' | 'ink' | 'star';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
let context: AudioContext | undefined;
let music: HTMLAudioElement | undefined;
let on = false;
const buffers = new Map<Effect, Promise<AudioBuffer>>();

export function play(effect: Effect, volume = 0.7) {
  if (!on || !context) return;
  const audio = context;
  let buffer = buffers.get(effect);
  if (!buffer) {
    buffer = fetch(`${base}/audio/${effect}.m4a`).then((r) => r.arrayBuffer()).then((data) => audio.decodeAudioData(data));
    buffers.set(effect, buffer);
  }
  buffer.then((data) => {
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    gain.gain.value = volume;
    source.buffer = data;
    source.connect(gain).connect(audio.destination);
    source.start();
  }).catch(() => buffers.delete(effect));
}

export function setUpSound(button: HTMLButtonElement) {
  button.addEventListener('click', () => {
    on = !on;
    button.setAttribute('aria-pressed', String(on));
    context ??= new AudioContext();
    void context.resume();
    if (!music) {
      music = new Audio(`${base}/audio/map.m4a`);
      music.loop = true;
      music.volume = 0.28;
    }
    if (on) { music.play().catch(() => undefined); play('star'); } else music.pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) music?.pause();
    else if (on) music?.play().catch(() => undefined);
  });
}
