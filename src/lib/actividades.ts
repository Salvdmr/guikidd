import { Categoria, Nino } from '@/lib/datos';

/**
 * Banco de actividades recomendadas dentro de la app (sin internet).
 * Cada una trae sus pasos ya escritos en palabras simples, para qué edades sirve
 * y con qué gustos combina: así "Nueva misión" sugiere primero lo que motiva a cada niño.
 * La web de Guikidd amplía este banco (ver enlaceWeb.ts).
 */
export type Actividad = {
  id: string;
  titulo: string;
  descripcion: string;
  categoria: Categoria;
  icono: string;
  /** Minutos que dura la actividad. */
  duracion: number;
  /** Minutos de pantalla que gana al aprobarse. */
  minutos: number;
  pasos: string[];
  /** Edad mínima y máxima recomendadas. */
  edades: [number, number];
  /** Gustos con los que combina (mismos nombres que GUSTOS). */
  gustos: string[];
};

export const ACTIVIDADES: Actividad[] = [
  {
    id: 'leer-capitulo',
    titulo: 'Leer un capítulo',
    descripcion: 'Un capítulo de su libro favorito',
    categoria: 'Cognitiva',
    icono: '📖',
    duracion: 20,
    minutos: 20,
    pasos: ['Elige tu libro y un lugar cómodo', 'Lee un capítulo completo', 'Cuéntale a tu tutor de qué trató'],
    edades: [7, 12],
    gustos: ['Lectura'],
  },
  {
    id: 'cuento-dibujado',
    titulo: 'Cuento dibujado',
    descripcion: 'Inventa un cuento corto y dibújalo',
    categoria: 'Creativa',
    icono: '🖍️',
    duracion: 25,
    minutos: 20,
    pasos: ['Piensa en un personaje', 'Dibuja tres escenas de su aventura', 'Muéstrale tu cuento a tu tutor'],
    edades: [6, 10],
    gustos: ['Dibujo y arte', 'Lectura'],
  },
  {
    id: 'circuito-saltos',
    titulo: 'Circuito de saltos',
    descripcion: 'Saltos, sentadillas y carrera en el patio',
    categoria: 'Física',
    icono: '🏃',
    duracion: 15,
    minutos: 20,
    pasos: ['Ponte ropa cómoda y toma agua', 'Haz 3 vueltas del circuito', 'Estira las piernas al terminar'],
    edades: [6, 12],
    gustos: ['Deportes'],
  },
  {
    id: 'bicicleta-familia',
    titulo: 'Paseo en bicicleta',
    descripcion: 'Una vuelta en bici con un adulto',
    categoria: 'Física',
    icono: '🚲',
    duracion: 30,
    minutos: 30,
    pasos: ['Ponte el casco', 'Da una vuelta con un adulto', 'Guarda la bicicleta en su lugar'],
    edades: [6, 12],
    gustos: ['Deportes', 'Naturaleza'],
  },
  {
    id: 'pelota-patio',
    titulo: 'Pases con la pelota',
    descripcion: 'Practica pases y tiros con alguien de la familia',
    categoria: 'Física',
    icono: '⚽',
    duracion: 20,
    minutos: 20,
    pasos: ['Busca la pelota y un compañero', 'Hagan 20 pases sin que caiga', 'Prueba 5 tiros al arco'],
    edades: [6, 12],
    gustos: ['Deportes'],
  },
  {
    id: 'experimento-volcan',
    titulo: 'Volcán de bicarbonato',
    descripcion: 'Un experimento con un adulto en la cocina',
    categoria: 'Cognitiva',
    icono: '🌋',
    duracion: 20,
    minutos: 25,
    pasos: ['Junta bicarbonato, vinagre y un vaso', 'Haz la erupción con un adulto', 'Cuenta qué pasó y por qué'],
    edades: [6, 11],
    gustos: ['Ciencia'],
  },
  {
    id: 'observar-cielo',
    titulo: 'Observar el cielo',
    descripcion: 'Busca nubes, la luna o estrellas',
    categoria: 'Cognitiva',
    icono: '🔭',
    duracion: 15,
    minutos: 15,
    pasos: ['Sal al patio o mira por la ventana', 'Dibuja o anota 3 cosas que veas', 'Comparte lo que descubriste'],
    edades: [6, 12],
    gustos: ['Ciencia', 'Naturaleza'],
  },
  {
    id: 'regar-plantas',
    titulo: 'Cuidar las plantas',
    descripcion: 'Regar y mirar cómo crecen',
    categoria: 'Hogar',
    icono: '🪴',
    duracion: 10,
    minutos: 15,
    pasos: ['Llena la regadera', 'Riega cada planta con cuidado', 'Cuenta si alguna tiene hojas nuevas'],
    edades: [6, 12],
    gustos: ['Naturaleza'],
  },
  {
    id: 'mascota',
    titulo: 'Cuidar a la mascota',
    descripcion: 'Comida, agua y un rato de juego',
    categoria: 'Hogar',
    icono: '🐶',
    duracion: 15,
    minutos: 15,
    pasos: ['Revisa su agua y su comida', 'Juega con ella un rato', 'Deja su lugar limpio'],
    edades: [6, 12],
    gustos: ['Animales'],
  },
  {
    id: 'ficha-animal',
    titulo: 'Ficha de un animal',
    descripcion: 'Investiga tu animal favorito y dibújalo',
    categoria: 'Cognitiva',
    icono: '🦁',
    duracion: 25,
    minutos: 20,
    pasos: ['Elige un animal', 'Busca 3 datos en un libro', 'Dibújalo y escribe sus datos'],
    edades: [7, 12],
    gustos: ['Animales', 'Ciencia', 'Dibujo y arte'],
  },
  {
    id: 'cancion',
    titulo: 'Aprender una canción',
    descripcion: 'Escucha y canta una canción nueva',
    categoria: 'Creativa',
    icono: '🎵',
    duracion: 15,
    minutos: 15,
    pasos: ['Elige una canción con tu tutor', 'Escúchala tres veces', 'Cántala o tócala para la familia'],
    edades: [6, 12],
    gustos: ['Música'],
  },
  {
    id: 'baile',
    titulo: 'Coreografía corta',
    descripcion: 'Inventa un baile para tu canción favorita',
    categoria: 'Física',
    icono: '💃',
    duracion: 20,
    minutos: 20,
    pasos: ['Elige una canción', 'Inventa 4 pasos de baile', 'Preséntalo a la familia'],
    edades: [6, 12],
    gustos: ['Bailar', 'Música'],
  },
  {
    id: 'ayudar-cocina',
    titulo: 'Ayudante de cocina',
    descripcion: 'Ayudar a preparar una receta simple',
    categoria: 'Hogar',
    icono: '🥪',
    duracion: 25,
    minutos: 20,
    pasos: ['Lávate las manos', 'Ayuda con los ingredientes', 'Ayuda a limpiar al terminar'],
    edades: [6, 12],
    gustos: ['Cocinar'],
  },
  {
    id: 'torre-bloques',
    titulo: 'Construir una torre',
    descripcion: 'La torre más alta con bloques o cajas',
    categoria: 'Creativa',
    icono: '🧱',
    duracion: 20,
    minutos: 20,
    pasos: ['Junta bloques, cajas o vasos', 'Construye la torre más alta que puedas', 'Guarda todo en su lugar'],
    edades: [6, 10],
    gustos: ['Construir'],
  },
  {
    id: 'carton',
    titulo: 'Manualidad con cartón',
    descripcion: 'Un auto, casa o robot con cajas',
    categoria: 'Creativa',
    icono: '📦',
    duracion: 30,
    minutos: 25,
    pasos: ['Junta cajas, cinta y lápices', 'Arma tu creación', 'Muéstrala y ordena tu espacio'],
    edades: [6, 12],
    gustos: ['Manualidades', 'Construir'],
  },
  {
    id: 'juego-mesa',
    titulo: 'Juego de mesa en familia',
    descripcion: 'Una partida de un juego de mesa',
    categoria: 'Social',
    icono: '🎲',
    duracion: 30,
    minutos: 25,
    pasos: ['Elige un juego con la familia', 'Jueguen una partida completa', 'Guarden las piezas juntos'],
    edades: [6, 12],
    gustos: ['Videojuegos'],
  },
  {
    id: 'inventar-juego',
    titulo: 'Inventar un juego',
    descripcion: 'Crea las reglas de un juego nuevo',
    categoria: 'Creativa',
    icono: '🕹️',
    duracion: 25,
    minutos: 20,
    pasos: ['Piensa en un objetivo para ganar', 'Escribe 3 reglas', 'Juégalo con alguien de la familia'],
    edades: [8, 12],
    gustos: ['Videojuegos', 'Construir'],
  },
  {
    id: 'ordenar-pieza',
    titulo: 'Ordenar la pieza',
    descripcion: 'Cama lista y ropa en su lugar',
    categoria: 'Hogar',
    icono: '🛏️',
    duracion: 15,
    minutos: 15,
    pasos: ['Estira la cama', 'Guarda la ropa', 'Ordena tus juguetes'],
    edades: [6, 12],
    gustos: [],
  },
  {
    id: 'poner-mesa',
    titulo: 'Poner la mesa',
    descripcion: 'Ayudar antes y después de comer',
    categoria: 'Social',
    icono: '🍽️',
    duracion: 10,
    minutos: 15,
    pasos: ['Pon los platos y cubiertos', 'Ayuda a llevar la comida', 'Retira tu plato al terminar'],
    edades: [6, 12],
    gustos: ['Cocinar'],
  },
  {
    id: 'carta-familia',
    titulo: 'Carta para alguien querido',
    descripcion: 'Escribe o dibuja una carta para un familiar',
    categoria: 'Social',
    icono: '💌',
    duracion: 20,
    minutos: 20,
    pasos: ['Elige a quién escribirle', 'Escribe o dibuja tu mensaje', 'Entrégala o envíala con tu tutor'],
    edades: [6, 12],
    gustos: ['Dibujo y arte', 'Lectura'],
  },
];

/**
 * Actividades recomendadas para un niño: primero las que combinan con sus gustos y su edad.
 * Sin gustos guardados, se ordenan para variar de categoría.
 */
export function recomendadasPara(nino: Pick<Nino, 'edad' | 'gustos'> | undefined, cantidad = 6): Actividad[] {
  const gustos = nino?.gustos ?? [];
  const edad = nino?.edad;
  const conPuntaje = ACTIVIDADES.filter((a) => edad === undefined || (edad >= a.edades[0] && edad <= a.edades[1])).map(
    (a, i) => ({ a, puntaje: a.gustos.filter((g) => gustos.includes(g)).length * 10 - i * 0.01 }),
  );
  conPuntaje.sort((x, y) => y.puntaje - x.puntaje);

  // Variedad: no más de 2 de la misma categoría entre las primeras.
  const elegidas: Actividad[] = [];
  const porCategoria: Partial<Record<Categoria, number>> = {};
  for (const { a } of conPuntaje) {
    if ((porCategoria[a.categoria] ?? 0) >= 2) continue;
    elegidas.push(a);
    porCategoria[a.categoria] = (porCategoria[a.categoria] ?? 0) + 1;
    if (elegidas.length === cantidad) break;
  }
  return elegidas;
}
