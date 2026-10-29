/**
 * Datos de ejemplo de la familia (los mismos del prototipo guikidd/index.html).
 * Fase 3: estos datos vendrán de Supabase en vez de estar escritos aquí.
 */

export type EstadoMision = 'disponible' | 'en_curso' | 'enviada' | 'aprobada';

export type Categoria = 'Cognitiva' | 'Física' | 'Hogar' | 'Creativa' | 'Social';

export type Paso = { id: string; texto: string; hecho: boolean };

export type Mision = {
  id: number;
  ninoId: string;
  titulo: string;
  subtitulo: string;
  categoria: Categoria;
  icono: string;
  xp: number;
  /** Minutos de pantalla que gana al aprobarse. */
  minutos: number;
  estado: EstadoMision;
  validacion: string;
  /** Texto que lee la audioguía. */
  audio: string;
  /** "Dato explorador". */
  dato: string;
  pasos: Paso[];
  /** Texto de tiempo relativo: "Hace 5 min", "Disponible hoy"... */
  hace: string;
};

export type Nino = {
  id: string;
  nombre: string;
  edad: number;
  avatar: string;
  xp: number;
  /** Minutos de pantalla disponibles en su banco. */
  minutos: number;
  rachaDias: number;
};

export type AppOcio = { id: string; nombre: string; icono: string; categoria: string; costo: number };

export type Plantilla = {
  titulo: string;
  subtitulo: string;
  categoria: Categoria;
  icono: string;
  xp: number;
  minutos: number;
};

export type DiaSemana = {
  dia: string;
  /** Nombre completo del día ("Viernes"). */
  nombre: string;
  /** Minutos de actividad real (hábitos). */
  real: number;
  /** Minutos de pantalla. */
  pantalla: number;
  /** Qué hizo ese día, en pocas palabras. */
  actividad: string;
};

const pasos = (...textos: [string, boolean][]): Paso[] =>
  textos.map(([texto, hecho], i) => ({ id: `s${i + 1}`, texto, hecho }));

/** Avatares para elegir al crear un niño o niña (distintos tonos de piel). */
export const AVATARES = ['👦🏻', '👧🏻', '🧒🏼', '👦🏽', '👧🏽', '🧑🏾', '👦🏿', '👧🏿'] as const;

export const NINOS: Record<string, Nino> = {
  mateo: { id: 'mateo', nombre: 'Mateo', edad: 8, avatar: '👦🏻', xp: 320, minutos: 45, rachaDias: 5 },
  rafael: { id: 'rafael', nombre: 'Rafael', edad: 10, avatar: '🧑🏽', xp: 540, minutos: 30, rachaDias: 4 },
  sofia: { id: 'sofia', nombre: 'Sofía', edad: 7, avatar: '👧🏻', xp: 210, minutos: 50, rachaDias: 6 },
};

export const MISIONES: Mision[] = [
  {
    id: 1,
    ninoId: 'mateo',
    titulo: 'Leer 20 minutos',
    subtitulo: 'Capítulo 4: Las Islas Flotantes',
    categoria: 'Cognitiva',
    icono: '📖',
    xp: 50,
    minutos: 20,
    estado: 'en_curso',
    validacion: 'Tutor (1 toque)',
    audio:
      '¡Hola Mateo! Tu misión es leer veinte minutos tu libro Las Islas Flotantes. Primero acomoda tu rincón, luego lee concentrado y al terminar cuéntale a mamá qué fue lo más entretenido.',
    dato: 'Si terminas antes, puedes hacer un dibujo del personaje para ganar una medalla extra.',
    pasos: pasos(
      ['Elegir libro y acomodar tu rincón', true],
      ['Leer concentrado durante 20 minutos', true],
      ['Contarle a tu tutor qué fue lo más entretenido', false],
    ),
    hace: 'Hace 5 min',
  },
  {
    id: 2,
    ninoId: 'mateo',
    titulo: 'Jugar afuera 30 minutos',
    subtitulo: 'Parque, bicicleta o pelota libre',
    categoria: 'Física',
    icono: '🚲',
    xp: 80,
    minutos: 30,
    estado: 'enviada',
    validacion: 'Podómetro + GPS activo',
    audio: 'Sal a jugar al aire libre durante treinta minutos en bicicleta o con tu pelota.',
    dato: 'Invita a un amigo o hermano para divertirse el doble.',
    pasos: pasos(
      ['Ponerse zapatillas cómodas y llevar agua', true],
      ['Jugar o pedalear 30 minutos en la plaza', true],
      ['Registrar vuelta en casa', true],
    ),
    hace: 'Hace 15 min',
  },
  {
    id: 3,
    ninoId: 'mateo',
    titulo: 'Hacer la tarea de mates 30 min',
    subtitulo: 'Ejercicios de multiplicación pág. 42',
    categoria: 'Cognitiva',
    icono: '✏️',
    xp: 60,
    minutos: 25,
    estado: 'disponible',
    validacion: 'Tutor (1 toque)',
    audio:
      'Completa los ejercicios de multiplicación de la página cuarenta y dos en un lugar tranquilo.',
    dato: 'Usa lápiz grafito por si quieres corregir algún cálculo.',
    pasos: pasos(
      ['Abrir el cuaderno en la página 42', false],
      ['Resolver los 6 ejercicios con calma', false],
      ['Mostrarle tu cuaderno a Ana', false],
    ),
    hace: 'Disponible hoy',
  },
  {
    id: 4,
    ninoId: 'mateo',
    titulo: 'Ordenar los juguetes',
    subtitulo: 'Cajas de bloques y mesa despejada',
    categoria: 'Hogar',
    icono: '🧸',
    xp: 40,
    minutos: 15,
    estado: 'disponible',
    validacion: 'Rápida',
    audio: 'Guarda los bloques en su caja y deja la mesa despejada antes de cenar.',
    dato: 'Pon tu canción favorita mientras guardas todo.',
    pasos: pasos(
      ['Guardar bloques armables en la caja azul', false],
      ['Dejar cuentos en la repisa', false],
    ),
    hace: 'Hábito de tardes',
  },
  {
    id: 5,
    ninoId: 'rafael',
    titulo: 'Leer 25 minutos',
    subtitulo: 'Capítulo 4: El Valle de Piedra',
    categoria: 'Cognitiva',
    icono: '📗',
    xp: 60,
    minutos: 25,
    estado: 'en_curso',
    validacion: 'Tutor (1 toque)',
    audio:
      '¡Hola Rafael! Tu misión es leer veinticinco minutos tu libro El Valle de Piedra y anotar tu escena favorita.',
    dato: 'Anota tu momento favorito para comentarlo con la familia en la cena.',
    pasos: pasos(
      ['Elegir capítulo en lugar tranquilo', true],
      ['Leer concentrado durante 25 minutos', true],
      ['Anotar tu escena favorita en el cuaderno', false],
    ),
    hace: 'Hace 6 min',
  },
  {
    id: 7,
    ninoId: 'rafael',
    titulo: 'Práctica de guitarra 20 min',
    subtitulo: 'Acordes básicos y canción de la semana',
    categoria: 'Creativa',
    icono: '🎸',
    xp: 50,
    minutos: 20,
    estado: 'enviada',
    validacion: 'Tutor (1 toque)',
    audio: 'Practica guitarra durante veinte minutos con calma y concentración.',
    dato: 'Tocar despacio ayuda a que los dedos memoricen las notas con precisión.',
    pasos: pasos(
      ['Afinar la guitarra y calentar las manos', true],
      ['Practicar los 3 acordes nuevos', true],
      ['Tocar la canción completa', true],
    ),
    hace: 'Hace 12 min',
  },
  {
    id: 8,
    ninoId: 'rafael',
    titulo: 'Proyecto escolar de ciencias',
    subtitulo: 'Armar maqueta del ecosistema y rotular',
    categoria: 'Cognitiva',
    icono: '🔬',
    xp: 70,
    minutos: 30,
    estado: 'disponible',
    validacion: 'Tutor (1 toque)',
    audio: 'Avanza en tu proyecto escolar de ciencias con todos tus materiales sobre la mesa.',
    dato: 'Ten a mano tijeras, pegamento y regla antes de empezar.',
    pasos: pasos(
      ['Despejar la mesa y reunir materiales', false],
      ['Armar las partes principales de la maqueta', false],
      ['Guardar todo limpio al terminar', false],
    ),
    hace: 'Disponible hoy',
  },
  {
    id: 9,
    ninoId: 'rafael',
    titulo: 'Ordenar escritorio y mochila',
    subtitulo: 'Cuadernos y estuche listos para mañana',
    categoria: 'Hogar',
    icono: '🎒',
    xp: 40,
    minutos: 15,
    estado: 'disponible',
    validacion: 'Rápida',
    audio: 'Deja tu mochila lista con el estuche y los libros de mañana.',
    dato: 'Revisa el horario escolar para que no falte nada.',
    pasos: pasos(
      ['Guardar cuadernos del día siguiente', false],
      ['Dejar escritorio despejado y ordenado', false],
    ),
    hace: 'Hábito de tardes',
  },
  {
    id: 6,
    ninoId: 'sofia',
    titulo: 'Jugar afuera en la plaza 30 min',
    subtitulo: 'Patines y circuito con amigos',
    categoria: 'Física',
    icono: '🛼',
    xp: 70,
    minutos: 30,
    estado: 'en_curso',
    validacion: 'Podómetro activo',
    audio: '¡Hola Sofi! Juega en la plaza durante treinta minutos con tus patines o pelota.',
    dato: 'Recuerda llevar tu botella de agua fresca para hidratarte.',
    pasos: pasos(
      ['Ponerse casco y protecciones', true],
      ['Patinar y jugar 30 minutos', true],
      ['Guardar los patines al volver a casa', false],
    ),
    hace: 'En progreso',
  },
  {
    id: 10,
    ninoId: 'sofia',
    titulo: 'Dibujo libre con témperas',
    subtitulo: 'Pintar animales fantásticos en cartulina',
    categoria: 'Creativa',
    icono: '🎨',
    xp: 50,
    minutos: 20,
    estado: 'enviada',
    validacion: 'Tutor (1 toque)',
    audio: 'Pinta un dibujo lleno de colores para mostrárselo a mamá en la cena.',
    dato: 'Mezcla amarillo y azul si quieres inventar un verde nuevo.',
    pasos: pasos(
      ['Elegir colores y pincel', true],
      ['Pintar tu paisaje fantástico', true],
      ['Lavar el vasito y secar la mesa', true],
    ),
    hace: 'Hace 10 min',
  },
  {
    id: 11,
    ninoId: 'sofia',
    titulo: 'Aprender 5 palabras en inglés',
    subtitulo: 'Animales y frutas con tarjetas divertidas',
    categoria: 'Cognitiva',
    icono: '🌟',
    xp: 45,
    minutos: 15,
    estado: 'disponible',
    validacion: 'Tutor (1 toque)',
    audio: 'Repasa tus tarjetas de palabras jugando en voz alta con tu tutor.',
    dato: 'Dilo cantando para aprenderlas súper rápido.',
    pasos: pasos(
      ['Sacar las 5 tarjetas nuevas', false],
      ['Repetir la pronunciación tres veces', false],
      ['Decirle las palabras a mamá o papá', false],
    ),
    hace: 'Disponible hoy',
  },
  {
    id: 12,
    ninoId: 'sofia',
    titulo: 'Guardar muñecas y bloques',
    subtitulo: 'Pieza ordenada antes de merendar',
    categoria: 'Hogar',
    icono: '🧸',
    xp: 35,
    minutos: 15,
    estado: 'disponible',
    validacion: 'Rápida',
    audio: 'Pon cada juguete en su canasto para dejar el suelo despejado.',
    dato: 'Pon una canción entretenida mientras ordenas.',
    pasos: pasos(
      ['Guardar muñecas en su repisa', false],
      ['Bloques adentro de la caja azul', false],
    ),
    hace: 'Hábito de tardes',
  },
];

export const APPS_OCIO: AppOcio[] = [
  { id: 'blocks', nombre: 'Aventura Blocks', icono: '🎮', categoria: 'Juego creativo', costo: 15 },
  { id: 'videos', nombre: 'Videos Animados', icono: '🎬', categoria: 'Series y cortos', costo: 15 },
  { id: 'mundo', nombre: 'Mundo Mini', icono: '🏝️', categoria: 'Exploración', costo: 10 },
];

export const PLANTILLAS: Plantilla[] = [
  { titulo: 'Saltar la cuerda', subtitulo: 'Saltar 15 min al aire libre', categoria: 'Física', icono: '🏃', xp: 40, minutos: 20 },
  { titulo: 'Leer un libro', subtitulo: 'Leer 20 minutos continuos', categoria: 'Cognitiva', icono: '📖', xp: 50, minutos: 20 },
  { titulo: 'Ordenar pieza', subtitulo: 'Cama lista y ropa en su lugar', categoria: 'Hogar', icono: '🛏️', xp: 35, minutos: 15 },
  { titulo: 'Jugar al aire libre', subtitulo: 'Bicicleta o parque en familia', categoria: 'Física', icono: '🌳', xp: 60, minutos: 30 },
  { titulo: 'Ayudar en la mesa', subtitulo: 'Poner y retirar platos en familia', categoria: 'Social', icono: '🍽️', xp: 30, minutos: 15 },
  { titulo: 'Dibujo libre', subtitulo: 'Crear una historia con colores', categoria: 'Creativa', icono: '🎨', xp: 50, minutos: 20 },
];

export const SEMANA: DiaSemana[] = [
  { dia: 'L', nombre: 'Lunes', real: 65, pantalla: 40, actividad: 'Parque y lectura' },
  { dia: 'M', nombre: 'Martes', real: 55, pantalla: 45, actividad: 'Bici y matemáticas' },
  { dia: 'Mi', nombre: 'Miércoles', real: 80, pantalla: 35, actividad: '¡Gran día de juegos!' },
  { dia: 'J', nombre: 'Jueves', real: 60, pantalla: 50, actividad: 'Juego y lectura' },
  { dia: 'V', nombre: 'Viernes', real: 90, pantalla: 45, actividad: 'Fútbol y amigos' },
  { dia: 'S', nombre: 'Sábado', real: 110, pantalla: 60, actividad: 'Paseo familiar' },
  { dia: 'D', nombre: 'Domingo', real: 85, pantalla: 40, actividad: 'Juegos de mesa' },
];
