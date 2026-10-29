import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icono } from '@/components/ui/Icono';
import { GUSTOS } from '@/lib/datos';
import { palette, radius, space, textTutor, touch } from '@/theme/tokens';

/**
 * "¿Qué le gusta?": selección múltiple y opcional de gustos del niño (registro y "Agregar hijo").
 * El elegido lleva ✓ y relleno (no solo color, WCAG 1.4.1). Píldoras de 48 px que bajan de línea.
 */
export function SelectorGustos({ valor, onCambiar }: { valor: string[]; onCambiar: (gustos: string[]) => void }) {
  const alternar = (g: string) => onCambiar(valor.includes(g) ? valor.filter((x) => x !== g) : [...valor, g]);

  return (
    <View style={{ gap: space.xs + 2 }}>
      <Text style={[textTutor.etiqueta, { color: palette.tinta }]}>
        ¿Qué le gusta? <Text style={{ color: palette.gris }}>(opcional)</Text>
      </Text>
      <Text style={[textTutor.mini, { color: palette.gris }]}>Te ayuda a elegir misiones que lo motiven.</Text>
      <View style={styles.gustos} accessibilityLabel="Lo que le gusta">
        {GUSTOS.map((g) => {
          const elegido = valor.includes(g);
          return (
            <Pressable
              key={g}
              onPress={() => alternar(g)}
              style={({ pressed }) => [styles.gusto, elegido && styles.gustoElegido, pressed && { opacity: 0.85 }]}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: elegido }}
              accessibilityLabel={g}
            >
              {elegido && <Icono nombre="check" color={palette.blanco} tamano={12} />}
              <Text style={[textTutor.etiqueta, { color: elegido ? palette.blanco : palette.tinta }]}>{g}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gustos: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  gusto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    minHeight: touch.min,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    backgroundColor: palette.blanco,
  },
  gustoElegido: { backgroundColor: palette.verdeOscuro, borderColor: palette.verdeOscuro },
});
