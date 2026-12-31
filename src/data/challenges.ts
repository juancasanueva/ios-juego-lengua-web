/** One real exercise per island, taken from the question banks of the game. */
import type { IslandId } from './islands.ts';

export const challenges = {
  thunder: {
    prompt: 'Golpea el tambor de la sílaba que suena más fuerte.',
    hint: 'Dilo en voz alta y exagera: «MUsica», «muSIca», «musiCA». ¿Cuál suena bien?',
    plain: ['mu', 'si', 'ca'], written: ['mú', 'si', 'ca'], answer: 0,
    why: '«música» suena más fuerte en «mú»: es esdrújula. Las esdrújulas y sobresdrújulas llevan tilde siempre.',
  },
  dojo: {
    prompt: 'Corta solo los verbos.',
    hint: 'Un verbo se conjuga: yo corro, tú corres…',
    words: [
      { text: 'montaña', kind: 'sustantivo' }, { text: 'corrimos', kind: 'verbo' }, { text: 'valiente', kind: 'adjetivo' },
      { text: 'escribiré', kind: 'verbo' }, { text: 'silencio', kind: 'sustantivo' }, { text: 'volaron', kind: 'verbo' },
    ],
    answer: 'verbo',
    why: 'Los verbos expresan acciones, estados o procesos y se conjugan.',
  },
  factory: {
    prompt: 'Pedido: «Que ocurre entre varias naciones».',
    hint: 'El prefijo tiene que significar «entre», y el sufijo, formar un adjetivo.',
    slots: ['prefijo', 'raíz', 'sufijo'],
    pieces: [
      { text: '-ista', slot: 2 }, { text: 'sub-', slot: 0 }, { text: 'nacion', slot: 1 }, { text: 'inter-', slot: 0 }, { text: '-al', slot: 2 },
    ],
    answer: ['inter-', 'nacion', '-al'],
    result: 'internacional',
    why: 'inter- + nacion + -al = internacional. De su familia: nación, nacional, nacionalidad.',
  },
  clock: {
    prompt: 'Gira los diales y abre la caja.',
    hint: 'Prueba a poner un pronombre delante: «… jugaste ayer».',
    form: 'jugaste', verb: 'verbo jugar',
    dials: [
      { name: 'Persona', options: ['yo', 'tú', 'él / ella', 'nosotros', 'vosotros', 'ellos / ellas'], start: 4, answer: 1 },
      { name: 'Tiempo', options: ['presente', 'pretérito perfecto simple', 'pretérito imperfecto', 'futuro simple'], start: 0, answer: 1 },
    ],
    why: '«jugaste»: 2.ª persona del singular del pretérito perfecto simple del verbo jugar.',
  },
  bridge: {
    prompt: 'Toca entre dos palabras para separar el sujeto del predicado.',
    hint: 'Pregunta quién encendió la luz: la respuesta entera es el sujeto.',
    words: ['El', 'viejo', 'farero', 'de', 'la', 'isla', 'encendió', 'la', 'luz.'], answer: 6,
    why: 'El sujeto es «El viejo farero de la isla» y concuerda con el verbo. El resto es el predicado.',
  },
  harbor: {
    prompt: 'El mar ha borrado un signo. ¿Cuál era?',
    hint: 'Casi. En español, tras el saludo de una carta va otro signo.',
    before: 'Querida abuela', after: ' Te escribo desde el campamento.',
    options: [',', ':', '…'], answer: ':',
    why: 'Tras el saludo de una carta se escriben dos puntos. La coma es costumbre del inglés.',
  },
  lighthouse: {
    prompt: '¿Por qué estaba en peligro el barco? Señala la frase que lo demuestra.',
    hint: 'Esa frase cuenta otra cosa. Busca dónde se habla del barco.',
    sentences: [
      'Una noche de tormenta, la bombilla se fundió con un chasquido.',
      'A lo lejos, un pequeño barco pesquero se acercaba demasiado a las rocas.',
      'Candela no lo pensó: cogió el espejo del armario y la linterna de su abuela.',
    ],
    answer: 1,
    why: 'El texto dice que se acercaba demasiado a las rocas.',
  },
  customs: {
    prompt: '¿De dónde viene esta palabra? Sella su pasaporte.',
    hint: 'Fíjate en cómo empieza: al-, igual que alcalde, aldea o albornoz.',
    word: 'almohada', options: ['Latín', 'Árabe', 'América'], answer: 'Árabe',
    why: 'Viene del árabe hispánico. Muchas palabras que empiezan por al- (el artículo árabe) tienen ese origen.',
  },
  theater: {
    prompt: 'Une cada frase con su figura literaria.',
    hint: 'Esas dos no forman pareja. Pista: si lleva «como» o «igual que», es un símil.',
    left: ['El sol es una moneda de oro', 'El viento susurraba secretos a los árboles', 'Corre igual que un guepardo'],
    right: ['Personificación', 'Comparación o símil', 'Metáfora'],
    answer: [2, 0, 1],
    why: 'La metáfora dice que una cosa es otra; el símil compara con «como» o «igual que»; la personificación hace humano lo que no lo es.',
  },
} satisfies Record<IslandId, { prompt: string; hint: string; why: string } & Record<string, unknown>>;
