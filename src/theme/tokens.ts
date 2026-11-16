/**
 * Tokens de diseño de Guikidd.
 * Todos los colores, tipografías, espacios y radios de la app salen de aquí.
 * Si quieres cambiar un color en toda la app, cámbialo solo en este archivo.
 * Valores tomados del prototipo y alineados con la web de Guikidd (guikidd-web.vercel.app):
 * mismos tonos cálidos, tarjetas planas sin sombra, esquinas grandes y botones en píldora.
 */

export const palette = {
  // Marca
  lila: '#7F77DD', // modo niño: fondos de íconos y detalles (nunca bajo texto blanco)
  verde: '#1D9E75', // modo tutor: detalles y bordes
  ambar: '#EF9F27', // recompensas: detalles (nunca bajo texto blanco)
  coral: '#D85A30', // alertas no punitivas
  azul: '#378ADD', // datos y reportes

  // Variantes oscuras: texto pequeño, íconos y fondos de botones con texto blanco (≥ 4.5:1)
  lilaOscuro: '#534AB7', // 6.9:1 con blanco (morado oscuro de la web)
  verdeOscuro: '#13775A', // 5.5:1 con blanco (verde oscuro de la web)
  ambarOscuro: '#8A5300', // 5.6:1 sobre ámbar claro (ámbar oscuro de la web)
  ambarMedio: '#B45309', // 5.0:1 con blanco
  ambarProfundo: '#451A03', // texto sobre amarillo
  ambarTexto: '#6B4100', // texto sobre ámbar claro (7.8:1)
  coralOscuro: '#A8401C',
  esmeraldaOscuro: '#0B5E46', // 6.4:1 sobre esmeralda claro
  esmeraldaTexto: '#08513C',

  // Variantes claras: fondos de chips y tarjetas
  lilaClaro: '#EEEDFB',
  lilaSuave: '#DCD9F6', // bordes decorativos en modo niño
  lilaNiebla: '#F4F3FC', // fondo de la celebración
  verdeClaro: '#E8F5F0',
  verdeSuave: '#C9E9DC', // bordes decorativos en modo tutor
  ambarClaro: '#FDF0D9',
  ambarFondo: '#FEF8EC',
  ambarSuave: '#F7C873', // bordes y fondos de avisos ámbar
  ambarBorde: '#F7C873',
  coralClaro: '#FDF0EB',
  coralBorde: '#FED7AA',
  esmeraldaClaro: '#D7EFE5',
  esmeraldaFondo: '#EEF7F2',
  esmeraldaBorde: '#8FD1B7',
  azulClaro: '#EBF3FB',
  azulBorde: '#BCD5EE',
  azulOscuro: '#2A66A8', // 5.9:1 con blanco (azul oscuro de la web)
  rosaClaro: '#FDF2F8',
  rosaBorde: '#FBCFE8',
  rosaOscuro: '#9D174D', // 7.9:1 con blanco

  // Degradados (tarjetas destacadas). El texto blanco se mide contra el color más claro.
  lilaHeroInicio: '#6D63D6', // blanco 4.8:1
  lilaHeroFin: '#5248B5',
  // Sombras sólidas de los botones del niño (se hunden al presionar)
  lilaProfundo: '#3F3889',
  lilaBase: '#C9C4F2',
  verdeHeroFin: '#0E5C43',
  ninoTarjeta: ['#EEEDFB', '#EEEDFB', '#E7E5F9'] as const,
  ninoTarjetaBorde: '#B5B0EE',
  tutorTarjeta: ['#E8F5F0', '#E8F5F0', '#DDF0E8'] as const,
  tutorTarjetaBorde: '#8FD1B7',
  estrella: ['#FBBF24', '#FEF08A'] as const,
  ondaEstrella: 'rgba(252, 211, 77, 0.45)',

  // Estandarte del explorador (franja oscura bajo la cinta). Blanco sobre la franja ≥ 12:1.
  estandarteFranja: '#2E2A5C',
  estandarteFranjaFin: '#1E1B3F',
  estandarteTitulo: '#D9D4FF', // ≥ 8:1 sobre la franja
  blancoTenue: 'rgba(255, 255, 255, 0.2)', // pista de barras sobre fondos oscuros

  // Neutros cálidos, los mismos de la web (ajustados para contraste AA)
  fondo: '#F5F1E4', // fondo de la app: crema de la web
  campo: '#EFEADC', // pistas de barras y controles apagados (arena suave)
  borde: '#E0DBCE', // bordes decorativos y divisores (no de controles)
  bordeControl: '#858072', // bordes de controles y campos: ≥ 3:1 sobre crema, blanco y campo (WCAG 1.4.11)
  blanco: '#FFFFFF',
  tinta: '#2C2C2A', // títulos y texto principal (12.4:1 sobre crema)
  tintaSuave: '#55544D', // texto secundario (6.7:1 sobre crema)
  gris: '#63625A', // texto de ayuda: 6.1:1 sobre blanco, 5.4:1 sobre crema (y ≥ 4.5:1 sobre el fondo estampado)

  // Capas translúcidas
  velo: 'rgba(44, 44, 42, 0.55)', // detrás de las ventanas emergentes
  aviso: 'rgba(44, 44, 42, 0.96)', // fondo del aviso flotante
  sombraClara: 'rgba(0, 0, 0, 0.2)', // pastillas y cajas sobre tarjetas de color (oscurece: blanco ≥ 7:1)
  blancoVelado: 'rgba(255, 255, 255, 0.9)', // cajas blancas sobre degradados claros
} as const;

/** Colores por rol: los componentes usan estos nombres, no los de la paleta. */
export const colors = {
  fondo: palette.fondo,
  superficie: palette.blanco,
  campo: palette.campo,
  borde: palette.borde,
  /** Borde de campos y controles: ≥ 3:1 contra el fondo (WCAG 1.4.11). */
  bordeControl: palette.bordeControl,
  texto: palette.tinta,
  textoSecundario: palette.tintaSuave,
  textoAyuda: palette.gris,
  error: palette.coralOscuro,
  errorFondo: palette.coralClaro,
  foco: palette.lilaOscuro,
  /** Foco de los campos de texto (formularios del tutor): verde del Modo Tutor. */
  focoTutor: palette.verdeOscuro,
} as const;

/** Cada modo de la app tiene su color principal. */
export const modos = {
  nino: {
    principal: palette.lila,
    /** Fondo de botones con texto blanco (6.0:1). */
    boton: palette.lilaOscuro,
    texto: palette.lilaOscuro,
    suave: palette.lilaClaro,
    borde: palette.lilaSuave,
  },
  tutor: {
    principal: palette.verde,
    /** Fondo de botones con texto blanco (5.3:1). */
    boton: palette.verdeOscuro,
    texto: palette.verdeOscuro,
    suave: palette.verdeClaro,
    borde: palette.verdeSuave,
  },
} as const;

export type Modo = keyof typeof modos;

/** Familias tipográficas (deben coincidir con las fuentes cargadas en _layout.tsx). */
export const fonts = {
  titulo: 'Nunito_900Black',
  tituloBold: 'Nunito_800ExtraBold',
  ninoTexto: 'Nunito_700Bold',
  ninoSemi: 'Nunito_600SemiBold',
  ninoRegular: 'Nunito_400Regular',
  cuerpo: 'DMSans_400Regular',
  cuerpoMedio: 'DMSans_500Medium',
  cuerpoBold: 'DMSans_700Bold',
} as const;

/** Escala de texto general (modo tutor y pantallas compartidas). */
export const text = {
  display: { fontFamily: fonts.titulo, fontSize: 34, lineHeight: 40 },
  h1: { fontFamily: fonts.titulo, fontSize: 28, lineHeight: 34 },
  h2: { fontFamily: fonts.tituloBold, fontSize: 22, lineHeight: 28 },
  h3: { fontFamily: fonts.tituloBold, fontSize: 18, lineHeight: 24 },
  cuerpo: { fontFamily: fonts.cuerpo, fontSize: 16, lineHeight: 24 },
  cuerpoBold: { fontFamily: fonts.cuerpoBold, fontSize: 16, lineHeight: 24 },
  etiqueta: { fontFamily: fonts.cuerpoBold, fontSize: 15, lineHeight: 20 },
  ayuda: { fontFamily: fonts.cuerpo, fontSize: 14, lineHeight: 20 },
  boton: { fontFamily: fonts.cuerpoBold, fontSize: 19, lineHeight: 24 },
} as const;

/**
 * Escala de texto del modo niño (todo en Nunito, como el prototipo).
 * Ningún texto baja de 16 px: los niños de 6–12 años necesitan letras cómodas.
 */
export const textNino = {
  // Jerarquía de pesos: solo los títulos van muy gruesos; el texto de lectura es liviano.
  display: { fontFamily: fonts.titulo, fontSize: 30, lineHeight: 36 }, // 900 Black
  h1: { fontFamily: fonts.titulo, fontSize: 26, lineHeight: 32 }, // 900 Black
  h2: { fontFamily: fonts.tituloBold, fontSize: 21, lineHeight: 27 }, // 800 ExtraBold
  h3: { fontFamily: fonts.ninoTexto, fontSize: 18, lineHeight: 24 }, // 700 Bold (títulos de tarjeta)
  cuerpo: { fontFamily: fonts.ninoRegular, fontSize: 16, lineHeight: 23 }, // 400 Regular (lectura)
  cuerpoBold: { fontFamily: fonts.ninoTexto, fontSize: 16, lineHeight: 22 }, // 700 Bold (énfasis)
  etiqueta: { fontFamily: fonts.ninoSemi, fontSize: 16, lineHeight: 22 }, // 600 SemiBold (etiquetas)
  /** Lo más pequeño del modo niño: pastillas y sobretítulos. */
  mini: { fontFamily: fonts.ninoSemi, fontSize: 16, lineHeight: 20 }, // 600 SemiBold
  boton: { fontFamily: fonts.tituloBold, fontSize: 18, lineHeight: 24 }, // 800 ExtraBold
} as const;

/** Escala de texto del modo tutor (DM Sans: limpia y profesional, como el prototipo). */
export const textTutor = {
  h1: { fontFamily: fonts.cuerpoBold, fontSize: 24, lineHeight: 30 },
  h2: { fontFamily: fonts.cuerpoBold, fontSize: 18, lineHeight: 24 },
  h3: { fontFamily: fonts.cuerpoBold, fontSize: 15, lineHeight: 20 },
  cifra: { fontFamily: fonts.cuerpoBold, fontSize: 22, lineHeight: 28 },
  cuerpo: { fontFamily: fonts.cuerpo, fontSize: 14, lineHeight: 20 },
  cuerpoMedio: { fontFamily: fonts.cuerpoMedio, fontSize: 14, lineHeight: 20 },
  etiqueta: { fontFamily: fonts.cuerpoBold, fontSize: 13, lineHeight: 18 },
  mini: { fontFamily: fonts.cuerpoMedio, fontSize: 12, lineHeight: 16 },
  boton: { fontFamily: fonts.cuerpoBold, fontSize: 16, lineHeight: 22 },
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

/** Esquinas grandes como en la web: tarjetas 32, tarjetas destacadas 44, botones y chips en píldora. */
export const radius = { sm: 16, md: 24, lg: 32, xl: 44, pill: 999 } as const;

/** Área táctil mínima (pautas de Apple y Google, y recomendada para niños). */
export const touch = { min: 48 } as const;

/** Ancho a partir del cual la app usa diseño de dos columnas (tablet u horizontal). */
export const breakpoints = { ancho: 760 } as const;

/**
 * Tarjetas planas, como en la web: blanco sobre crema, sin sombra.
 * Se mantiene el nombre para no tocar cada tarjeta; las capas flotantes (ventanas, avisos,
 * barra de pestañas) definen su propia sombra.
 */
export const sombra = {
  shadowColor: '#2C2C2A',
  shadowOpacity: 0,
  shadowRadius: 0,
  shadowOffset: { width: 0, height: 0 },
  elevation: 0,
} as const;

/**
 * Color de cada tipo de misión (Nueva misión, ideas recomendadas y vista previa).
 * - fondo y borde: decorativos, muy suaves.
 * - fuerte: relleno de la opción elegida, con texto blanco ≥ 4.5:1.
 * - texto: texto e íconos sobre "fondo", ≥ 4.5:1.
 * El coral queda fuera a propósito: en la app significa "alerta" (pendiente, eliminar).
 * El color nunca va solo: el tipo siempre se escribe (WCAG 1.4.1).
 */
export const colorCategoria = {
  Física: { fondo: palette.esmeraldaFondo, borde: palette.esmeraldaBorde, fuerte: palette.verdeOscuro, texto: palette.esmeraldaOscuro },
  Creativa: { fondo: palette.ambarFondo, borde: palette.ambarSuave, fuerte: palette.ambarMedio, texto: palette.ambarTexto },
  Cognitiva: { fondo: palette.lilaNiebla, borde: palette.lilaSuave, fuerte: palette.lilaOscuro, texto: palette.lilaOscuro },
  Social: { fondo: palette.rosaClaro, borde: palette.rosaBorde, fuerte: palette.rosaOscuro, texto: palette.rosaOscuro },
  Hogar: { fondo: palette.azulClaro, borde: palette.azulBorde, fuerte: palette.azulOscuro, texto: palette.azulOscuro },
} as const satisfies Record<string, { fondo: string; borde: string; fuerte: string; texto: string }>;
