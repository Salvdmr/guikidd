import { StyleSheet, Text, TextStyle } from 'react-native';
import { palette, radius, space, textNino } from '@/theme/tokens';

type Tipo = 'xp' | 'minutos' | 'lila' | 'ambar' | 'esmeralda' | 'translucida' | 'xpBrillante';

const ESTILOS: Record<Tipo, { fondo: string; color: string }> = {
  xp: { fondo: palette.ambarClaro, color: palette.ambarOscuro },
  minutos: { fondo: palette.esmeraldaClaro, color: palette.esmeraldaOscuro },
  lila: { fondo: palette.lilaClaro, color: palette.lilaOscuro },
  ambar: { fondo: palette.ambarClaro, color: palette.ambarOscuro },
  esmeralda: { fondo: palette.esmeraldaClaro, color: palette.esmeraldaOscuro },
  translucida: { fondo: palette.sombraClara, color: palette.blanco },
  xpBrillante: { fondo: palette.ambarBorde, color: palette.ambarProfundo },
};

type Props = { tipo: Tipo; texto: string; style?: TextStyle };

/** Etiqueta redonda del modo niño: "⚡ +50 XP", "⏱️ +20 min pantalla", "EN CURSO"... */
export function Pastilla({ tipo, texto, style }: Props) {
  const e = ESTILOS[tipo];
  return <Text style={[styles.base, { backgroundColor: e.fondo, color: e.color }, style]}>{texto}</Text>;
}

const styles = StyleSheet.create({
  base: {
    ...textNino.etiqueta,
    alignSelf: 'flex-start',
    flexShrink: 0, // en la web el texto se encoge y se partiría ("+20 / min")
    paddingHorizontal: space.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});
