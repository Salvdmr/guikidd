import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icono } from '@/components/ui/Icono';
import { useAbrirSelectorNino } from '@/components/nino/SelectorNino';
import { palette, space, textNino, touch } from '@/theme/tokens';

/**
 * Encabezado sutil del Modo Niño (mismo diseño que el del tutor, con la tipografía del niño):
 *  - Título y bajada a la izquierda.
 *  - "Cambiar niño" a la derecha como botón discreto (ícono + texto, sin fondo), con 48 px táctiles.
 *  - Debajo, un elemento opcional.
 * Sin logo. Si algo no cabe, se reacomoda en otra línea (WCAG 1.4.10).
 */
export function EncabezadoNino({
  titulo,
  bajada,
  tituloAccesible,
  accion,
}: {
  titulo: string;
  bajada: string;
  /** Lo que lee VoiceOver si el título lleva un emoji decorativo. */
  tituloAccesible?: string;
  accion?: ReactNode;
}) {
  const abrirSelector = useAbrirSelectorNino();
  return (
    <View style={styles.encabezado}>
      <View style={styles.fila}>
        <View style={styles.textos}>
          <Text
            style={[textNino.h1, { color: palette.tinta }]}
            accessibilityRole="header"
            accessibilityLabel={tituloAccesible ?? titulo}
          >
            {titulo}
          </Text>
          <Text style={[textNino.cuerpo, { color: palette.gris }]}>{bajada}</Text>
        </View>
        <Pressable
          onPress={abrirSelector}
          style={({ pressed }) => [styles.cambiar, pressed && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityLabel="Cambiar de niño"
        >
          <Icono nombre="cambiar" color={palette.lilaOscuro} tamano={14} />
          <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Cambiar niño</Text>
        </Pressable>
      </View>
      {accion}
    </View>
  );
}

const styles = StyleSheet.create({
  encabezado: { gap: space.sm },
  // El botón se alinea arriba, con la primera línea del título.
  fila: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', columnGap: space.md },
  textos: { flexGrow: 1, flexShrink: 1, flexBasis: 200 },
  cambiar: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, minHeight: touch.min, paddingHorizontal: space.xs },
});
