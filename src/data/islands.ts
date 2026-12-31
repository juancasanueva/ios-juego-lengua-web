/** The nine learning islands, in travel order. Texts and rules come from the game's LenguaCore package. */
export type IslandId = 'thunder' | 'dojo' | 'factory' | 'clock' | 'bridge' | 'harbor' | 'lighthouse' | 'customs' | 'theater';
export type Block = 'A' | 'B' | 'C' | 'D';

export interface Sky {
  top: string;
  bottom: string;
  /** Which text colour stays readable over this sky. */
  text: 'light' | 'dark';
}

export interface Island {
  id: IslandId;
  title: string;
  topic: string;
  block: Block;
  levels: [string, string, string];
  sky: Sky;
  glyphs: string[];
}

export const blocks: Record<Block, string> = {
  A: 'Las lenguas y sus hablantes',
  B: 'Comunicación',
  C: 'Educación literaria',
  D: 'Reflexión sobre la lengua y sus usos',
};

export const islands: Island[] = [
  {
    id: 'thunder', title: 'Isla del Trueno', topic: 'Acentuación', block: 'D',
    levels: ['Agudas, llanas y esdrújulas', 'Diptongos, triptongos e hiatos', 'Compuestas e interrogativos'],
    sky: { top: '#2B3A86', bottom: '#4F70C9', text: 'light' }, glyphs: ['á', 'é', 'í', 'ó', 'ú', '´'],
  },
  {
    id: 'dojo', title: 'Dojo de la Virgulilla', topic: 'Clases de palabras', block: 'D',
    levels: ['Sustantivos, adjetivos y verbos', 'Determinantes, pronombres y preposiciones', 'Adverbios, conjunciones e interjecciones'],
    sky: { top: '#FFB0A0', bottom: '#FFE3D2', text: 'dark' }, glyphs: ['~', 'ñ', 'la', 'tú'],
  },
  {
    id: 'factory', title: 'Fábrica de Palabras', topic: 'Formación de palabras', block: 'D',
    levels: ['Prefijos y sufijos', 'Prefijo + raíz + sufijo', 'Compuestas y homónimas'],
    sky: { top: '#7FDCCB', bottom: '#D6F5E6', text: 'dark' }, glyphs: ['re-', '-ón', 'des-', '-ero'],
  },
  {
    id: 'clock', title: 'Torre del Tiempo', topic: 'Verbos', block: 'D',
    levels: ['Persona y tiempo', 'Tiempos compuestos', 'Los tres modos'],
    sky: { top: '#4C33A8', bottom: '#7C5CD6', text: 'light' }, glyphs: ['-ía', '-aba', 'he', '-ré'],
  },
  {
    id: 'bridge', title: 'Puente de la Oración', topic: 'La oración', block: 'D',
    levels: ['Sujeto y predicado', 'Sintagmas y tipos de oración', 'La voz pasiva'],
    sky: { top: '#FFAE4F', bottom: '#FFE9B4', text: 'dark' }, glyphs: ['yo', 'es', 'fue', 'y'],
  },
  {
    id: 'harbor', title: 'Puerto de los Signos', topic: 'Puntuación', block: 'D',
    levels: ['Punto, coma y preguntas', 'Dos puntos y suspensivos', 'Rayas, comillas y paréntesis'],
    sky: { top: '#7FD3F5', bottom: '#D9F4FB', text: 'dark' }, glyphs: ['¿', '?', '¡', '!', '«', '…'],
  },
  {
    id: 'lighthouse', title: 'Faro del Detective', topic: 'Comprensión lectora', block: 'B',
    levels: ['Pistas a la vista', 'Entre líneas', '¿Me puedo fiar?'],
    sky: { top: '#1D2650', bottom: '#8A4B5E', text: 'light' }, glyphs: ['?', '¿', '…'],
  },
  {
    id: 'customs', title: 'Aduana de las Lenguas', topic: 'Las lenguas y su historia', block: 'A',
    levels: ['Latín, árabe y América', 'Palabras viajeras', '¿Verdad o bulo?'],
    sky: { top: '#8FD6A0', bottom: '#E2F6CF', text: 'dark' }, glyphs: ['α', 'ñ', 'æ', 'ω', 'k'],
  },
  {
    id: 'theater', title: 'Teatro de la Luna', topic: 'Literatura', block: 'C',
    levels: ['Figuras literarias', 'Géneros y refranes', 'Autores y obras'],
    sky: { top: '#1D1846', bottom: '#4B33A0', text: 'light' }, glyphs: ['*', '«', '»'],
  },
];

export const skies = {
  hero: { top: '#38A9EA', bottom: '#FFF1D0', text: 'dark' } satisfies Sky,
  story: { top: '#15152E', bottom: '#5C3A78', text: 'light' } satisfies Sky,
  lair: { top: '#15152E', bottom: '#5C3A78', text: 'light' } satisfies Sky,
};
