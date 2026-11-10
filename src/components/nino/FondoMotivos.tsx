import { ReactNode, useCallback, useRef, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Svg, { Circle, Defs, Ellipse, G, Line, Path, Pattern, Rect } from 'react-native-svg';
import { useFamilia } from '@/lib/familia';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { palette } from '@/theme/tokens';

/**
 * Fondo estampado del modo niño: un motivo que se repite muy suave sobre el crema, como papel de regalo.
 * Todos dibujados con el mismo trazo (línea redondeada de igual grosor), uno por tipo de misión y con su color.
 * Al entrar a la pantalla se elige uno al azar, con más chance de los que combinan con sus gustos.
 * Decorativo: quieto, detrás del contenido (las tarjetas blancas lo tapan) y oculto para VoiceOver.
 */

type Motivo = 'pelota' | 'notas' | 'familia' | 'ajedrez' | 'hogar';

/** Trazo común a todos los motivos. */
const TRAZO = { strokeWidth: 2.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };

/**
 * Intensidad de cada color: la máxima que deja todo texto del modo niño en ≥ 4.5:1 (WCAG AA)
 * aunque caiga justo sobre una línea del estampado. Por eso el rosa (más oscuro) va más suave.
 */
const INTENSIDAD: Record<Motivo, number> = { pelota: 0.13, notas: 0.2, familia: 0.08, ajedrez: 0.13, hogar: 0.13 };

const COLOR: Record<Motivo, string> = {
  pelota: palette.verde, // física
  notas: palette.ambar, // creativa
  familia: palette.rosaOscuro, // social
  ajedrez: palette.lila, // cognitiva
  hogar: palette.azul, // hogar
};

/** Qué motivo aparece más según cada gusto. */
const POR_GUSTO: Record<string, Motivo> = {
  Deportes: 'pelota',
  Bailar: 'pelota',
  Naturaleza: 'pelota',
  Música: 'notas',
  'Dibujo y arte': 'notas',
  Manualidades: 'notas',
  Lectura: 'ajedrez',
  Ciencia: 'ajedrez',
  Videojuegos: 'ajedrez',
  Construir: 'ajedrez',
  Cocinar: 'hogar',
  Animales: 'familia',
};

const MOTIVOS: Motivo[] = ['pelota', 'notas', 'familia', 'ajedrez', 'hogar'];

/** Al azar, pero cada gusto suma chances a su motivo (sin gustos, todos igual). */
function elegir(gustos: string[], anterior?: Motivo): Motivo {
  const peso = (m: Motivo) => (m === anterior ? 0.3 : 1) + 3 * gustos.filter((g) => POR_GUSTO[g] === m).length;
  const total = MOTIVOS.reduce((t, m) => t + peso(m), 0);
  let r = Math.random() * total;
  for (const m of MOTIVOS) {
    r -= peso(m);
    if (r <= 0) return m;
  }
  return MOTIVOS[0];
}

/** Cada motivo, centrado en (0, 0) y de unos 44 × 44 pt. */
function Dibujo({ motivo, color }: { motivo: Motivo; color: string }) {
  const linea = { ...TRAZO, stroke: color, strokeOpacity: INTENSIDAD[motivo] };
  const relleno = { fill: color, fillOpacity: INTENSIDAD[motivo] };
  switch (motivo) {
    case 'pelota': {
      // Pelota: pentágono al centro y costuras hacia el borde.
      const p = Array.from({ length: 5 }, (_, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        return { x: Math.cos(a) * 7, y: Math.sin(a) * 7, X: Math.cos(a) * 20, Y: Math.sin(a) * 20 };
      });
      return (
        <G>
          <Circle cx={0} cy={0} r={20} {...linea} />
          <Path d={`M${p.map((v) => `${v.x} ${v.y}`).join(' L')} Z`} {...linea} {...relleno} />
          {p.map((v, i) => (
            <Line key={i} x1={v.x} y1={v.y} x2={v.X} y2={v.Y} {...linea} />
          ))}
        </G>
      );
    }
    case 'notas':
      // Dos corcheas unidas.
      return (
        <G>
          <Ellipse cx={-10} cy={13} rx={5.5} ry={4} transform="rotate(-20 -10 13)" {...relleno} />
          <Ellipse cx={10} cy={9} rx={5.5} ry={4} transform="rotate(-20 10 9)" {...relleno} />
          <Line x1={-5} y1={12} x2={-5} y2={-14} {...linea} />
          <Line x1={15} y1={8} x2={15} y2={-18} {...linea} />
          <Line x1={-5} y1={-14} x2={15} y2={-18} {...linea} strokeWidth={5} />
        </G>
      );
    case 'familia':
      // Familia abrazada: dos caras grandes y una chica al medio, ojos cerrados y sonrisa.
      return (
        <G>
          {[
            { x: -11, y: -3, r: 11 },
            { x: 12, y: -4, r: 11 },
            { x: 0, y: 9, r: 8 },
          ].map((c, i) => (
            <G key={i}>
              {/* Relleno crema: la cara de adelante tapa a las de atrás, como en un dibujo a mano */}
              <Circle cx={c.x} cy={c.y} r={c.r} fill={palette.fondo} />
              <Circle cx={c.x} cy={c.y} r={c.r} {...linea} />
              <Path
                d={`M${c.x - c.r * 0.45} ${c.y - 1} q2 2.2 3.4 0 M${c.x + c.r * 0.15} ${c.y - 1} q2 2.2 3.4 0 M${c.x - 3} ${c.y + c.r * 0.4} q3 2.6 6 0`}
                {...linea}
                strokeWidth={2}
              />
            </G>
          ))}
        </G>
      );
    case 'ajedrez':
      // Tablero de 3 × 3 con casillas alternadas.
      return (
        <G>
          <Rect x={-16} y={-16} width={32} height={32} rx={3} {...linea} />
          {[
            [0, 0],
            [2, 0],
            [1, 1],
            [0, 2],
            [2, 2],
          ].map(([c, f]) => (
            <Rect key={`${c}-${f}`} x={-16 + c * 32 / 3} y={-16 + f * 32 / 3} width={32 / 3} height={32 / 3} {...relleno} />
          ))}
        </G>
      );
    case 'hogar':
      // Casita con puerta y ventana.
      return (
        <G>
          <Path d="M-17 1 L0 -15 L17 1" {...linea} />
          <Path d="M-12 -3 L-12 16 L12 16 L12 -3" {...linea} />
          <Rect x={-3.5} y={6} width={7} height={10} rx={1.5} {...relleno} />
          <Rect x={4} y={-1} width={5} height={5} rx={1} {...linea} strokeWidth={2} />
        </G>
      );
  }
}

/** Baldosa de 150 × 150: dos motivos, el segundo girado, para que no se vea como una grilla rígida. */
const BALDOSA = 150;

export function FondoMotivos(): ReactNode {
  const { ninoActivo } = useFamilia();
  const reducido = useReducedMotion();
  const gustos = ninoActivo?.gustos ?? [];
  const [motivo, setMotivo] = useState<Motivo>(() => elegir(gustos));
  const aparecer = useRef(new Animated.Value(1)).current;

  // Cada vez que se entra a la pantalla, otro motivo (aparece con un fundido corto).
  useFocusEffect(
    useCallback(() => {
      setMotivo((anterior) => elegir(gustos, anterior));
      if (!reducido) {
        aparecer.setValue(0);
        Animated.timing(aparecer, { toValue: 1, duration: 300, useNativeDriver: true }).start();
      }
      // Solo al entrar; los gustos se leen en ese momento.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reducido]),
  );

  const color = COLOR[motivo];
  const id = `motivo-${motivo}`;
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, { opacity: aparecer }]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width={BALDOSA} height={BALDOSA} patternUnits="userSpaceOnUse">
            <G transform="translate(38 40)">
              <Dibujo motivo={motivo} color={color} />
            </G>
            <G transform="translate(112 112) rotate(14)">
              <Dibujo motivo={motivo} color={color} />
            </G>
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}
