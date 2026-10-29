import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ViewStyle } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { palette } from '@/theme/tokens';
import { useReducedMotion } from '@/lib/useReducedMotion';

type Props = {
  /** Ancho en puntos; el alto se calcula solo. */
  ancho: number;
  /** Si es false, los personajes quedan quietos (útil en listas o pantallas con mucho contenido). */
  animado?: boolean;
  style?: ViewStyle;
};

const VB_ANCHO = 620;
const VB_ALTO = 560;

/** Hacia dónde miran las pupilas del personaje ámbar (se van alternando). */
const MIRADAS = [
  { dx: -10, dy: 10 },
  { dx: 10, dy: 8 },
  { dx: -12, dy: -4 },
  { dx: 0, dy: 12 },
];

/**
 * La familia Guikidd: lila (niño/a), verde (tutor) y ámbar (hermano/a pequeño/a).
 * Ilustración decorativa: el lector de pantalla la omite.
 */
export function Familia({ ancho, animado = true, style }: Props) {
  const reducido = useReducedMotion();
  // Los personajes se mueven solo los primeros 5 s y luego se quedan quietos (WCAG 2.2.2).
  const [enMovimiento, setEnMovimiento] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setEnMovimiento(false), 5000);
    return () => clearTimeout(t);
  }, []);
  const activo = animado && !reducido && enMovimiento;
  const respiro = useRef(new Animated.Value(0)).current;
  const [mirada, setMirada] = useState(0);
  const [lilaDespierta, setLilaDespierta] = useState(false);

  // Respiración suave de todo el grupo.
  useEffect(() => {
    if (!activo) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(respiro, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(respiro, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [activo, respiro]);

  // El ámbar mira a distintos lados y la lila abre los ojos de vez en cuando.
  useEffect(() => {
    if (!activo) return;
    const t1 = setInterval(() => setMirada((m) => (m + 1) % MIRADAS.length), 2200);
    const t2 = setInterval(() => {
      setLilaDespierta(true);
      setTimeout(() => setLilaDespierta(false), 900);
    }, 4200);
    return () => {
      clearInterval(t1);
      clearInterval(t2);
    };
  }, [activo]);

  const alto = (ancho * VB_ALTO) / VB_ANCHO;
  const { dx, dy } = MIRADAS[mirada];

  return (
    <Animated.View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        { width: ancho, height: alto },
        style,
        {
          transform: [
            { translateY: respiro.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) },
            { scaleY: respiro.interpolate({ inputRange: [0, 1], outputRange: [1, 1.015] }) },
          ],
        },
      ]}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${VB_ANCHO} ${VB_ALTO}`}>
        {/* Lila */}
        <Rect x={33} y={167} width={178} height={364} rx={89} fill={palette.lila} />
        {lilaDespierta ? (
          <G>
            <Circle cx={60} cy={258} r={20} fill={palette.blanco} stroke={palette.tinta} strokeWidth={4} />
            <Circle cx={112} cy={258} r={20} fill={palette.blanco} stroke={palette.tinta} strokeWidth={4} />
            <Circle cx={66} cy={262} r={9} fill={palette.tinta} />
            <Circle cx={118} cy={262} r={9} fill={palette.tinta} />
          </G>
        ) : (
          <G>
            <Line x1={4} y1={258} x2={50} y2={258} stroke={palette.tinta} strokeWidth={10} strokeLinecap="round" />
            <Line x1={72} y1={258} x2={128} y2={258} stroke={palette.tinta} strokeWidth={10} strokeLinecap="round" />
          </G>
        )}

        {/* Verde (tutor) */}
        <Rect x={243} y={0} width={165} height={531} rx={82.5} fill={palette.verde} />
        <Path
          d="M175 80 H273 A49 52 0 0 1 175 80 Z"
          fill={palette.blanco}
          stroke={palette.tinta}
          strokeWidth={4}
          strokeLinejoin="round"
        />
        <Path
          d="M273 80 H373 A50 52 0 0 1 273 80 Z"
          fill={palette.blanco}
          stroke={palette.tinta}
          strokeWidth={4}
          strokeLinejoin="round"
        />
        <Circle cx={207} cy={95} r={17} fill={palette.tinta} />
        <Circle cx={301} cy={95} r={17} fill={palette.tinta} />

        {/* Ámbar */}
        <Rect x={441} y={242} width={159} height={289} rx={79.5} fill={palette.ambar} />
        <Circle cx={427} cy={338} r={31} fill={palette.blanco} stroke={palette.tinta} strokeWidth={4} />
        <Circle cx={499} cy={338} r={31} fill={palette.blanco} stroke={palette.tinta} strokeWidth={4} />
        <Circle cx={427 + dx} cy={338 + dy} r={16} fill={palette.tinta} />
        <Circle cx={499 + dx} cy={338 + dy} r={16} fill={palette.tinta} />
      </Svg>
    </Animated.View>
  );
}

export const familiaProporcion = VB_ALTO / VB_ANCHO;
