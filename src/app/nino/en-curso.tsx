import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { DetalleMision } from '@/components/nino/DetalleMision';
import { FondoMotivos } from '@/components/nino/FondoMotivos';
import { IndicadorModoNino } from '@/components/nino/IndicadorModoNino';
import { Screen } from '@/components/ui/Screen';
import { Boton } from '@/components/ui/Boton';
import { Icono } from '@/components/ui/Icono';
import { palette, space, textNino } from '@/theme/tokens';
import { useFamilia } from '@/lib/familia';
import { Mision } from '@/lib/datos';

/**
 * Pestaña "En curso": abre directo la misión que el niño está haciendo.
 * La misión queda fija mientras el niño está en la pestaña: al enviarla deja de estar "en curso",
 * pero la pestaña sigue mostrándola (con su aviso "¡Listo!" y su "deshacer") en vez de saltar
 * a otra. Al volver a entrar a la pestaña se elige de nuevo la misión activa.
 */
export default function EnCurso() {
  const { ninoActivo, misionesDe, misionActivaDe } = useFamilia();
  const [fijada, setFijada] = useState<{ ninoId: string; misionId: Mision['id'] } | null>(null);

  // Cada vez que se entra a la pestaña, se suelta la misión fijada para elegir la activa.
  useFocusEffect(useCallback(() => setFijada(null), []));

  const deFijada = fijada?.ninoId === ninoActivo.id ? misionesDe(ninoActivo.id).find((m) => m.id === fijada.misionId) : undefined;
  const mision = deFijada ?? misionActivaDe(ninoActivo.id);

  useEffect(() => {
    if (mision && (fijada?.ninoId !== ninoActivo.id || fijada.misionId !== mision.id)) {
      setFijada({ ninoId: ninoActivo.id, misionId: mision.id });
    }
  }, [mision, fijada, ninoActivo.id]);

  if (!mision) return <SinMision />;
  return <DetalleMision mision={mision} enPestana />;
}

/**
 * Sin misión en marcha: en vez de devolver al niño a Misiones sin explicar nada, se le dice qué
 * pasa y se le da el siguiente paso (elegir una misión). Tono de invitación, nunca de error.
 */
function SinMision() {
  const router = useRouter();
  return (
    <Screen decoracion={<FondoMotivos />} conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoNino />
      <View style={styles.centro}>
        <View style={styles.icono} accessible={false}>
          <Icono nombre="libro" color={palette.lilaOscuro} tamano={34} />
        </View>
        <Text style={[textNino.h2, styles.texto, { color: palette.tinta }]} accessibilityRole="header">
          Todavía no tienes una misión en marcha
        </Text>
        <Text style={[textNino.cuerpo, styles.texto, { color: palette.tintaSuave }]}>
          Elige una en Misiones y aquí verás sus pasos mientras la haces.
        </Text>
        <Boton texto="Elegir una misión" onPress={() => router.navigate('/nino')} icono="misiones" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  contenido: { paddingTop: space.md },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, paddingHorizontal: space.md },
  icono: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: palette.lilaClaro,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  texto: { textAlign: 'center', maxWidth: 340 },
});
