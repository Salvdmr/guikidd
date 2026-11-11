import { ReactNode, useCallback, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { palette } from '@/theme/tokens';

/**
 * Fondo del modo niño: "confeti geométrico". Formas simples y pequeñas (círculos, triángulos,
 * cuadrados, rombos, anillos y onditas) en los tonos suaves de Guikidd, repartidas por la pantalla.
 * Cada vez que se entra a la pantalla se reparten de nuevo, así nunca se ve igual.
 * Decorativo: quieto, detrás del contenido (las tarjetas blancas lo tapan) y oculto para VoiceOver.
 */

type Forma = 'circulo' | 'triangulo' | 'cuadrado' | 'rombo' | 'anillo' | 'onda';
type Pieza = { forma: Forma; x: number; y: number; lado: number; giro: number; color: string };

const FORMAS: Forma[] = ['circulo', 'triangulo', 'cuadrado', 'rombo', 'anillo', 'onda'];
/** Tonos suaves de la paleta. */
const COLORES = [palette.lilaSuave, palette.ambarSuave, palette.esmeraldaBorde, palette.rosaBorde, palette.azulBorde];
/**
 * Al 70 %: así cualquier texto del modo niño que quede encima de una forma sigue en ≥ 4.5:1 (WCAG AA).
 * El peor caso es el lila oscuro sobre el azul suave: 4.52:1.
 */
const INTENSIDAD = 0.7;
/** Una forma (o ninguna) por celda de esta grilla: repartidas, sin amontonarse. */
const CELDA = { ancho: 88, alto: 100 };
/** Alto de la franja de títulos (sin formas en el centro) y ancho de los bordes donde sí puede haber. */
const FRANJA_TITULOS = 190;
const BORDE_LIBRE = 36;

function repartir(ancho: number, alto: number): Pieza[] {
  const piezas: Pieza[] = [];
  const columnas = Math.ceil(ancho / CELDA.ancho);
  const filas = Math.ceil(alto / CELDA.alto);
  for (let f = 0; f < filas; f++) {
    for (let c = 0; c < columnas; c++) {
      if (Math.random() > 0.55) continue;
      const lado = 10 + Math.random() * 9;
      const x = c * CELDA.ancho + lado + Math.random() * (CELDA.ancho - 2 * lado);
      const y = f * CELDA.alto + lado + Math.random() * (CELDA.alto - 2 * lado);
      // Arriba van los títulos: ahí solo se dejan formas pegadas a los bordes.
      if (y < FRANJA_TITULOS && x > BORDE_LIBRE && x < ancho - BORDE_LIBRE) continue;
      piezas.push({
        forma: FORMAS[Math.floor(Math.random() * FORMAS.length)],
        x,
        y,
        lado,
        giro: Math.round(Math.random() * 360),
        color: COLORES[Math.floor(Math.random() * COLORES.length)],
      });
    }
  }
  return piezas;
}

/** Cada forma centrada en (0, 0), de "lado" pt aproximados. */
function Dibujo({ forma, lado: l, color }: Pieza) {
  const m = l / 2;
  const borde = { stroke: color, strokeWidth: 3.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  switch (forma) {
    case 'circulo':
      return <Circle cx={0} cy={0} r={m * 0.8} fill={color} />;
    case 'anillo':
      return <Circle cx={0} cy={0} r={m * 0.8} {...borde} />;
    case 'cuadrado':
      return <Rect x={-m * 0.8} y={-m * 0.8} width={l * 0.8} height={l * 0.8} rx={3} fill={color} />;
    case 'rombo':
      return <Path d={`M0 ${-m} L${m * 0.7} 0 L0 ${m} L${-m * 0.7} 0 Z`} fill={color} />;
    case 'triangulo':
      // Con borde del mismo color para redondear las puntas.
      return <Path d={`M0 ${-m} L${m} ${m * 0.8} L${-m} ${m * 0.8} Z`} fill={color} stroke={color} strokeWidth={3} strokeLinejoin="round" />;
    case 'onda':
      return <Path d={`M${-m * 1.4} 0 q${m * 0.35} ${-m * 0.7} ${m * 0.7} 0 t${m * 0.7} 0 t${m * 0.7} 0 t${m * 0.7} 0`} {...borde} />;
  }
}

export function FondoMotivos(): ReactNode {
  const reducido = useReducedMotion();
  const [tamano, setTamano] = useState<{ ancho: number; alto: number } | null>(null);
  const [piezas, setPiezas] = useState<Pieza[]>([]);
  const aparecer = useRef(new Animated.Value(1)).current;

  // Cada vez que se entra a la pantalla, otro reparto (aparece con un fundido corto).
  useFocusEffect(
    useCallback(() => {
      if (tamano) setPiezas(repartir(tamano.ancho, tamano.alto));
      if (!reducido) {
        aparecer.setValue(0);
        Animated.timing(aparecer, { toValue: 1, duration: 300, useNativeDriver: true }).start();
      }
    }, [tamano, reducido, aparecer]),
  );

  const medir = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (tamano && Math.abs(tamano.ancho - width) < 1 && Math.abs(tamano.alto - height) < 1) return;
    setTamano({ ancho: width, alto: height });
    setPiezas(repartir(width, height));
  };

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, { opacity: aparecer }]}
      onLayout={medir}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {tamano && (
        <Svg width={tamano.ancho} height={tamano.alto} opacity={INTENSIDAD}>
          {piezas.map((p, i) => (
            <G key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.giro})`}>
              <Dibujo {...p} />
            </G>
          ))}
        </Svg>
      )}
    </Animated.View>
  );
}
