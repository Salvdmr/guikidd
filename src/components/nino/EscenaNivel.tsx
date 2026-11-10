import { ReactNode } from 'react';
import { ImageSourcePropType } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Image, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

/**
 * Ilustraciones finales por nivel. Para usar una, agrégala aquí y reemplaza al dibujo de ese nivel:
 *   1: require('../../../assets/images/escena-1.png'),
 * Proporción recomendada: 8:3 (por ejemplo, 1600 × 600 px). Se recorta sola con la forma de la cinta.
 * Dejar libres el centro (avatar) y la esquina superior derecha (botón Cambiar).
 */
const ILUSTRACIONES: Partial<Record<number, ImageSourcePropType>> = {};

const ANCHO = 400;
const ALTO = 150;
/** Cinta con la punta recortada a la derecha. */
const CINTA = `M0,0 H${ANCHO} L${ANCHO - 34},${ALTO / 2} L${ANCHO},${ALTO} H0 Z`;

/** Colores de cada cielo. Son decorativos: nunca llevan texto encima sin su propio fondo. */
const CIELOS: Record<number, [string, string]> = {
  1: ['#A9E4F5', '#E6F8D9'],
  2: ['#BFD7FF', '#F2E6FF'],
  3: ['#FFD9A8', '#BDEBF7'],
  4: ['#7FCBFF', '#E2F6FF'],
  5: ['#21155C', '#5A2AA0'],
};

/**
 * Paisaje del estandarte: cambia con el nivel y le da al niño una meta visual.
 * 1 bosque · 2 montañas · 3 mar · 4 cielo con globos · 5 espacio.
 * Decorativo: VoiceOver no lo lee (el nivel se dice en el texto del estandarte).
 */
export function EscenaNivel({
  nivel,
  id,
  recuadro = false,
}: {
  nivel: number;
  id: string;
  /** Recuadro redondeado sin marco (tablero de la misión), en vez de la cinta del estandarte. */
  recuadro?: boolean;
}) {
  const n = Math.max(1, Math.min(5, nivel));
  const ilustracion = ILUSTRACIONES[n];
  const [arriba, abajo] = CIELOS[n];
  const idCinta = `cinta-${id}`;
  const idCielo = `cielo-${id}`;

  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${ANCHO} ${ALTO}`}
      preserveAspectRatio="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Defs>
        <ClipPath id={idCinta}>
          {recuadro ? <Rect width={ANCHO} height={ALTO} rx={18} /> : <Path d={CINTA} />}
        </ClipPath>
        <LinearGradient id={idCielo} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={arriba} />
          <Stop offset="1" stopColor={abajo} />
        </LinearGradient>
      </Defs>
      <G clipPath={`url(#${idCinta})`}>
        <Rect width={ANCHO} height={ALTO} fill={`url(#${idCielo})`} />
        {ilustracion ? (
          <Image href={ilustracion} width={ANCHO} height={ALTO} preserveAspectRatio="xMidYMid slice" />
        ) : (
          DIBUJOS[n]
        )}
      </G>
      {/* Marco de la cinta */}
      {!recuadro && <Path d={CINTA} fill="none" stroke="#2E2A5C" strokeWidth={6} />}
    </Svg>
  );
}

function Arbol({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <G>
      <Rect x={x - r * 0.14} y={y} width={r * 0.28} height={r * 0.9} fill="#8A5A36" />
      <Circle cx={x} cy={y - r * 0.2} r={r * 0.75} fill="#3FA66B" />
      <Circle cx={x - r * 0.45} cy={y + r * 0.1} r={r * 0.5} fill="#55B97D" />
      <Circle cx={x + r * 0.45} cy={y + r * 0.1} r={r * 0.5} fill="#2F9460" />
    </G>
  );
}

function Nube({ x, y, e = 1 }: { x: number; y: number; e?: number }) {
  return (
    <G fill="#FFFFFF" opacity={0.92}>
      <Ellipse cx={x} cy={y} rx={24 * e} ry={10 * e} />
      <Circle cx={x - 10 * e} cy={y - 6 * e} r={9 * e} />
      <Circle cx={x + 8 * e} cy={y - 8 * e} r={11 * e} />
    </G>
  );
}

function Globo({ x, y, r, color, franja }: { x: number; y: number; r: number; color: string; franja: string }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={color} />
      <Ellipse cx={x} cy={y} rx={r * 0.4} ry={r} fill={franja} />
      <Path d={`M${x - r * 0.5},${y + r * 0.85} L${x - r * 0.2},${y + r * 1.5} M${x + r * 0.5},${y + r * 0.85} L${x + r * 0.2},${y + r * 1.5}`} stroke="#6B4A2F" strokeWidth={1} />
      <Rect x={x - r * 0.25} y={y + r * 1.5} width={r * 0.5} height={r * 0.35} rx={2} fill="#8A5A36" />
    </G>
  );
}

const ESTRELLAS: [number, number, number][] = [
  [62, 52, 1.1], [128, 42, 1], [168, 16, 1.2], [214, 32, 1.5], [252, 14, 1],
  [288, 44, 1.3], [320, 18, 1.1], [352, 60, 1], [40, 92, 1.2], [112, 84, 1], [300, 92, 1.2], [72, 124, 1],
];

const DIBUJOS: Record<number, ReactNode> = {
  // Nivel 1: bosque
  1: (
    <G>
      <Circle cx={340} cy={52} r={18} fill="#FFE27A" />
      <Nube x={286} y={46} e={0.8} />
      <Path d="M0,104 Q90,68 200,100 T400,92 V150 H0 Z" fill="#8FD694" />
      <Arbol x={48} y={92} r={24} />
      <Arbol x={106} y={102} r={18} />
      <Arbol x={304} y={94} r={22} />
      <Arbol x={350} y={104} r={16} />
      <Path d="M0,130 Q120,106 240,128 T400,122 V150 H0 Z" fill="#5FBF7A" />
    </G>
  ),
  // Nivel 2: montañas
  2: (
    <G>
      <Circle cx={282} cy={46} r={15} fill="#FFF2B0" />
      <Nube x={356} y={46} e={0.7} />
      <Polygon points="0,150 72,58 150,150" fill="#8C8FD9" />
      <Polygon points="72,58 54,81 66,76 74,86 84,76 92,84" fill="#FFFFFF" />
      <Polygon points="240,150 318,46 400,150" fill="#7777CC" />
      <Polygon points="318,46 298,73 312,67 320,78 330,68 340,76" fill="#FFFFFF" />
      <Polygon points="110,150 196,70 284,150" fill="#A5A2E6" />
      <Polygon points="196,70 178,87 190,83 198,92 208,83 216,88" fill="#FFFFFF" />
      <Path d="M0,134 Q110,114 220,132 T400,126 V150 H0 Z" fill="#6FBF8B" />
    </G>
  ),
  // Nivel 3: mar con un barco
  3: (
    <G>
      <Circle cx={72} cy={86} r={30} fill="#FFC56B" />
      <Nube x={196} y={30} e={0.8} />
      <Nube x={352} y={50} e={0.8} />
      <Rect y={92} width={ANCHO} height={58} fill="#4DB6D9" />
      <Path d="M0,104 Q25,96 50,104 T100,104 T150,104 T200,104 T250,104 T300,104 T350,104 T400,104 V150 H0 Z" fill="#37A2C9" />
      <Path d="M0,124 Q25,116 50,124 T100,124 T150,124 T200,124 T250,124 T300,124 T350,124 T400,124 V150 H0 Z" fill="#2A8DB5" />
      <G>
        <Path d="M280,92 H340 L328,110 H292 Z" fill="#A5522F" />
        <Rect x={308} y={50} width={3} height={42} fill="#6B4A2F" />
        <Polygon points="311,52 338,84 311,84" fill="#FFFFFF" />
        <Polygon points="308,58 288,84 308,84" fill="#FFE27A" />
      </G>
    </G>
  ),
  // Nivel 4: cielo con globos
  4: (
    <G>
      <Nube x={42} y={112} e={1.2} />
      <Nube x={196} y={126} e={1.3} />
      <Nube x={366} y={116} e={1.1} />
      <Globo x={88} y={74} r={18} color="#FF8A7A" franja="#FFD27A" />
      <Globo x={312} y={60} r={24} color="#8E7BEF" franja="#FFD27A" />
      <Globo x={358} y={90} r={12} color="#5FD0A5" franja="#E6FFF4" />
    </G>
  ),
  // Nivel 5: espacio
  5: (
    <G>
      {ESTRELLAS.map(([x, y, r]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#FFFFFF" />
      ))}
      <Circle cx={320} cy={70} r={30} fill="#F2A65A" />
      <Path d="M296,66 Q320,60 344,70" stroke="#D98644" strokeWidth={4} fill="none" />
      <Path d="M296,82 Q320,76 346,84" stroke="#D98644" strokeWidth={3} fill="none" />
      <Ellipse cx={320} cy={70} rx={50} ry={10} fill="none" stroke="#FFE27A" strokeWidth={3} />
      <Circle cx={70} cy={96} r={15} fill="#E8E4FF" />
      <Circle cx={65} cy={92} r={3} fill="#C7BFEF" />
      <Circle cx={75} cy={101} r={2.4} fill="#C7BFEF" />
    </G>
  ),
};
