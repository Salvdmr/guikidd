import { ReactNode, useEffect, useRef } from 'react';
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
