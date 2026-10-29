import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, modos, Modo, palette, radius, space, text, touch } from '@/theme/tokens';

type Opcion<T extends string | number> = { valor: T; etiqueta: string };

type Props<T extends string | number> = {
  etiqueta: string;
  opciones: Opcion<T>[];
  valor: T | null;
  onCambiar: (valor: T) => void;
  modo?: Modo;
  error?: string;
  obligatorio?: boolean;
};

/**
 * Grupo de opciones en "píldoras" (selección única). Se usa, por ejemplo, para la edad del niño.
 * Es más fácil que escribir y evita errores de formato.
 */
export function OptionGroup<T extends string | number>({
  etiqueta,
  opciones,
  valor,
  onCambiar,
  modo = 'tutor',
  error,
  obligatorio,
}: Props<T>) {
  const color = modos[modo];

  return (
    <View style={styles.contenedor} accessibilityRole="radiogroup" accessibilityLabel={etiqueta}>
      <Text style={styles.etiqueta}>
        {etiqueta}
        {obligatorio ? <Text style={styles.obligatorio}> (obligatorio)</Text> : null}
      </Text>
      <View style={styles.fila}>
        {opciones.map((op) => {
          const activo = op.valor === valor;
          return (
            <Pressable
              key={String(op.valor)}
              onPress={() => onCambiar(op.valor)}
              accessibilityRole="radio"
              accessibilityState={{ checked: activo }}
              accessibilityLabel={op.etiqueta}
              style={[
                styles.pildora,
                {
                  // Elegida: fondo oscuro con texto blanco (≥ 5:1). Sin elegir: borde visible (≥ 3:1).
                  backgroundColor: activo ? color.boton : colors.campo,
                  borderColor: activo ? color.texto : colors.bordeControl,
                },
              ]}
            >
              <Text
                style={[
                  text.cuerpoBold,
                  { color: activo ? palette.blanco : colors.texto, fontSize: 18 },
                ]}
              >
                {op.etiqueta}
              </Text>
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
  etiqueta: { ...text.etiqueta, color: colors.texto },
  obligatorio: { fontFamily: text.ayuda.fontFamily, color: colors.textoSecundario },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  pildora: {
    minWidth: touch.min + 4,
    minHeight: touch.min + 4,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
  },
  error: { ...text.ayuda, color: colors.error, paddingHorizontal: space.sm },
});
