import { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { palette } from '@/theme/tokens';

export type NombreNav = 'misiones' | 'libro' | 'trofeo' | 'perfil' | 'casa' | 'checkCirculo' | 'grafico' | 'biblioteca';

/**
 * Íconos de la barra inferior: "geometría de las barras".
 * Todos se arman con las piezas del logo de Guikidd: pastillas (rectángulos de puntas redondas)
 * y círculos, con un solo grosor de línea (2,4 en una cuadrícula de 32 × 32) y puntas redondas.
 *  - Misiones: bandera.         - En curso: barra de tiempo que se va llenando.
 *  - Premios: estrella.          - Perfil: el personaje-pastilla con ojos y sonrisa.
 *  - Inicio (tutor): casa con puerta-pastilla.   - Validar: check dentro de un círculo.
 *  - Progreso: las tres barras del logo, de menor a mayor.   - Biblioteca: tres tarjetas-pastilla.
 * Regla para el UI kit: un grosor, esquinas siempre redondas y la pastilla como forma base.
 */
const GROSOR = 2.4;

type Dibujo = (c: ColorValue, relleno: ColorValue) => React.ReactNode;

const linea = (d: string, c: ColorValue, w = GROSOR) => (
  <Path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
);

const ICONOS: Record<NombreNav, Dibujo> = {
  misiones: (c, r) => (
    <>
      <Path d="M10 6 H25 L21.5 11 L25 16 H10 Z" fill={r} />
      {linea('M9 28 V5', c)}
      {linea('M9 6 H25 L21.5 11 L25 16 H9', c)}
    </>
  ),
  libro: (c, r) => (
    <>
      <Rect x={3} y={11} width={26} height={10} rx={5} fill={r} stroke={c} strokeWidth={GROSOR} />
      <Rect x={6.5} y={14.5} width={12} height={3} rx={1.5} fill={c} />
      {linea('M16 4 V7.5 M12 4.5 H20', c, 2.2)}
    </>
  ),
  trofeo: (c, r) => (
    <>
      <Path
        d="M16 3.8 L19.3 10.4 L26.6 11.5 L21.3 16.6 L22.6 23.8 L16 20.4 L9.4 23.8 L10.7 16.6 L5.4 11.5 L12.7 10.4 Z"
        fill={r}
        stroke={c}
        strokeWidth={GROSOR}
        strokeLinejoin="round"
      />
      {linea('M11 28.5 H21', c)}
    </>
  ),
  // El personaje-pastilla de cuerpo entero, como los de la web: "este eres tú en Guikidd".
  perfil: (c, r) => (
    <>
      <Rect x={9} y={3} width={14} height={26} rx={7} fill={r} stroke={c} strokeWidth={GROSOR} />
      <Circle cx={13.3} cy={11} r={1.6} fill={c} />
      <Circle cx={18.7} cy={11} r={1.6} fill={c} />
      {linea('M12.8 16.2 Q16 19 19.2 16.2', c, 2.2)}
    </>
  ),
  casa: (c, r) => (
    <>
      <Path d="M5 14.5 L16 5 L27 14.5 V27 H5 Z" fill={r} />
      {linea('M4 14.5 L16 4 L28 14.5 V26 Q28 28 26 28 H6 Q4 28 4 26 Z', c)}
      <Rect x={12.5} y={17} width={7} height={11} rx={3.5} fill="none" stroke={c} strokeWidth={GROSOR} />
    </>
  ),
  checkCirculo: (c, r) => (
    <>
      <Rect x={4} y={4} width={24} height={24} rx={12} fill={r} stroke={c} strokeWidth={GROSOR} />
      {linea('M10.5 16.5 L14.5 20.5 L22 12', c, 2.8)}
    </>
  ),
  grafico: (c, r) => (
    <>
      <Rect x={3.5} y={17} width={6.5} height={11.5} rx={3.25} fill={r} stroke={c} strokeWidth={2.2} />
      <Rect x={12.75} y={10.5} width={6.5} height={18} rx={3.25} fill={r} stroke={c} strokeWidth={2.2} />
      <Rect x={22} y={3.5} width={6.5} height={25} rx={3.25} fill={r} stroke={c} strokeWidth={2.2} />
    </>
  ),
  biblioteca: (c, r) => (
    <>
      <Rect x={9} y={3.5} width={19} height={7} rx={3.5} fill="none" stroke={c} strokeWidth={2.2} opacity={0.55} />
      <Rect x={6.5} y={12.5} width={21.5} height={7} rx={3.5} fill="none" stroke={c} strokeWidth={2.2} opacity={0.8} />
      <Rect x={4} y={21.5} width={24} height={7} rx={3.5} fill={r} stroke={c} strokeWidth={GROSOR} />
    </>
  ),
};

/** Color de relleno suave a partir del color de la sección (#RRGGBB → con transparencia). */
function suave(color: ColorValue) {
  return typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? `${color}38` : 'none';
}

/**
 * Sin elegir: línea gris. Elegida: línea del color de la sección con un relleno suave.
 * Sobre el círculo de color (invertido): línea blanca, sin relleno.
 * Decorativo: la pestaña ya dice su nombre.
 */
export function IconoNav({
  nombre,
  color,
  activa,
  tamano = 30,
  invertido = false,
}: {
  nombre: NombreNav;
  color: ColorValue;
  activa: boolean;
  tamano?: number;
  /** Sobre un círculo de color: línea blanca. */
  invertido?: boolean;
}) {
  const trazo = invertido ? palette.blanco : activa ? color : palette.tintaSuave;
  const relleno = !invertido && activa ? suave(color) : 'none';
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 32 32" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {ICONOS[nombre](trazo, relleno)}
    </Svg>
  );
}
