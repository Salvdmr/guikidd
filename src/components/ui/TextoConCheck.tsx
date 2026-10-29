import { ReactNode } from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native';
import { Icono } from '@/components/ui/Icono';

/**
 * Texto con el check delante: el MISMO ícono de los botones (Aprobar, Guardar), nunca el carácter "✓",
 * que se dibuja distinto según la tipografía. Marca lo elegido además del color (WCAG 1.4.1).
 * Con activo={false} muestra solo el texto (sin mover nada de lugar).
 */
export function TextoConCheck({
  activo = true,
  color,
  style,
  tamano = 12,
  children,
}: {
  activo?: boolean;
  color: string;
  style?: StyleProp<TextStyle>;
  tamano?: number;
  children: ReactNode;
}) {
  return (
    <View style={styles.fila}>
      {activo && <Icono nombre="check" color={color} tamano={tamano} />}
      <Text style={[style, { color, flexShrink: 1 }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, maxWidth: '100%' },
});
