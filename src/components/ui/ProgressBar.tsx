import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { palette, radius } from '@/theme/tokens';
import { useReducedMotion } from '@/lib/useReducedMotion';

type Props = {
  /** Valor entre 0 y 1. */
  progreso: number;
  color?: string;
  etiquetaAccesible: string;
  alto?: number;
  /** Color de la pista vacía. */
  fondo?: string;
};

/** Barra de progreso animada (se llena suavemente). Lee su porcentaje en VoiceOver. */
export function ProgressBar({
  progreso,
  color = palette.lila,
  etiquetaAccesible,
  alto = 12,
  fondo = palette.campo,
}: Props) {
  const valor = Math.min(1, Math.max(0, progreso));
  const ancho = useRef(new Animated.Value(0)).current;
  const reducido = useReducedMotion();

  useEffect(() => {
    if (reducido) {
      ancho.setValue(valor);
      return;
    }
    Animated.timing(ancho, { toValue: valor, duration: 700, useNativeDriver: false }).start();
  }, [valor, reducido, ancho]);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={etiquetaAccesible}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(valor * 100) }}
      style={[styles.pista, { height: alto, backgroundColor: fondo }]}
    >
      <Animated.View
        style={[
          styles.relleno,
          {
            backgroundColor: color,
            width: ancho.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pista: {
    width: '100%',
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  relleno: { height: '100%', borderRadius: radius.pill },
});
