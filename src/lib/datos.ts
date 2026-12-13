import { claveDia, diasAtras } from '@/lib/tiempo';

/**
 * Tipos de la familia y datos de ejemplo (los del prototipo guikidd/index.html, más una semana
 * de historial generada a partir de la fecha de hoy para que las estadísticas se vean vivas).
 * Fase 3: estos datos vendrán de Supabase en vez de estar escritos aquí.
 */

export type EstadoMision = 'disponible' | 'en_curso' | 'enviada' | 'aprobada';

export type Categoria = 'Cognitiva' | 'Física' | 'Hogar' | 'Creativa' | 'Social';

export type Paso = {
  id: string;
  texto: string;
  hecho: boolean;
  /** Si el paso tiene cantidad ("escribir 5 pistas"): cuántas lleva el niño (ver guias.ts). */
  contados?: number;
};

/**
 * Evidencia que el niño entrega al terminar una misión, para que el tutor la revise antes de aprobar:
 * una foto (guardada solo en este teléfono, ver evidencia.ts) o el aviso de que se la mostrará en persona.
 */
export type Evidencia = { tipo: 'foto'; archivo: string } | { tipo: 'enPersona' };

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
  /** "Antes de empezar" que escribió el tutor (si falta, se usa la de guias.ts). */
  preparar?: string[];
  /** Cosas de "Antes de empezar" que el niño ya tiene listas (posiciones en la lista). */
  preparados?: number[];
  /** Lo que el niño entregó al enviarla (foto o "en persona"). Se quita al deshacer, al devolverla o al renovarse. */
  evidencia?: Evidencia;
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
  /**
   * Apps que más usa y que el tutor dejó "por ganar": se abren con minutos ganados.
   * El bloqueo real lo hace el tutor en Tiempo en pantalla (iPhone) o Family Link (Android);
   * Guikidd lo guía (ver apps-por-ganar.tsx). Si falta, se usan las apps de ejemplo (APPS_OCIO).
   */
  appsCandado?: AppOcio[];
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

/**
 * Bloque de minutos que cuesta abrir una app por ganar: 15, porque es lo mínimo que se puede
 * aprobar en "Pedir más tiempo" de Tiempo en pantalla. Así lo que el niño canjea calza con lo que el tutor da.
 */
export const BLOQUE_POR_GANAR = 15;

/** Apps que suelen usar más los niños: el tutor elige de aquí cuáles quedan por ganar (o escribe otra). */
export const APPS_CONOCIDAS: AppOcio[] = [
  { id: 'youtube', nombre: 'YouTube', icono: '▶️', categoria: 'Videos', costo: BLOQUE_POR_GANAR },
  { id: 'youtube-kids', nombre: 'YouTube Kids', icono: '📺', categoria: 'Videos', costo: BLOQUE_POR_GANAR },
  { id: 'tiktok', nombre: 'TikTok', icono: '🎵', categoria: 'Videos cortos', costo: BLOQUE_POR_GANAR },
  { id: 'roblox', nombre: 'Roblox', icono: '🧱', categoria: 'Juego', costo: BLOQUE_POR_GANAR },
  { id: 'minecraft', nombre: 'Minecraft', icono: '⛏️', categoria: 'Juego', costo: BLOQUE_POR_GANAR },
  { id: 'free-fire', nombre: 'Free Fire', icono: '🔥', categoria: 'Juego', costo: BLOQUE_POR_GANAR },
  { id: 'brawl-stars', nombre: 'Brawl Stars', icono: '⭐', categoria: 'Juego', costo: BLOQUE_POR_GANAR },
  { id: 'netflix', nombre: 'Netflix', icono: '🎬', categoria: 'Series', costo: BLOQUE_POR_GANAR },
  { id: 'whatsapp', nombre: 'WhatsApp', icono: '💬', categoria: 'Mensajes', costo: BLOQUE_POR_GANAR },
  { id: 'instagram', nombre: 'Instagram', icono: '📷', categoria: 'Red social', costo: BLOQUE_POR_GANAR },
];

function appsDeEjemplo(...ids: string[]): AppOcio[] {
  return APPS_CONOCIDAS.filter((a) => ids.includes(a.id));
}

export const NINOS: Record<string, Nino> = {
  mateo: { id: 'mateo', nombre: 'Mateo', edad: 8, avatar: '👦🏻', xp: 320, minutos: 45, gustos: ['Ciencia', 'Deportes'], appsCandado: appsDeEjemplo('youtube', 'roblox') },
  rafael: { id: 'rafael', nombre: 'Rafael', edad: 10, avatar: '🧑🏽', xp: 540, minutos: 30, gustos: ['Construir', 'Música'], appsCandado: appsDeEjemplo('minecraft', 'youtube') },
  sofia: { id: 'sofia', nombre: 'Sofía', edad: 7, avatar: '👧🏻', xp: 210, minutos: 50, gustos: ['Animales', 'Manualidades'], appsCandado: appsDeEjemplo('youtube-kids') },
};

/** Misión de ejemplo: en vez de la fecha guarda cuántos minutos atrás cambió (se calcula al cargar). */
type MisionEjemplo = Omit<Mision, 'actualizadaEn' | 'duracion' | 'frecuencia' | 'dias' | 'dia'> & { minutosAtras: number };

const MISIONES_EJEMPLO: MisionEjemplo[] = [
  // Cada niño: 2 misiones por hacer (una en curso y otra por empezar) y 1 ya enviada,
  // para que el tutor tenga qué aprobar. Actividades sin pantallas con un "momento wow",
  // inspiradas en guías de UNICEF, Qustodio y Guía Infantil.
  {
    id: 1,
    ninoId: 'mateo',
    titulo: 'Volcán en erupción',
    subtitulo: 'Experimento con bicarbonato y vinagre',
    categoria: 'Cognitiva',
    icono: '🌋',
    xp: 60,
    minutos: 25,
    estado: 'en_curso',
    validacion: 'Tutor (1 toque)',
    audio:
      '¡Hola Mateo! Hoy eres científico. Arma un volcán en una bandeja, échale bicarbonato y luego vinagre con colorante, ¡y mira cómo hace erupción! Al final cuéntale a tu tutor qué pasó.',
    dato: 'La espuma sale porque el vinagre y el bicarbonato forman un gas: el mismo que hace burbujas en las bebidas.',
    pasos: pasos(
      ['Reunir bicarbonato, vinagre y colorante', true],
      ['Armar el volcán en una bandeja', false],
      ['¡Hacerlo erupcionar y contar qué pasó!', false],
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
    titulo: 'Circuito ninja',
    subtitulo: 'Cinco estaciones y un cronómetro',
    categoria: 'Física',
    icono: '🥷',
    xp: 70,
    minutos: 25,
    estado: 'disponible',
    validacion: 'Tutor (1 toque)',
    audio:
      'Arma un circuito ninja con cinco estaciones: saltar cojines, pasar bajo las sillas, gatear por un túnel. Recórrelo tres veces con cronómetro y trata de superar tu mejor tiempo.',
    dato: 'Pídele a alguien de tu familia que también lo intente: ¿quién es el ninja más rápido?',
    pasos: pasos(
      ['Armar 5 estaciones con cojines y sillas', false],
      ['Recorrerlo 3 veces con cronómetro', false],
      ['Superar tu mejor tiempo', false],
    ),
    minutosAtras: 120,
  },
  {
    id: 5,
    ninoId: 'rafael',
    titulo: 'Búsqueda del tesoro',
    subtitulo: 'Pistas escondidas para Sofía',
    categoria: 'Social',
    icono: '🗺️',
    xp: 60,
    minutos: 25,
    estado: 'en_curso',
    validacion: 'Tutor (1 toque)',
    audio:
      '¡Hola Rafael! Hoy eres el maestro del tesoro. Elige un tesoro, escribe cinco pistas y escóndelas por la casa. Después guía a Sofía de pista en pista hasta que lo encuentre.',
    dato: 'Las mejores pistas son acertijos: "Me abro para guardar ropa y tengo dos puertas".',
    pasos: pasos(
      ['Elegir un tesoro y escribir 5 pistas', true],
      ['Esconder las pistas por la casa', true],
      ['Guiar a Sofía hasta encontrarlo', false],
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
    titulo: 'Auto a globo',
    subtitulo: 'Constrúyelo y mide hasta dónde llega',
    categoria: 'Cognitiva',
    icono: '🎈',
    xp: 70,
    minutos: 30,
    estado: 'disponible',
    validacion: 'Tutor (1 toque)',
    audio:
      'Construye un auto con una caja, cuatro tapas de botella, dos bombillas y un globo. Ínflalo, suéltalo en el pasillo y mide hasta dónde llega. ¿Puedes hacer que llegue más lejos?',
    dato: 'El aire que sale del globo empuja el auto hacia el lado contrario: así también despegan los cohetes.',
    pasos: pasos(
      ['Armarlo con caja, tapas, bombillas y un globo', false],
      ['Lanzarlo en el pasillo', false],
      ['Medir hasta dónde llegó y mejorarlo', false],
    ),
    minutosAtras: 120,
  },
  {
    id: 6,
    ninoId: 'sofia',
    titulo: 'Safari de bichitos',
    subtitulo: 'Lupa, patio y cuaderno de naturaleza',
    categoria: 'Física',
    icono: '🐞',
    xp: 60,
    minutos: 25,
    estado: 'en_curso',
    validacion: 'Tutor (1 toque)',
    audio:
      '¡Hola Sofi! Hoy eres exploradora. Sal al patio o a la plaza con una lupa, busca cinco bichitos distintos y dibújalos en tu cuaderno de naturaleza.',
    dato: 'Las chinitas tienen manchas de colores para avisar a los pájaros que no son ricas.',
    pasos: pasos(
      ['Salir al patio o la plaza con una lupa', true],
      ['Encontrar 5 bichitos distintos', true],
      ['Dibujarlos en tu cuaderno de naturaleza', false],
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
    titulo: 'Teatro de títeres',
    subtitulo: 'Títeres de calcetín y un cuento inventado',
    categoria: 'Creativa',
    icono: '🎭',
    xp: 55,
    minutos: 25,
    estado: 'disponible',
    validacion: 'Tutor (1 toque)',
    audio:
      'Haz dos títeres con calcetines viejos, botones y lana. Inventa un cuento cortito y preséntaselo a tu familia detrás del sillón.',
    dato: 'Cambia la voz para cada títere: así el público sabe quién está hablando.',
    pasos: pasos(
      ['Hacer 2 títeres con calcetines y botones', false],
      ['Inventar un cuento corto', false],
      ['Presentarlo a la familia', false],
    ),
    minutosAtras: 120,
  },
];
/** Hábitos diarios del ejemplo (todos los días). El 4 quedó sin hacer ayer: aparece en "Pendiente de ayer". */
const DIARIAS_EJEMPLO = new Set<number>();
/** Ninguna misión de ejemplo quedó pendiente de ayer (las del ejemplo son de hoy). */
const PENDIENTE_AYER_EJEMPLO = -1;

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
