import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TextoConCheck } from '@/components/ui/TextoConCheck';
import { colors, modos, Modo, palette, space, textTutor, touch } from '@/theme/tokens';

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
                  backgroundColor: activo ? color.boton : palette.blanco,
                  borderColor: activo ? color.boton : colors.bordeControl,
                },
              ]}
            >
              {/* La opción elegida lleva ✓ además del color (WCAG 1.4.1). */}
              <TextoConCheck
                activo={activo}
                color={activo ? palette.blanco : colors.textoSecundario}
                style={textTutor.etiqueta}
                tamano={10}
              >
                {op.etiqueta}
              </TextoConCheck>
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
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  // Círculos de 48 px, igual que los días de la semana en Configurar.
  pildora: {
    width: touch.min,
    height: touch.min,
    borderRadius: touch.min / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: { ...textTutor.etiqueta, color: colors.error },
});
