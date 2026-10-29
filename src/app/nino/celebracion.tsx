import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icono } from '@/components/ui/Icono';
import { Flotar, Onda } from '@/components/ui/Animados';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useFamilia } from '@/lib/familia';
import { calcularNivel } from '@/lib/progreso';
import { anunciar } from '@/lib/anunciar';
import { TUTOR } from '@/lib/datos';
import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';

/** Pantalla 5 — Celebración: XP y minutos ganados con la misión. */
export default function Celebracion() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { misiones, ninoActivo: nino } = useFamilia();
  const m = misiones.find((x) => String(x.id) === id);

  // Anuncia el premio al llegar (WCAG 4.1.3). Va antes del "return" porque los hooks no pueden ser condicionales.
  useEffect(() => {
    if (!m) return;
    anunciar(
      m.estado === 'aprobada'
        ? `¡Misión cumplida! Ganaste ${m.xp} XP y ${m.minutos} minutos de tiempo libre.`
        : `Cuando ${TUTOR.nombre} apruebe tu misión, ganarás ${m.xp} XP y ${m.minutos} minutos.`,
    );
  }, [m?.id, m?.estado]);

  if (!m) return <Redirect href="/nino" />;

  const aprobada = m.estado === 'aprobada';
  const nivel = calcularNivel(nino.xp);

  return (
    <LinearGradient colors={[palette.lilaNiebla, palette.blanco, palette.ambarFondo]} style={{ flex: 1 }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.contenido} showsVerticalScrollIndicator={false}>
          <View style={styles.barra}>
            <Pressable
              onPress={() => router.navigate('/nino')}
              style={styles.circuloBlanco}
              accessibilityRole="button"
              accessibilityLabel="Volver a misiones"
            >
              <Icono nombre="atras" color={palette.tintaSuave} tamano={14} />
            </Pressable>
            <Text style={[textNino.cuerpoBold, { color: palette.tintaSuave }]}>Recompensas</Text>
            <View style={styles.avatar}>
              <Text style={{ fontSize: 16 }}>{nino.avatar}</Text>
            </View>
          </View>

          <View style={styles.centro}>
            {/* Estrella animada */}
            <View style={styles.estrellaCaja}>
              <Onda style={styles.onda} />
              <Flotar>
                <LinearGradient
                  colors={palette.estrella}
                  start={{ x: 0, y: 1 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.estrella}
                >
                  <Text style={{ fontSize: 56 }}>⭐</Text>
                </LinearGradient>
              </Flotar>
            </View>

            <Text style={[textNino.display, styles.textoCentro, { color: palette.tinta }]} accessibilityRole="header">
              {aprobada ? '¡Misión Cumplida! 🌟' : '¡Casi lo logras! 🌟'}
            </Text>
            <View style={styles.estado}>
              {aprobada && <Icono nombre="checkCirculo" color={palette.esmeraldaOscuro} tamano={14} />}
              <Text style={[textNino.etiqueta, styles.textoCentro, { color: palette.esmeraldaOscuro }]}>
                {aprobada
                  ? `${TUTOR.nombre} aprobó tu misión "${m.titulo}"`
                  : `Vista previa: esto ganas cuando ${TUTOR.nombre} apruebe "${m.titulo}"`}
              </Text>
            </View>

            <View style={styles.xp}>
              <Text style={[textNino.h2, { color: palette.ambarMedio }]}>🎉 +{m.xp} XP</Text>
              <Text style={[textNino.mini, { color: palette.gris }]}>{aprobada ? 'GANADOS' : 'EN CAMINO'}</Text>
            </View>

            <LinearGradient
              colors={[palette.ambarMedio, palette.ambarOscuro]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.minutos}
            >
              <View style={styles.reloj}>
                <Text style={{ fontSize: 30 }}>⏳</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[textNino.h2, { color: palette.blanco }]}>
                  +{m.minutos} min de tiempo libre {aprobada ? 'ganado' : 'en camino'}
                </Text>
                <Text style={[textNino.etiqueta, { color: palette.blanco }]}>
                  Canjéalos en tus juegos y apps favoritas cuando quieras.
                </Text>
              </View>
            </LinearGradient>

            <View style={styles.nivel}>
              <View style={styles.filaEntre}>
                <View style={{ flex: 1 }}>
                  <Text style={[textNino.cuerpoBold, { color: palette.tinta }]}>
                    Nivel {nivel.nivel} — {nivel.nombre}
                  </Text>
                  {nivel.siguienteNombre && (
                    <Text style={[textNino.etiqueta, { color: palette.gris }]}>
                      Siguiente: {nivel.siguienteNombre} (Nivel {nivel.nivel + 1})
                    </Text>
                  )}
                </View>
                <Text style={[textNino.etiqueta, { color: palette.ambarMedio }]}>
                  {nivel.xpSiguienteNivel ? `${nivel.xpActual} / ${nivel.xpSiguienteNivel} XP` : `${nivel.xpActual} XP`}
                </Text>
              </View>
              <ProgressBar progreso={nivel.progreso} color={palette.lila} alto={12} etiquetaAccesible="Progreso de nivel" />
            </View>
          </View>

          <Pressable
            onPress={() => router.navigate('/nino/premios')}
            style={styles.boton}
            accessibilityRole="button"
          >
            <Text style={[textNino.boton, { color: palette.blanco }]}>¡Genial, a disfrutar! 🚀</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  contenido: {
    flexGrow: 1,
    padding: space.xl,
    gap: space.lg,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  barra: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  circuloBlanco: {
    width: touch.min,
    height: touch.min,
    borderRadius: touch.min / 2,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.lila,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centro: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.md, paddingVertical: space.lg },
  estrellaCaja: { width: 128, height: 128, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
  onda: {
    position: 'absolute',
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: palette.ondaEstrella,
  },
  estrella: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 4,
    borderColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra,
    shadowOpacity: 0.25,
    shadowRadius: 20,
  },
  textoCentro: { textAlign: 'center' },
  estado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    backgroundColor: palette.esmeraldaFondo,
    paddingHorizontal: space.md + 2,
    paddingVertical: space.xs + 2,
    borderRadius: radius.pill,
    maxWidth: '100%',
  },
  xp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: palette.blanco,
    borderWidth: 2,
    borderColor: palette.ambarBorde,
    borderRadius: radius.pill,
    paddingHorizontal: space.xl,
    paddingVertical: space.sm,
    ...sombra,
  },
  minutos: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    borderRadius: radius.lg,
    padding: space.lg + 4,
    marginTop: space.sm,
    ...sombra,
    shadowOpacity: 0.18,
  },
  reloj: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: palette.sombraClara,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nivel: {
    alignSelf: 'stretch',
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.borde,
    borderRadius: 24,
    padding: space.lg,
    gap: space.sm,
  },
  filaEntre: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  boton: {
    minHeight: touch.min + 12,
    borderRadius: radius.md,
    backgroundColor: palette.lilaOscuro,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra,
    shadowOpacity: 0.18,
  },
});
