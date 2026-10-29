import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icono } from '@/components/ui/Icono';
import { useFamilia } from '@/lib/familia';
import { AVISO_MS, enPalabras, formatoReloj, restanteMs, useAhora } from '@/lib/tiempoLibre';
import { palette, radius, space, textNino, touch } from '@/theme/tokens';

/**
 * Tarjeta corta "Tiempo libre: 12:05" que lleva al reloj. Solo aparece si el niño activo
 * tiene tiempo corriendo o en pausa (en Misiones y en Mis premios).
 */
export function TiempoActivo() {
  const router = useRouter();
  const { ninoActivo: nino, tiempos } = useFamilia();
  const t = tiempos[nino.id];
  const ahora = useAhora(!!t?.terminaEn);
  if (!t) return null;

  const queda = restanteMs(t, ahora);
  const enPausa = !t.terminaEn;
  const casiTermina = queda <= AVISO_MS;

  return (
    <Pressable
      onPress={() => router.navigate('/nino/tiempo')}
      style={({ pressed }) => [
        styles.tarjeta,
        casiTermina && { backgroundColor: palette.ambarFondo, borderColor: palette.ambarBorde },
        pressed && { opacity: 0.85 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Tiempo libre en ${t.app.nombre}: quedan ${enPalabras(queda)}${enPausa ? ', en pausa' : ''}. Ver mi tiempo`}
    >
      <View style={styles.icono}>
        <Text style={{ fontSize: 22 }}>{t.app.icono}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[textNino.etiqueta, { color: palette.tintaSuave }]}>
          {enPausa ? 'Tiempo libre en pausa' : `Tiempo libre · ${t.app.nombre}`}
        </Text>
        <Text style={styles.numero}>{formatoReloj(queda)}</Text>
      </View>
      <Icono nombre={enPausa ? 'pausa' : 'adelante'} color={palette.lilaOscuro} tamano={16} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: touch.min,
    backgroundColor: palette.lilaClaro,
    borderWidth: 2,
    borderColor: palette.lilaSuave,
    borderRadius: radius.md,
    padding: space.md,
  },
  icono: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numero: {
    fontFamily: textNino.display.fontFamily,
    fontSize: 26,
    lineHeight: 32,
    color: palette.tinta,
    fontVariant: ['tabular-nums'],
  },
});
