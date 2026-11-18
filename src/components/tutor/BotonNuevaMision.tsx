import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icono } from '@/components/ui/Icono';
import { useBarraPestanas } from '@/components/ui/BarraPestanas';
import { palette, radius, space, textTutor, touch } from '@/theme/tokens';

/** Alto de la barra de pestañas del tutor (BarraFlotante) y separación sobre ella. */
const ALTO_BARRA = 60;
const SEPARACION = 12;

/**
 * "Nueva misión" flotante: la acción clave del tutor, siempre a mano.
 * Acompaña a la barra de pestañas: cuando la barra se esconde al bajar, el botón baja a ocupar
 * su lugar; cuando la barra vuelve, el botón sube y queda encima de ella. Nunca desaparece.
 * Con "Reducir movimiento" o VoiceOver la barra no se esconde, así que el botón queda quieto.
 */
export function BotonNuevaMision() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const barra = useBarraPestanas();

  // Borde inferior de la barra (igual que en BarraFlotante) y cuánto baja el botón cuando ella se va.
  const baseBarra = Math.max(insets.bottom - 8, space.md);
  const arriba = baseBarra + ALTO_BARRA + SEPARACION;
  const bajada = ALTO_BARRA + SEPARACION - 4;
  const translateY = barra
    ? barra.oculta.interpolate({ inputRange: [0, 1], outputRange: [0, bajada] })
    : 0;

  return (
    <Animated.View style={[styles.capa, { bottom: arriba, transform: [{ translateY }] }]} pointerEvents="box-none">
      <Pressable
        onPress={() => router.push('/nueva-mision')}
        style={({ pressed }) => [styles.boton, pressed && { backgroundColor: palette.verdeHeroFin, transform: [{ scale: 0.97 }] }]}
        accessibilityRole="button"
        accessibilityLabel="Nueva misión"
        accessibilityHint="Crea una misión y elige a quién se la das"
      >
        <Icono nombre="mas" color={palette.blanco} tamano={15} />
        <Text style={[textTutor.boton, { color: palette.blanco }]}>Nueva misión</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  capa: { position: 'absolute', right: space.lg },
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: touch.min + 4,
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
    backgroundColor: palette.verdeOscuro,
    // Flota sobre el contenido: aquí sí va sombra, para separarlo de lo que pasa por debajo.
    shadowColor: '#2C2C2A',
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
});
