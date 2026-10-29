import { StyleSheet, Text, View } from 'react-native';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { calcularNivel } from '@/lib/progreso';
import { palette, radius, space, textNino } from '@/theme/tokens';

type Props = {
  xp: number;
  /** Muestra debajo una frase corta con cuánto falta para el siguiente nivel. */
  conMeta?: boolean;
};

/**
 * Nivel del niño con el MISMO formato en todas las pantallas (Misiones y Premios):
 * pastilla "Nivel N" + nombre del nivel + XP que cuenta + barra morada.
 * Si algo no cabe en una fila, se reacomoda en vez de montarse (WCAG 1.4.10).
 */
export function ResumenNivel({ xp, conMeta = false }: Props) {
  const nivel = calcularNivel(xp);
  const faltan = nivel.xpSiguienteNivel ? nivel.xpSiguienteNivel - nivel.xpActual : 0;

  return (
    <View
      style={styles.bloque}
      accessible
      accessibilityLabel={`Nivel ${nivel.nivel}, ${nivel.nombre}. ${
        nivel.xpSiguienteNivel ? `${nivel.xpActual} de ${nivel.xpSiguienteNivel} XP.` : `${nivel.xpActual} XP.`
      }${conMeta && nivel.xpSiguienteNivel ? ` Te faltan ${faltan} XP para el nivel ${nivel.nivel + 1}.` : ''}`}
    >
      <View style={styles.fila}>
        <Text style={styles.nivel}>Nivel {nivel.nivel}</Text>
        <Text style={[textNino.cuerpoBold, styles.nombre]}>{nivel.nombre}</Text>
        <NumeroAnimado
          valor={nivel.xpActual}
          sufijo={nivel.xpSiguienteNivel ? ` / ${nivel.xpSiguienteNivel} XP` : ' XP'}
          style={[textNino.etiqueta, styles.xp]}
        />
      </View>
      <ProgressBar progreso={nivel.progreso} color={palette.lila} alto={10} etiquetaAccesible="Progreso de nivel" />
      {conMeta && (
        <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>
          {nivel.xpSiguienteNivel
            ? `Te faltan ${faltan} XP para el nivel ${nivel.nivel + 1}.`
            : '¡Llegaste al nivel más alto!'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: { gap: space.sm },
  fila: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.sm, rowGap: space.xs },
  nivel: {
    ...textNino.etiqueta,
    color: palette.lilaOscuro,
    backgroundColor: palette.lilaClaro,
    paddingHorizontal: space.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  nombre: { color: palette.tinta, flexShrink: 1 },
  xp: { color: palette.gris, marginLeft: 'auto', fontVariant: ['tabular-nums'] },
});
