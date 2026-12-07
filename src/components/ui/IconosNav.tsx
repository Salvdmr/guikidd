import { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { palette } from '@/theme/tokens';

export type NombreNav = 'misiones' | 'libro' | 'trofeo' | 'perfil' | 'casa' | 'checkCirculo' | 'grafico' | 'biblioteca';

/**
 * Forma de un ícono: "f" se rellena; "l" es una línea gruesa sin relleno (asas, checks, el "+").
 * Las piezas de "cuerpo" van en arena con contorno gris; los "detalles" llevan un color de la marca.
 */
type Trazo = ['f' | 'l', string];
type Detalle = ['f' | 'l', string, string];

/**
 * Íconos de la barra inferior, dibujados para Guikidd con el mismo lenguaje de la app y la web:
 * planos, esquinas redondeadas, contorno suave y un detalle en lila, verde o ámbar.
 * "Progreso" son las tres barras de la marca, de menor a mayor. Cuadrícula de 24 × 24.
 */
const ICONOS: Record<NombreNav, { cuerpo: Trazo[]; detalles: Detalle[] }> = {
  // Modo niño
  misiones: {
    cuerpo: [['f', 'M5 4.2 Q5 3 6.1 3 Q7.2 3 7.2 4.2 V21 H5 Z']],
    detalles: [['f', 'M7.2 4.2 H19 L16 8.4 L19 12.6 H7.2 Z', palette.lila]],
  },
  libro: {
    cuerpo: [['f', 'M3 6 Q7.4 4 11.2 6 V19.6 Q7.4 17.6 3 19.6 Z']],
    detalles: [['f', 'M12.8 6 Q16.6 4 21 6 V19.6 Q16.6 17.6 12.8 19.6 Z', palette.verde]],
  },
  trofeo: {
    cuerpo: [
      ['l', 'M7 6 H4.5 Q4.5 10.2 7.6 10.6 M17 6 H19.5 Q19.5 10.2 16.4 10.6'],
      ['f', 'M10.8 13.6 H13.2 V17 H10.8 Z'],
      ['f', 'M7.5 18.2 Q7.5 17 8.7 17 H15.3 Q16.5 17 16.5 18.2 V20.5 H7.5 Z'],
    ],
    detalles: [['f', 'M7 4 H17 V9 Q17 14 12 14 Q7 14 7 9 Z', palette.ambar]],
  },
  perfil: {
    cuerpo: [['f', 'M12 3.5 A8.5 8.5 0 1 1 11.99 3.5 Z']],
    detalles: [
      ['f', 'M9.3 9.2 A1.1 1.4 0 1 1 9.29 9.2 Z M14.7 9.2 A1.1 1.4 0 1 1 14.69 9.2 Z', palette.lila],
      ['l', 'M8.8 13.8 Q12 17 15.2 13.8', palette.lila],
    ],
  },
  // Modo tutor
  casa: {
    cuerpo: [['f', 'M3.5 11.2 L12 3.8 L20.5 11.2 V19 Q20.5 20.5 19 20.5 H5 Q3.5 20.5 3.5 19 Z']],
    detalles: [['f', 'M10 20.5 V15.8 Q10 14.2 11.6 14.2 H12.4 Q14 14.2 14 15.8 V20.5 Z', palette.verde]],
  },
  checkCirculo: {
    cuerpo: [
      ['f', 'M8.4 14 L6.6 21 L9.6 19.6 L11.2 21.6 L12 16.2 L12.8 21.6 L14.4 19.6 L17.4 21 L15.6 14 Z'],
      ['f', 'M12 3 A6.6 6.6 0 1 1 11.99 3 Z'],
    ],
    detalles: [['l', 'M9.2 9.7 L11.2 11.7 L14.9 7.8', palette.ambar]],
  },
  grafico: {
    cuerpo: [],
    detalles: [
      ['f', 'M3 15.5 Q3 14 4.5 14 H6.5 Q8 14 8 15.5 V21 H3 Z', palette.ambar],
      ['f', 'M9.5 10.5 Q9.5 9 11 9 H13 Q14.5 9 14.5 10.5 V21 H9.5 Z', palette.lila],
      ['f', 'M16 5.5 Q16 4 17.5 4 H19.5 Q21 4 21 5.5 V21 H16 Z', palette.verde],
    ],
  },
  biblioteca: {
    cuerpo: [['f', 'M3 7 Q3 5.5 4.5 5.5 H9 L11 7.5 H19.5 Q21 7.5 21 9 V18.5 Q21 20 19.5 20 H4.5 Q3 20 3 18.5 Z']],
    detalles: [['l', 'M12 10.6 V16.8 M8.9 13.7 H15.1', palette.lila]],
  },
};

/**
 * Sin elegir: cuerpo arena con contorno gris y el detalle en su color de marca.
 * Elegida (activa): contorno de tinta. Sobre el círculo de color (invertido): cuerpo blanco y
 * detalles del color del modo (las barras de "Progreso" quedan blancas).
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
  /** Sobre un círculo de color: silueta blanca y detalles del color. */
  invertido?: boolean;
}) {
  const icono = ICONOS[nombre];
  const linea = invertido ? palette.blanco : activa ? palette.tinta : palette.tintaSuave;
  const fondo = invertido ? palette.blanco : palette.campo;
  const linea2 = (d: string, c: ColorValue, w: number, k: string) => (
    <Path key={k} d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
  );
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {icono.cuerpo.map(([k, d], i) =>
        k === 'l' ? linea2(d, linea, 2.2, `c${i}`) : <Path key={`c${i}`} d={d} fill={fondo} stroke={linea} strokeWidth={1.8} strokeLinejoin="round" />,
      )}
      {icono.detalles.map(([k, d, acento], i) => {
        const c = invertido ? (nombre === 'grafico' ? palette.blanco : color) : acento;
        if (k === 'l') return linea2(d, c, 2, `d${i}`);
        // Los ojos de la carita van sin contorno; el resto lleva el mismo contorno del cuerpo.
        // En "Progreso" sobre el círculo, el contorno va del color del círculo para separar las barras blancas.
        const borde = invertido && nombre === 'grafico' ? color : linea;
        const contorno = nombre === 'perfil' ? {} : { stroke: borde, strokeWidth: 1.8, strokeLinejoin: 'round' as const };
        return <Path key={`d${i}`} d={d} fill={c} {...contorno} />;
      })}
    </Svg>
  );
}
