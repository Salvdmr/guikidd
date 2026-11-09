import { ReactNode, useEffect, useRef } from 'react';
import { Icono } from '@/components/ui/Icono';
import { Animated, Easing, StyleProp, ViewStyle } from 'react-native';
import { useReducedMotion } from '@/lib/useReducedMotion';

type Props = { children?: ReactNode; style?: StyleProp<ViewStyle> };

/**
 * Flota una vez hacia arriba y abajo (2,6 s) y se queda quieto.
 * Dura menos de 3 s y no se repite (WCAG 2.2.2). Quieto con "Reducir movimiento".
 */
export function Flotar({ children, style }: Props) {
  const reducido = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducido) {
      t.setValue(0);
      return;
    }
    const ciclo = Animated.sequence([
      Animated.timing(t, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(t, { toValue: 0, duration: 1300, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    ]);
    ciclo.start();
    return () => ciclo.stop();
  }, [reducido, t]);

  return (
    <Animated.View
      style={[
        style,
        {
          transform: [
            { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) },
            { scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Onda que crece y se desvanece dos veces (2,4 s en total) detrás de la estrella de celebración.
 * Menos de 3 s, sin destellos (menos de 1 por segundo). Se omite con "Reducir movimiento".
 */
export function Onda({ style }: { style?: StyleProp<ViewStyle> }) {
  const reducido = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducido) return;
    const ciclo = Animated.loop(
      Animated.timing(t, { toValue: 1, duration: 1200, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      { iterations: 2 },
    );
    ciclo.start();
    return () => ciclo.stop();
  }, [reducido, t]);

  if (reducido) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        style,
        {
          opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
          transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.35] }) }],
        },
      ]}
    />
  );
}

/**
 * Reloj de arena que se da vuelta con calma: "tu misión está esperando", no "te castigamos".
 * Gira 3 veces (cada 2 s) y se queda quieto, para no distraer (WCAG 2.2.2). Quieto con "Reducir movimiento".
 */
export function RelojArena({ color, tamano }: { color: string; tamano: number }) {
  const reducido = useReducedMotion();
  const giro = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducido) {
      giro.setValue(0);
      return;
    }
    giro.setValue(0);
    const vuelta = (hasta: number) =>
      Animated.sequence([
        Animated.delay(1400),
        Animated.timing(giro, { toValue: hasta, duration: 600, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      ]);
    const a = Animated.sequence([vuelta(1), vuelta(2), vuelta(3)]);
    a.start();
    return () => a.stop();
  }, [reducido, giro]);

  return (
    <Animated.View
      accessible={false}
      style={{ transform: [{ rotate: giro.interpolate({ inputRange: [0, 3], outputRange: ['0deg', '540deg'] }) }] }}
    >
      <Icono nombre="espera" color={color} tamano={tamano} />
    </Animated.View>
  );
}
