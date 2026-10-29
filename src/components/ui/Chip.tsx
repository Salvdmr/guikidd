import { StyleSheet, Text, View } from 'react-native';
import { palette, radius, space, text } from '@/theme/tokens';

type Tipo = 'xp' | 'minutos' | 'nino' | 'tutor' | 'alerta';

const estilos: Record<Tipo, { fondo: string; texto: string }> = {
  xp: { fondo: palette.ambarClaro, texto: palette.ambarOscuro },
  minutos: { fondo: palette.esmeraldaClaro, texto: palette.esmeraldaOscuro },
  nino: { fondo: palette.lilaClaro, texto: palette.lilaOscuro },
  tutor: { fondo: palette.verdeClaro, texto: palette.verdeOscuro },
  alerta: { fondo: palette.coralClaro, texto: palette.coralOscuro },
};

type Props = { tipo: Tipo; texto: string; etiquetaAccesible?: string };

/** Etiqueta pequeña: "+80 XP", "+20 min", "En curso"... Texto oscuro sobre fondo claro (contraste AA). */
export function Chip({ tipo, texto, etiquetaAccesible }: Props) {
  const c = estilos[tipo];
  return (
    <View
      style={[styles.chip, { backgroundColor: c.fondo }]}
      accessible
      accessibilityLabel={etiquetaAccesible ?? texto}
    >
      <Text style={[styles.texto, { color: c.texto }]}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
  },
  texto: { ...text.etiqueta },
});
