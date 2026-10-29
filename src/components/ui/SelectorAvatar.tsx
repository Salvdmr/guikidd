import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icono } from '@/components/ui/Icono';
import { AVATARES } from '@/lib/datos';
import { colors, palette, space, textTutor, touch } from '@/theme/tokens';

type Props = {
  valor: string | null;
  onCambiar: (avatar: string) => void;
  error?: string;
};

/**
 * Elegir el avatar del niño o niña. Es su "llave" para entrar sin contraseña (WCAG 3.3.8):
 * en "¿Quién eres hoy?" se reconoce por su avatar y su nombre.
 * El elegido lleva borde grueso y un ✓, no solo color (WCAG 1.4.1). Círculos de 56 px.
 */
export function SelectorAvatar({ valor, onCambiar, error }: Props) {
  return (
    <View style={styles.contenedor}>
      <Text style={styles.etiqueta}>
        Su avatar <Text style={styles.obligatorio}>(obligatorio)</Text>
      </Text>
      <Text style={[textTutor.mini, { color: colors.textoAyuda }]}>Lo usará para reconocerse al entrar.</Text>
      <View style={styles.fila} accessibilityRole="radiogroup" accessibilityLabel="Avatar">
        {AVATARES.map((a, i) => {
          const elegido = a === valor;
          return (
            <Pressable
              key={a}
              onPress={() => onCambiar(a)}
              accessibilityRole="radio"
              accessibilityState={{ checked: elegido }}
              accessibilityLabel={`Avatar ${i + 1}`}
              style={[styles.avatar, elegido ? styles.avatarElegido : styles.avatarNormal]}
            >
              <Text style={styles.emoji}>{a}</Text>
              {elegido && (
                <View style={styles.marca}>
                  <Icono nombre="check" color={palette.blanco} tamano={10} />
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: space.xs + 2 },
  etiqueta: { ...textTutor.etiqueta, color: colors.texto },
  obligatorio: { fontFamily: textTutor.cuerpo.fontFamily, color: colors.textoSecundario },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs },
  avatar: {
    width: touch.min + 8,
    height: touch.min + 8,
    borderRadius: (touch.min + 8) / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.fondo,
  },
  avatarNormal: { borderWidth: 1, borderColor: colors.bordeControl },
  avatarElegido: { borderWidth: 3, borderColor: palette.verdeOscuro, backgroundColor: palette.verdeClaro },
  emoji: { fontSize: 28 },
  marca: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: palette.verdeOscuro,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: palette.blanco,
  },
  error: { ...textTutor.etiqueta, color: colors.error },
});
