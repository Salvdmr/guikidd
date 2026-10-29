import { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { PersonajeMini } from '@/components/brand/PersonajeMini';
import { colors, modos, Modo, radius, space, text, touch } from '@/theme/tokens';
import { useReducedMotion } from '@/lib/useReducedMotion';

type Props = {
  modo: Modo;
  titulo: string;
  descripcion: string;
  onPress: () => void;
};

/** Tarjeta grande para elegir rol en "¿Quién eres hoy?". Toda la tarjeta es tocable. */
export function RoleCard({ modo, titulo, descripcion, onPress }: Props) {
  const c = modos[modo];
  const escala = useRef(new Animated.Value(1)).current;
  const reducido = useReducedMotion();

  const animar = (v: number) => {
    if (reducido) return;
    Animated.spring(escala, { toValue: v, useNativeDriver: true, speed: 40, bounciness: 10 }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: escala }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={() => animar(0.97)}
        onPressOut={() => animar(1)}
        accessibilityRole="button"
        accessibilityLabel={`${titulo}. ${descripcion}`}
        style={[styles.tarjeta, { backgroundColor: c.suave, borderColor: c.principal }]}
      >
        <View style={[styles.avatar, { backgroundColor: colors.superficie }]}>
          <PersonajeMini color={c.principal} tamano={52} />
        </View>
        <View style={styles.textos}>
          <Text style={[text.h2, { color: c.texto }]}>{titulo}</Text>
          <Text style={[text.cuerpo, { color: colors.textoSecundario }]}>{descripcion}</Text>
        </View>
        <Svg width={24} height={24} viewBox="0 0 24 24" accessible={false}>
          <Path
            d="M9 5l7 7-7 7"
            stroke={c.texto}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    minHeight: touch.min * 2,
    borderRadius: radius.lg,
    borderWidth: 2,
    padding: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: { flex: 1, gap: 2 },
});
