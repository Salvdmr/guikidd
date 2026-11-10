import { ColorValue } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { palette } from '@/theme/tokens';

export type NombreNav = 'misiones' | 'libro' | 'trofeo' | 'perfil' | 'casa' | 'checkCirculo' | 'grafico' | 'biblioteca';

type Pieza =
  | { t: 'path'; d: string }
  | { t: 'rect'; x: number; y: number; w: number; h: number; r?: number }
  | { t: 'circle'; cx: number; cy: number; r: number }
  /** Línea gruesa sin relleno (asas, trazos). */
  | { t: 'linea'; d: string; w: number };

type Detalle =
  | { t: 'path'; d: string }
  | { t: 'rect'; x: number; y: number; w: number; h: number; r?: number }
  | { t: 'circle'; cx: number; cy: number; r: number }
  | { t: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
  | { t: 'linea'; d: string; w: number };

/**
 * Íconos de la barra inferior, dibujados para Guikidd: siluetas gruesas con contorno marcado
 * y un "relieve" (la misma forma desplazada abajo a la derecha), como fichas de juego.
 * Cuadrícula de 32 × 32. "piezas" forman la silueta; "detalles" van encima (ventanas, caras, checks).
 */
const ICONOS: Record<NombreNav, { piezas: Pieza[]; detalles: Detalle[] }> = {
  // Modo niño
  misiones: {
    piezas: [
      { t: 'rect', x: 5, y: 4, w: 3.4, h: 24, r: 1.4 },
      { t: 'path', d: 'M8.4 5 L26 5 L21.8 10.6 L26 16.2 L8.4 16.2 Z' },
    ],
    detalles: [{ t: 'circle', cx: 15.2, cy: 10.6, r: 2.2 }],
  },
  libro: {
    piezas: [
      { t: 'path', d: 'M3 8 Q9 5 15.2 8 L15.2 26 Q9 23 3 26 Z' },
      { t: 'path', d: 'M16.8 8 Q23 5 29 8 L29 26 Q23 23 16.8 26 Z' },
    ],
    detalles: [{ t: 'linea', d: 'M6 12.2 L12 11.2 M6 16.2 L12 15.2 M20 11.2 L26 12.2 M20 15.2 L26 16.2', w: 1.7 }],
  },
  trofeo: {
    piezas: [
      { t: 'linea', d: 'M8.5 7.5 H4.8 Q4.6 13.5 9.6 14.6 M22.5 7.5 H26.2 Q26.4 13.5 21.4 14.6', w: 2.4 },
      { t: 'path', d: 'M8 4 H23 V11 Q23 18.4 15.5 18.4 Q8 18.4 8 11 Z' },
      { t: 'rect', x: 13.4, y: 18, w: 4.2, h: 4.4 },
      { t: 'rect', x: 9, y: 22.2, w: 13, h: 5, r: 1.4 },
    ],
    detalles: [{ t: 'path', d: 'M15.5 7 L16.6 9.6 L19.4 9.8 L17.3 11.6 L18 14.3 L15.5 12.8 L13 14.3 L13.7 11.6 L11.6 9.8 L14.4 9.6 Z' }],
  },
  perfil: {
    piezas: [{ t: 'circle', cx: 15.5, cy: 15.5, r: 11.6 }],
    detalles: [
      { t: 'ellipse', cx: 11.6, cy: 12.6, rx: 1.8, ry: 2.5 },
      { t: 'ellipse', cx: 19.4, cy: 12.6, rx: 1.8, ry: 2.5 },
      { t: 'path', d: 'M9.6 17.4 Q15.5 24.6 21.4 17.4 Z' },
    ],
  },
  // Modo tutor
  casa: {
    piezas: [{ t: 'path', d: 'M3.6 15 L15.5 4.6 L27.4 15 L24 15 L24 27 L7 27 L7 15 Z' }],
    detalles: [{ t: 'rect', x: 13, y: 18.6, w: 5, h: 8.4, r: 1 }],
  },
  checkCirculo: {
    piezas: [
      { t: 'path', d: 'M10 18.6 L6.6 27 L11 25.6 L13 29 L15.5 21 Z' },
      { t: 'path', d: 'M21 18.6 L24.4 27 L20 25.6 L18 29 L15.5 21 Z' },
      { t: 'circle', cx: 15.5, cy: 12.8, r: 9.2 },
    ],
    detalles: [{ t: 'linea', d: 'M11.2 13 L14.4 16.2 L20 9.8', w: 2.8 }],
  },
  grafico: {
    piezas: [
      { t: 'rect', x: 3.6, y: 16, w: 6.2, h: 11, r: 1.2 },
      { t: 'rect', x: 12.4, y: 10, w: 6.2, h: 17, r: 1.2 },
      { t: 'rect', x: 21.2, y: 4.6, w: 6.2, h: 22.4, r: 1.2 },
    ],
    detalles: [],
  },
  biblioteca: {
    piezas: [{ t: 'path', d: 'M3 9 Q3 7 5 7 L12 7 L14.6 10 L26 10 Q28 10 28 12 L28 25 Q28 27 26 27 L5 27 Q3 27 3 25 Z' }],
    detalles: [{ t: 'linea', d: 'M15.5 14 V23 M11 18.5 H20', w: 2.8 }],
  },
};

const RELIEVE = 1.8;

function dibujarPieza(p: Pieza, i: number, relleno: ColorValue, linea: ColorValue, conContorno: boolean) {
  const contorno = conContorno ? { stroke: linea, strokeWidth: 1.8, strokeLinejoin: 'round' as const } : {};
  switch (p.t) {
    case 'path':
      return <Path key={i} d={p.d} fill={relleno} {...contorno} />;
    case 'rect':
      return <Rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} rx={p.r ?? 0} fill={relleno} {...contorno} />;
    case 'circle':
      return <Circle key={i} cx={p.cx} cy={p.cy} r={p.r} fill={relleno} {...contorno} />;
    case 'linea':
      return <Path key={i} d={p.d} fill="none" stroke={conContorno ? linea : relleno} strokeWidth={p.w} strokeLinecap="round" strokeLinejoin="round" />;
  }
}

function dibujarDetalle(d: Detalle, i: number, color: ColorValue) {
  switch (d.t) {
    case 'path':
      return <Path key={i} d={d.d} fill={color} />;
    case 'rect':
      return <Rect key={i} x={d.x} y={d.y} width={d.w} height={d.h} rx={d.r ?? 0} fill={color} />;
    case 'circle':
      return <Circle key={i} cx={d.cx} cy={d.cy} r={d.r} fill={color} />;
    case 'ellipse':
      return <Ellipse key={i} cx={d.cx} cy={d.cy} rx={d.rx} ry={d.ry} fill={color} />;
    case 'linea':
      return <Path key={i} d={d.d} fill="none" stroke={color} strokeWidth={d.w} strokeLinecap="round" strokeLinejoin="round" />;
  }
}

/**
 * Elegida: rellena con el color del modo (lila o verde), contorno y relieve oscuros, detalles blancos.
 * Sin elegir: blanca con contorno y relieve grises. Decorativo: la pestaña ya dice su nombre.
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
  /** Sobre un círculo de color: silueta blanca y detalles del color. */
  invertido?: boolean;
}) {
  const icono = ICONOS[nombre];
  const linea = activa ? palette.tinta : palette.gris;
  const relleno = invertido ? palette.blanco : activa ? color : palette.blanco;
  // Detalles blancos sobre el color de la pestaña elegida (se distinguen bien); grises si no está elegida.
  const detalle = invertido ? color : activa ? palette.blanco : linea;
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 32 32" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Relieve: la misma silueta, corrida abajo a la derecha */}
      <G transform={`translate(${RELIEVE} ${RELIEVE})`}>{icono.piezas.map((p, i) => dibujarPieza(p, i, linea, linea, true))}</G>
      <G>{icono.piezas.map((p, i) => dibujarPieza(p, i, relleno, linea, true))}</G>
      <G>{icono.detalles.map((d, i) => dibujarDetalle(d, i, detalle))}</G>
    </Svg>
  );
}
