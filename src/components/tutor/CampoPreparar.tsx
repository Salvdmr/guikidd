import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, palette, radius, space, textTutor, touch } from '@/theme/tokens';

/**
 * "Antes de empezar" (opcional): lo que el niño necesita tener a mano, una cosa por línea.
 * El niño lo ve como una lista que va marcando antes de partir la misión.
 */
export function CampoPreparar({ valor, onCambiar }: { valor: string[]; onCambiar: (cosas: string[]) => void }) {
  // Se edita como texto libre (con líneas vacías mientras escribe) y se guarda como lista.
  const [texto, setTexto] = useState(valor.join('\n'));
  return (
    <View style={styles.grupo}>
      <Text style={styles.etiqueta}>Antes de empezar (opcional)</Text>
      <Text style={[textTutor.mini, { color: palette.tintaSuave }]}>
        Lo que el niño necesita tener a mano. Una cosa por línea.
      </Text>
      <TextInput
        value={texto}
        onChangeText={(t) => {
          setTexto(t);
          onCambiar(t.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 8));
        }}
        placeholder={'Ej.: 5 papelitos y un lápiz\nUn objeto que será el tesoro'}
        placeholderTextColor={palette.gris}
        style={styles.campo}
        accessibilityLabel="Antes de empezar, opcional. Una cosa por línea"
        multiline
        scrollEnabled={false}
        maxLength={300}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: space.xs + 2 },
  etiqueta: { ...textTutor.etiqueta, color: palette.tinta },
  campo: {
    ...textTutor.cuerpo,
    minHeight: touch.min * 2,
    color: colors.texto,
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    paddingTop: 12,
    paddingBottom: 12,
    textAlignVertical: 'top',
  },
});
