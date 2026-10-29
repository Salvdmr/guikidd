import { ReactNode, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { modos, Modo, palette, radius, space, text, touch } from '@/theme/tokens';
import { useReducedMotion } from '@/lib/useReducedMotion';

type Variante = 'principal' | 'secundario' | 'texto';

type Props = {
  titulo: string;
  onPress: () => void;
  modo?: Modo;
  variante?: Variante;
  icono?: ReactNode;
  cargando?: boolean;
  /** Texto extra que lee el lector de pantalla (VoiceOver). */
  ayudaAccesible?: string;
  style?: ViewStyle;
};

/**
 * Botón de Guikidd con efecto "squash" al presionar.
 * - Principal: relleno de color del modo (verde tutor, lila niño).
 * - Secundario: fondo suave con texto oscuro.
 * - Texto: sin fondo, para acciones menos importantes.
 */
export function Button({
  titulo,
  onPress,
  modo = 'tutor',
  variante = 'principal',
  icono,
  cargando = false,
  ayudaAccesible,
  style,
}: Props) {
  const escala = useRef(new Animated.Value(1)).current;
  const reducido = useReducedMotion();
  const colores = modos[modo];

  const animar = (valor: number) => {
    if (reducido) return;
    Animated.spring(escala, {
      toValue: valor,
      useNativeDriver: true,
      speed: 40,
      bounciness: 8,
    }).start();
  };

  const fondo =
    variante === 'principal'
      ? colores.boton
      : variante === 'secundario'
        ? colores.suave
        : 'transparent';
  // Texto blanco sobre la variante oscura del modo: ≥ 5:1 (WCAG 1.4.3).
  const colorTexto = variante === 'principal' ? palette.blanco : colores.texto;

  return (
    <Animated.View style={[{ transform: [{ scale: escala }] }, style]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => animar(0.96)}
        onPressOut={() => animar(1)}
        disabled={cargando}
        accessibilityRole="button"
        accessibilityLabel={titulo}
        accessibilityHint={ayudaAccesible}
        accessibilityState={{ busy: cargando }}
        style={({ pressed }) => [
          styles.base,
          variante === 'texto' && styles.texto,
          { backgroundColor: fondo, opacity: pressed && reducido ? 0.85 : 1 },
        ]}
      >
        {cargando ? (
          <ActivityIndicator color={colorTexto} />
        ) : (
          <View style={styles.fila}>
            {icono}
            <Text style={[text.boton, { color: colorTexto }]}>{titulo}</Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touch.min + 12,
    borderRadius: radius.pill,
    paddingHorizontal: space.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texto: {
    minHeight: touch.min,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
});
