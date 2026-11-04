import { claveDia, diasAtras } from '@/lib/tiempo';

/**
 * Tipos de la familia y datos de ejemplo (los del prototipo guikidd/index.html, más una semana
 * de historial generada a partir de la fecha de hoy para que las estadísticas se vean vivas).
 * Fase 3: estos datos vendrán de Supabase en vez de estar escritos aquí.
 */

export type EstadoMision = 'disponible' | 'en_curso' | 'enviada' | 'aprobada';

export type Categoria = 'Cognitiva' | 'Física' | 'Hogar' | 'Creativa' | 'Social';

export type Paso = { id: string; texto: string; hecho: boolean };

/** Cada cuánto se repite una misión. */
export type Frecuencia = 'Una vez' | 'Diaria' | 'Fin de semana';

/** Días de la semana, en el orden en que se muestran. */
export const DIAS_SEMANA = ['L', 'M', 'Mi', 'J', 'V', 'S', 'D'] as const;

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
  /** Minutos que dura la actividad real (cuentan en el gráfico al aprobarse). */
  duracion: number;
  /** Fecha y hora (ISO) del último cambio: con ella se calcula "Hace 5 min". */
  actualizadaEn: string;
  frecuencia: Frecuencia;
  /** El tutor la aprobó y el niño todavía no abre su premio (lo verá en Misiones y en Mis premios). */
  premioPorVer?: boolean;
  /** El tutor la devolvió con "Le falta": el niño ve un aviso amable con lo que falta. */
  leFalta?: boolean;
  /** Días en que toca (L, M, Mi, J, V, S, D). Vacío si es "Una vez". */
  dias: string[];
  /** Día (clave "2026-10-29") al que corresponde el estado actual: sirve para renovarla cada día. */
  dia: string;
  /** Si quedó sin enviar un día anterior: desde qué día está pendiente (lo ve el tutor en Validar). */
  pendienteDesde?: string;
};

export type TipoEvento = 'enviada' | 'aprobada' | 'canje' | 'reprogramada' | 'asignada' | 'devuelta' | 'idea';

/**
 * Bitácora: cada acción importante queda registrada con su fecha y hora.
 * De aquí salen la racha, el gráfico semanal, las insignias y la actividad reciente.
 */
export type Evento = {
  id: string;
  tipo: TipoEvento;
  ninoId: string;
  /** Fecha y hora (ISO). */
  fecha: string;
  misionId?: number;
  /** Título de la misión o nombre de la app canjeada. */
  titulo: string;
  icono: string;
  categoria?: Categoria;
  xp: number;
  /** Minutos de pantalla ganados (misión) o usados (canje). */
  minutos: number;
  /** Minutos de actividad real (misión aprobada). */
  duracion: number;
};

/** Misión que propone el niño: el tutor la acepta, la ajusta o la guarda para otro día. */
export type PropuestaMision = {
  id: string;
  ninoId: string;
  titulo: string;
  categoria: Categoria;
  icono: string;
  /** Si eligió una idea lista: el tutor la acepta con sus pasos y su premio ya escritos. */
  actividadId?: string;
  estado: 'esperando' | 'aceptada' | 'guardada';
  fecha: string;
  /** El niño ya vio la respuesta del tutor. */
  vista: boolean;
};

/**
 * Mensaje de la conversación de ayuda de una misión (niño ↔ tutor).
 * Va guardado con la familia; con Supabase se sincronizará entre teléfonos.
 */
export type MensajeAyuda = {
  id: string;
  misionId: number;
  ninoId: string;
  de: 'nino' | 'tutor';
  texto: string;
  /** Paso en que iba el niño al pedir ayuda ("Paso 2: Resolver los ejercicios"). */
  paso?: string;
  fecha: string;
  /** El otro ya lo vio (el tutor, si lo escribió el niño; el niño, si lo escribió el tutor). */
  leido: boolean;
};

/** Foto de perfil del niño: el archivo en el teléfono y cómo se encuadra en el círculo. */
export type FotoNino = {
  archivo: string;
  zoom: number;
  /** Desplazamiento como fracción del tamaño del círculo. */
  x: number;
  y: number;
  /** Giro en grados (0, 90, 180, 270). */
  giro: number;
};

export type Nino = {
  id: string;
  nombre: string;
  edad: number;
  avatar: string;
  xp: number;
  /** Minutos de pantalla disponibles en su banco. */
  minutos: number;
  /** Lo que le gusta (ver GUSTOS): ayuda al tutor a elegir misiones que lo motiven. Opcional. */
  gustos?: string[];
  /** Foto de la galería (aprobada con el PIN del tutor). Si no hay, se muestra su personaje. */
  foto?: FotoNino;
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
  /** Minutos de actividad real (misiones aprobadas ese día). */
  real: number;
  /** Minutos de pantalla (canjeados ese día). */
  pantalla: number;
  /** Qué hizo ese día, en pocas palabras. */
  actividad: string;
};

const pasos = (...textos: [string, boolean][]): Paso[] =>
  textos.map(([texto, hecho], i) => ({ id: `s${i + 1}`, texto, hecho }));

/** Avatares para elegir al crear un niño o niña (distintos tonos de piel). */
/** Cosas que le pueden gustar al niño o niña (se eligen al agregarlo). */
export const GUSTOS = [
  'Deportes',
  'Lectura',
  'Música',
  'Dibujo y arte',
  'Videojuegos',
  'Naturaleza',
  'Animales',
  'Ciencia',
  'Cocinar',
  'Bailar',
  'Construir',
  'Manualidades',
] as const;

export const AVATARES = ['👦🏻', '👧🏻', '🧒🏼', '👦🏽', '👧🏽', '🧑🏾', '👦🏿', '👧🏿'] as const;

export const NINOS: Record<string, Nino> = {
  mateo: { id: 'mateo', nombre: 'Mateo', edad: 8, avatar: '👦🏻', xp: 320, minutos: 45 },
  rafael: { id: 'rafael', nombre: 'Rafael', edad: 10, avatar: '🧑🏽', xp: 540, minutos: 30 },
  sofia: { id: 'sofia', nombre: 'Sofía', edad: 7, avatar: '👧🏻', xp: 210, minutos: 50 },
};

/** Misión de ejemplo: en vez de la fecha guarda cuántos minutos atrás cambió (se calcula al cargar). */
type MisionEjemplo = Omit<Mision, 'actualizadaEn' | 'duracion' | 'frecuencia' | 'dias' | 'dia'> & { minutosAtras: number };

const MISIONES_EJEMPLO: MisionEjemplo[] = [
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
    minutosAtras: 5,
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
    minutosAtras: 15,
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
    minutosAtras: 120,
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
    minutosAtras: 180,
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
    minutosAtras: 6,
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
    minutosAtras: 12,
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
    minutosAtras: 120,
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
    minutosAtras: 180,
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
    minutosAtras: 20,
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
    minutosAtras: 10,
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
    minutosAtras: 120,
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
    minutosAtras: 180,
  },
];
/** Hábitos diarios del ejemplo (todos los días). El 4 quedó sin hacer ayer: aparece en "Pendiente de ayer". */
const DIARIAS_EJEMPLO = new Set([4, 9, 12]);
const PENDIENTE_AYER_EJEMPLO = 4;

/** Misiones de ejemplo con fechas relativas a "ahora", duración igual a su recompensa y su frecuencia. */
export function misionesDeEjemplo(ahora: Date): Mision[] {
  const hoy = claveDia(ahora);
  const ayer = claveDia(diasAtras(ahora, 1));
  return MISIONES_EJEMPLO.map(({ minutosAtras, ...m }) => {
    const diaria = DIARIAS_EJEMPLO.has(m.id);
    return {
      ...m,
      duracion: m.minutos,
      actualizadaEn: new Date(ahora.getTime() - minutosAtras * 60_000).toISOString(),
      frecuencia: diaria ? 'Diaria' : 'Una vez',
      dias: diaria ? [...DIAS_SEMANA] : [],
      dia: m.id === PENDIENTE_AYER_EJEMPLO ? ayer : hoy,
    };
  });
}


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


/** Actividades con las que se arma la semana de historial de ejemplo de cada niño. */
type ActividadEjemplo = Pick<Evento, 'titulo' | 'icono' | 'categoria' | 'xp' | 'minutos' | 'duracion'>;

const ACTIVIDADES_EJEMPLO: Record<string, ActividadEjemplo[]> = {
  mateo: [
    { titulo: 'Leer 20 minutos', icono: '📖', categoria: 'Cognitiva', xp: 50, minutos: 20, duracion: 20 },
    { titulo: 'Jugar en el parque', icono: '🚲', categoria: 'Física', xp: 80, minutos: 30, duracion: 30 },
    { titulo: 'Ordenar los juguetes', icono: '🧸', categoria: 'Hogar', xp: 40, minutos: 15, duracion: 15 },
    { titulo: 'Tarea de matemáticas', icono: '✏️', categoria: 'Cognitiva', xp: 60, minutos: 25, duracion: 25 },
  ],
  rafael: [
    { titulo: 'Leer 25 minutos', icono: '📗', categoria: 'Cognitiva', xp: 60, minutos: 25, duracion: 25 },
    { titulo: 'Práctica de guitarra', icono: '🎸', categoria: 'Creativa', xp: 50, minutos: 20, duracion: 20 },
    { titulo: 'Fútbol con amigos', icono: '⚽', categoria: 'Física', xp: 70, minutos: 30, duracion: 40 },
    { titulo: 'Mochila lista', icono: '🎒', categoria: 'Hogar', xp: 40, minutos: 15, duracion: 15 },
  ],
  sofia: [
    { titulo: 'Patines en la plaza', icono: '🛼', categoria: 'Física', xp: 70, minutos: 30, duracion: 30 },
    { titulo: 'Dibujo con témperas', icono: '🎨', categoria: 'Creativa', xp: 50, minutos: 20, duracion: 20 },
    { titulo: 'Palabras en inglés', icono: '🌟', categoria: 'Cognitiva', xp: 45, minutos: 15, duracion: 15 },
    { titulo: 'Guardar juguetes', icono: '🧸', categoria: 'Hogar', xp: 35, minutos: 15, duracion: 15 },
  ],
};

/** Días atrás en que cada niño hizo misiones (define su racha de ejemplo). */
const DIAS_ACTIVOS_EJEMPLO: Record<string, number[]> = {
  mateo: [1, 2, 3, 4, 6],
  rafael: [1, 2, 3, 5, 6],
  sofia: [1, 2, 3, 4, 5, 6],
};

const CANJES_EJEMPLO = [
  { titulo: 'Videos Animados', icono: '🎬' },
  { titulo: 'Aventura Blocks', icono: '🎮' },
  { titulo: 'Mundo Mini', icono: '🏝️' },
];

/**
 * Semana de historial de ejemplo, relativa a "ahora": así el gráfico, la racha y las insignias
 * se ven vivos en cualquier fecha en que se presente la app.
 */
export function historialDeEjemplo(ahora: Date): Evento[] {
  const eventos: Evento[] = [];
  const hora = (dias: number, h: number, m = 0) => {
    const f = new Date(ahora);
    f.setDate(f.getDate() - dias);
    f.setHours(h, m, 0, 0);
    return f.toISOString();
  };
  Object.entries(ACTIVIDADES_EJEMPLO).forEach(([ninoId, actividades], n) => {
    for (const d of DIAS_ACTIVOS_EJEMPLO[ninoId]) {
      // Dos misiones por día: enviada en la tarde y aprobada un rato después.
      [0, 1].forEach((k) => {
        const a = actividades[(d + k + n) % actividades.length];
        const h = 16 + k * 2;
        eventos.push({ id: `ej-${ninoId}-${d}-${k}-e`, tipo: 'enviada', ninoId, fecha: hora(d, h), ...a });
        eventos.push({ id: `ej-${ninoId}-${d}-${k}-a`, tipo: 'aprobada', ninoId, fecha: hora(d, h, 30), ...a });
      });
    }
    // Un canje de tiempo libre cada día de la semana.
    for (let d = 1; d <= 6; d++) {
      const c = CANJES_EJEMPLO[(d + n) % CANJES_EJEMPLO.length];
      eventos.push({
        id: `ej-${ninoId}-${d}-canje`,
        tipo: 'canje',
        ninoId,
        fecha: hora(d, 19, 30),
        titulo: c.titulo,
        icono: c.icono,
        xp: 0,
        minutos: 15 * (((d + n) % 3) + 1),
        duracion: 0,
      });
    }
  });
  return eventos;
}
