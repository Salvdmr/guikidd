import { useCallback, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useReducedMotion } from '@/lib/useReducedMotion';

/**
 * Logo de Guikidd: tres barras (lila, verde y ámbar) y el nombre "guikidd." (guikidd-logo.svg).
 * Al aparecer se anima (unos 1,4 s):
 *  1. Las barras suben de la más baja a la más alta (ámbar, lila, verde), con un pequeño rebote.
 *  2. El nombre se despliega desde detrás de las barras hacia la derecha.
 *  3. El punto verde cae en su lugar.
 * Se repite cada vez que se vuelve a la pantalla. Con "Reducir movimiento" aparece completo y quieto.
 */

/** Medidas del archivo original (viewBox 0 0 664 128). */
const ANCHO = 664;
const ALTO = 128;
const BARRAS = [
  // orden = cuándo sube (de la más baja a la más alta)
  { x: 139, y: 48, alto: 64, color: '#EF9F27', orden: 0 },
  { x: 32, y: 32, alto: 80, color: '#7F77DD', orden: 1 },
  { x: 84, y: 16, alto: 96, color: '#1D9E75', orden: 2 },
];
const ANCHO_BARRA = 40;
/** Zona del nombre dentro del archivo (sin el punto final). */
const NOMBRE = { x: 200, ancho: 370 };
const PUNTO = { cx: 576.8, cy: 103.6, r: 8.9 };
const COLOR_NOMBRE = '#2C2C2A';

const LETRAS = [
  'M247.68,113.04c-8.25,0-15.22-1.54-20.9-4.63-5.69-3.08-10.04-7.44-13.05-13.05-3.02-5.62-4.52-12.2-4.52-19.76,0-5.82.88-11.06,2.65-15.7,1.77-4.64,4.32-8.65,7.64-12.01,3.33-3.36,7.42-5.91,12.27-7.64,4.85-1.73,10.33-2.6,16.43-2.6,3.74,0,7.49.38,11.23,1.14,3.74.76,7.35,2.15,10.82,4.16,1.46.9,2.44,1.99,2.96,3.28.52,1.28.66,2.62.42,4-.24,1.39-.8,2.62-1.66,3.69-.87,1.08-1.98,1.79-3.33,2.13-1.35.35-2.9.07-4.63-.83-2.29-1.25-4.73-2.18-7.33-2.81-2.6-.62-5.39-.94-8.37-.94-4.92,0-9.03.94-12.32,2.81-3.29,1.87-5.77,4.59-7.44,8.16-1.66,3.57-2.5,7.96-2.5,13.16,0,7.84,1.89,13.76,5.67,17.78,3.78,4.02,9.38,6.03,16.8,6.03,2.43,0,4.97-.26,7.64-.78,2.67-.52,5.29-1.2,7.85-2.03l-3.02,6.66v-20.07h-9.36c-2.08,0-3.68-.52-4.78-1.56-1.11-1.04-1.66-2.5-1.66-4.37s.55-3.21,1.66-4.21c1.11-1,2.7-1.51,4.78-1.51h16.22c2.08,0,3.67.56,4.78,1.66,1.11,1.11,1.66,2.67,1.66,4.68v24.23c0,1.87-.36,3.42-1.09,4.63-.73,1.21-1.89,2.1-3.48,2.65-3.12,1.11-6.62,1.99-10.5,2.65-3.88.66-7.73.99-11.54.99Z',
  'M303.63,113.04c-4.3,0-7.87-.8-10.71-2.39-2.84-1.59-4.94-3.97-6.29-7.12-1.35-3.15-2.03-7.12-2.03-11.91v-23.61c0-2.63.68-4.61,2.03-5.93,1.35-1.32,3.28-1.98,5.77-1.98s4.44.66,5.82,1.98c1.39,1.32,2.08,3.29,2.08,5.93v23.92c0,2.98.62,5.24,1.87,6.76,1.25,1.53,3.19,2.29,5.82,2.29,3.05,0,5.53-1.06,7.44-3.17,1.91-2.12,2.86-4.9,2.86-8.37v-21.42c0-2.63.69-4.61,2.08-5.93,1.39-1.32,3.29-1.98,5.72-1.98,2.56,0,4.52.66,5.88,1.98,1.35,1.32,2.03,3.29,2.03,5.93v36.92c0,5.27-2.53,7.9-7.59,7.9-2.43,0-4.33-.68-5.72-2.03-1.39-1.35-2.08-3.31-2.08-5.88v-7.07l1.66,4.16c-1.53,3.61-3.71,6.34-6.55,8.22-2.84,1.87-6.21,2.81-10.09,2.81Z',
  'M351.57,51.68c-2.84,0-5.03-.69-6.55-2.08-1.53-1.39-2.29-3.36-2.29-5.93s.76-4.42,2.29-5.77c1.52-1.35,3.71-2.03,6.55-2.03s5.15.68,6.71,2.03c1.56,1.35,2.34,3.28,2.34,5.77s-.78,4.54-2.34,5.93c-1.56,1.39-3.8,2.08-6.71,2.08ZM351.57,112.83c-2.43,0-4.33-.75-5.72-2.24-1.39-1.49-2.08-3.59-2.08-6.29v-35.67c0-2.77.69-4.87,2.08-6.29,1.39-1.42,3.29-2.13,5.72-2.13,2.56,0,4.52.71,5.88,2.13,1.35,1.42,2.03,3.52,2.03,6.29v35.67c0,2.7-.66,4.8-1.98,6.29-1.32,1.49-3.29,2.24-5.93,2.24Z',
  'M377.05,112.83c-2.43,0-4.33-.68-5.72-2.03-1.39-1.35-2.08-3.31-2.08-5.88v-59.18c0-2.63.69-4.61,2.08-5.93,1.39-1.32,3.29-1.98,5.72-1.98,2.56,0,4.52.66,5.88,1.98,1.35,1.32,2.03,3.29,2.03,5.93v36.4h.21l15.08-16.74c1.52-1.8,2.91-3.14,4.16-4,1.25-.87,2.98-1.3,5.2-1.3s3.88.56,4.99,1.66c1.11,1.11,1.68,2.44,1.72,4,.03,1.56-.64,3.17-2.03,4.84l-15.91,17.58v-5.93l17.68,20.38c1.32,1.66,1.89,3.29,1.72,4.89-.17,1.6-.9,2.88-2.18,3.85-1.28.97-2.86,1.46-4.73,1.46-2.36,0-4.25-.43-5.67-1.3-1.42-.87-2.86-2.2-4.32-4l-15.7-17.58h-.21v14.98c0,5.27-2.63,7.9-7.9,7.9Z',
  'M432.69,51.68c-2.84,0-5.03-.69-6.55-2.08-1.53-1.39-2.29-3.36-2.29-5.93s.76-4.42,2.29-5.77c1.52-1.35,3.71-2.03,6.55-2.03s5.15.68,6.71,2.03,2.34,3.28,2.34,5.77-.78,4.54-2.34,5.93c-1.56,1.39-3.8,2.08-6.71,2.08ZM432.69,112.83c-2.43,0-4.33-.75-5.72-2.24-1.39-1.49-2.08-3.59-2.08-6.29v-35.67c0-2.77.69-4.87,2.08-6.29,1.39-1.42,3.29-2.13,5.72-2.13,2.56,0,4.52.71,5.88,2.13,1.35,1.42,2.03,3.52,2.03,6.29v35.67c0,2.7-.66,4.8-1.98,6.29-1.32,1.49-3.29,2.24-5.93,2.24Z',
  'M470.24,113.04c-4.44,0-8.34-1.06-11.7-3.17-3.36-2.11-5.98-5.18-7.85-9.2-1.87-4.02-2.81-8.77-2.81-14.25s.94-10.19,2.81-14.14c1.87-3.95,4.49-7,7.85-9.15,3.36-2.15,7.26-3.22,11.7-3.22,4.02,0,7.59.97,10.71,2.91,3.12,1.94,5.2,4.47,6.24,7.59h-1.14v-24.65c0-2.63.66-4.61,1.98-5.93,1.32-1.32,3.26-1.98,5.82-1.98s4.44.66,5.82,1.98c1.39,1.32,2.08,3.29,2.08,5.93v59.18c0,2.57-.68,4.52-2.03,5.88s-3.24,2.03-5.67,2.03c-2.57,0-4.52-.68-5.88-2.03-1.35-1.35-2.03-3.31-2.03-5.88v-7.07l1.14,4.06c-.97,3.4-3.03,6.1-6.19,8.11-3.16,2.01-6.78,3.02-10.87,3.02ZM474.92,101.39c2.29,0,4.26-.54,5.93-1.61,1.66-1.07,2.98-2.72,3.95-4.94.97-2.22,1.46-5.03,1.46-8.42,0-5.06-1.04-8.79-3.12-11.18-2.08-2.39-4.82-3.59-8.22-3.59-2.22,0-4.18.52-5.88,1.56-1.7,1.04-3.02,2.67-3.95,4.89-.94,2.22-1.4,4.99-1.4,8.32,0,5.13,1.04,8.91,3.12,11.34,2.08,2.43,4.78,3.64,8.11,3.64Z',
  'M531.28,113.04c-4.44,0-8.34-1.06-11.7-3.17-3.36-2.11-5.98-5.18-7.85-9.2-1.87-4.02-2.81-8.77-2.81-14.25s.94-10.19,2.81-14.14c1.87-3.95,4.49-7,7.85-9.15,3.36-2.15,7.26-3.22,11.7-3.22,4.02,0,7.59.97,10.71,2.91,3.12,1.94,5.2,4.47,6.24,7.59h-1.14v-24.65c0-2.63.66-4.61,1.98-5.93,1.32-1.32,3.26-1.98,5.82-1.98s4.44.66,5.82,1.98c1.39,1.32,2.08,3.29,2.08,5.93v59.18c0,2.57-.68,4.52-2.03,5.88s-3.24,2.03-5.67,2.03c-2.57,0-4.52-.68-5.88-2.03-1.35-1.35-2.03-3.31-2.03-5.88v-7.07l1.14,4.06c-.97,3.4-3.03,6.1-6.19,8.11-3.16,2.01-6.78,3.02-10.87,3.02ZM535.96,101.39c2.29,0,4.26-.54,5.93-1.61,1.66-1.07,2.98-2.72,3.95-4.94.97-2.22,1.46-5.03,1.46-8.42,0-5.06-1.04-8.79-3.12-11.18-2.08-2.39-4.82-3.59-8.22-3.59-2.22,0-4.18.52-5.88,1.56-1.7,1.04-3.02,2.67-3.95,4.89-.94,2.22-1.4,4.99-1.4,8.32,0,5.13,1.04,8.91,3.12,11.34,2.08,2.43,4.78,3.64,8.11,3.64Z',
];

type Props = {
  /** Alto del logo en puntos (el ancho sale de la proporción del archivo). */
  tamano?: number;
};

export function Logo({ tamano = 48 }: Props) {
  const reducido = useReducedMotion();
  const k = tamano / ALTO;
  const barras = useRef(BARRAS.map(() => new Animated.Value(reducido ? 1 : 0))).current;
  const nombre = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  const punto = useRef(new Animated.Value(reducido ? 1 : 0)).current;

  // Cada vez que se vuelve a la pantalla, la animación parte de nuevo.
  useFocusEffect(
    useCallback(() => {
      if (reducido) {
        barras.forEach((b) => b.setValue(1));
        nombre.setValue(1);
        punto.setValue(1);
        return;
      }
      barras.forEach((b) => b.setValue(0));
      nombre.setValue(0);
      punto.setValue(0);
      const rebote = Easing.out(Easing.back(1.6));
      const a = Animated.parallel([
        ...BARRAS.map((b, i) =>
          Animated.timing(barras[i], { toValue: 1, duration: 420, delay: b.orden * 140, easing: rebote, useNativeDriver: true }),
        ),
        Animated.timing(nombre, { toValue: 1, duration: 520, delay: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
        Animated.timing(punto, { toValue: 1, duration: 380, delay: 1150, easing: rebote, useNativeDriver: true }),
      ]);
      a.start();
      return () => a.stop();
    }, [reducido, barras, nombre, punto]),
  );

  return (
    <View style={{ width: ANCHO * k, height: tamano }} accessible accessibilityRole="image" accessibilityLabel="Guikidd">
      {/* Barras: crecen desde abajo */}
      {BARRAS.map((b, i) => (
        <Animated.View
          key={b.color}
          style={[
            styles.barra,
            {
              left: b.x * k,
              top: b.y * k,
              width: ANCHO_BARRA * k,
              height: b.alto * k,
              borderRadius: (ANCHO_BARRA / 2) * k,
              backgroundColor: b.color,
              transform: [{ scaleY: barras[i] }],
              transformOrigin: 'bottom',
            },
          ]}
        />
      ))}

      {/* Nombre: una ventana que se abre hacia la derecha deja ver las letras, que llegan deslizándose */}
      <Animated.View
        style={[
          styles.nombre,
          {
            left: NOMBRE.x * k,
            height: tamano,
            width: nombre.interpolate({ inputRange: [0, 1], outputRange: [0, NOMBRE.ancho * k] }),
          },
        ]}
      >
        <Animated.View style={{ transform: [{ translateX: nombre.interpolate({ inputRange: [0, 1], outputRange: [-40 * k, 0] }) }] }}>
          <Svg width={NOMBRE.ancho * k} height={tamano} viewBox={`${NOMBRE.x} 0 ${NOMBRE.ancho} ${ALTO}`}>
            {LETRAS.map((d, i) => (
              <Path key={i} d={d} fill={COLOR_NOMBRE} />
            ))}
          </Svg>
        </Animated.View>
      </Animated.View>

      {/* Punto final: cae en su lugar */}
      <Animated.View
        style={[
          styles.punto,
          {
            left: (PUNTO.cx - PUNTO.r) * k,
            top: (PUNTO.cy - PUNTO.r) * k,
            width: PUNTO.r * 2 * k,
            height: PUNTO.r * 2 * k,
            borderRadius: PUNTO.r * k,
            opacity: punto,
            transform: [{ translateY: punto.interpolate({ inputRange: [0, 1], outputRange: [-60 * k, 0] }) }],
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  barra: { position: 'absolute' },
  nombre: { position: 'absolute', top: 0, overflow: 'hidden' },
  punto: { position: 'absolute', backgroundColor: '#1D9E75' },
});

/**
 * El mismo logo, quieto y dibujado en un solo SVG (barras, nombre y punto).
 * Sirve fuera de la navegación (por ejemplo, en la pantalla de carga), donde el logo animado
 * no puede usarse porque depende de saber si la pantalla está visible.
 */
export function LogoFijo({ tamano = 48 }: Props) {
  const ancho = (ANCHO / ALTO) * tamano;
  return (
    <Svg width={ancho} height={tamano} viewBox={`0 0 ${ANCHO} ${ALTO}`} accessible accessibilityRole="image" accessibilityLabel="Guikidd">
      {BARRAS.map((b) => (
        <Rect key={b.color} x={b.x} y={b.y} width={ANCHO_BARRA} height={b.alto} rx={ANCHO_BARRA / 2} fill={b.color} />
      ))}
      {LETRAS.map((d, i) => (
        <Path key={i} d={d} fill={COLOR_NOMBRE} />
      ))}
      <Circle cx={PUNTO.cx} cy={PUNTO.cy} r={PUNTO.r} fill="#1D9E75" />
    </Svg>
  );
}

/**
 * Logo apilado y quieto: las tres barras arriba y "Guikidd." abajo (para la pantalla de carga).
 * "ancho" es el ancho del nombre; las barras miden la mitad.
 */
export function LogoApilado({ ancho = 260 }: { ancho?: number }) {
  // Zona del nombre con el punto final, y zona de las barras, dentro del archivo original.
  const nombre = { x: NOMBRE.x, ancho: PUNTO.cx + PUNTO.r + 2 - NOMBRE.x, y: 30, alto: 92 };
  const barras = { x: 28, ancho: 155, y: 14, alto: 100 }; // con un pequeño margen para que no se recorten las puntas
  const kNombre = ancho / nombre.ancho;
  const anchoBarras = ancho * 0.5;
  const kBarras = anchoBarras / barras.ancho;
  return (
    <View style={{ alignItems: 'center', gap: ancho * 0.1 }} accessible accessibilityRole="image" accessibilityLabel="Guikidd">
      <Svg width={anchoBarras} height={barras.alto * kBarras} viewBox={`${barras.x} ${barras.y} ${barras.ancho} ${barras.alto}`}>
        {BARRAS.map((b) => (
          <Rect key={b.color} x={b.x} y={b.y} width={ANCHO_BARRA} height={b.alto} rx={ANCHO_BARRA / 2} fill={b.color} />
        ))}
      </Svg>
      <Svg width={ancho} height={nombre.alto * kNombre} viewBox={`${nombre.x} ${nombre.y} ${nombre.ancho} ${nombre.alto}`}>
        {LETRAS.map((d, i) => (
          <Path key={i} d={d} fill={COLOR_NOMBRE} />
        ))}
        <Circle cx={PUNTO.cx} cy={PUNTO.cy} r={PUNTO.r} fill="#1D9E75" />
      </Svg>
    </View>
  );
}
