import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icono } from '@/components/ui/Icono';
import { Flotar, Onda } from '@/components/ui/Animados';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { ResumenNivel } from '@/components/nino/ResumenNivel';
import { useFamilia } from '@/lib/familia';
import { anunciar } from '@/lib/anunciar';
import { TUTOR } from '@/lib/datos';
import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';

/**
 * Pantalla 5 — Celebración: lo que gana el niño con la misión.
 * Mismas piezas que el resto del Modo Niño: XP en ámbar y minutos en verde (números que cuentan),
 * el mismo resumen de nivel que Misiones y Premios, y el par de botones borde/relleno.
 * La estrella flota y la onda brilla una sola vez (menos de 3 s); quietas con "Reducir movimiento".
 */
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

  return (
    <LinearGradient colors={[palette.lilaNiebla, palette.blanco, palette.ambarFondo]} style={{ flex: 1 }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.contenido} showsVerticalScrollIndicator={false}>
          {/* Volver: mismo enlace que en Detalle de misión */}
          <Pressable
            onPress={() => router.navigate('/nino')}
            style={styles.volver}
            accessibilityRole="button"
            accessibilityLabel="Volver a misiones"
            hitSlop={8}
          >
            <Icono nombre="atras" color={palette.lilaOscuro} tamano={13} />
            <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Misiones</Text>
          </Pressable>

          <View style={styles.centro}>
            {/* Estrella animada (decorativa) */}
            <View style={styles.estrellaCaja} accessible={false} importantForAccessibility="no-hide-descendants">
              <Onda style={styles.onda} />
              <Flotar>
                <LinearGradient colors={palette.estrella} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={styles.estrella}>
                  <Text style={{ fontSize: 56 }}>⭐</Text>
                </LinearGradient>
              </Flotar>
            </View>

            <Text style={[textNino.display, styles.textoCentro, { color: palette.tinta }]} accessibilityRole="header">
              {aprobada ? '¡Misión cumplida!' : '¡Muy bien!'}
            </Text>
            <Text style={[textNino.cuerpo, styles.textoCentro, { color: palette.tintaSuave }]}>
              {aprobada ? `${TUTOR.nombre} aprobó ` : `Cuando ${TUTOR.nombre} apruebe `}
              <Text style={{ fontFamily: textNino.cuerpoBold.fontFamily, color: palette.tinta }}>"{m.titulo}"</Text>
              {aprobada ? '.' : ', esto es lo que ganas.'}
            </Text>
          </View>

          {/* Premios: XP en ámbar y minutos en verde, como en toda la app. Los números cuentan. */}
          <View
            style={styles.premios}
            accessible
            accessibilityLabel={`${aprobada ? 'Ganaste' : 'Ganarás'} ${m.xp} XP y ${m.minutos} minutos de tiempo libre`}
          >
            <Premio valor={m.xp} unidad="XP" etiqueta="de experiencia" fondo={palette.ambarClaro} color={palette.ambarOscuro} />
            <Premio valor={m.minutos} unidad="min" etiqueta="de tiempo libre" fondo={palette.esmeraldaClaro} color={palette.esmeraldaOscuro} />
          </View>
          <Text style={[textNino.cuerpo, styles.textoCentro, { color: palette.tintaSuave }]}>
            {aprobada
              ? 'Úsalos en tus juegos y videos favoritos cuando quieras.'
              : `Te avisaremos cuando ${TUTOR.nombre} la apruebe.`}
          </Text>

          {/* Nivel: el mismo resumen que en Misiones y Premios */}
          <View style={styles.tarjeta}>
            <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
              Mi nivel
            </Text>
            <ResumenNivel xp={nino.xp} conMeta />
          </View>

          {/* Mismo par de botones que en toda la app */}
          <View style={styles.acciones}>
            <Pressable
              onPress={() => router.navigate('/nino')}
              style={({ pressed }) => [styles.boton, styles.botonBorde, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
            >
              <Icono nombre="misiones" color={palette.lilaOscuro} tamano={15} />
              <Text style={[textNino.boton, { color: palette.lilaOscuro }]}>Misiones</Text>
            </Pressable>
            <Pressable
              onPress={() => router.navigate('/nino/premios')}
              style={({ pressed }) => [styles.boton, styles.botonRelleno, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              accessibilityLabel="Ver mis premios"
            >
              <Icono nombre="trofeo" color={palette.blanco} tamano={15} />
              <Text style={[textNino.boton, { color: palette.blanco }]}>Mis premios</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

/** Premio grande: "+50 XP / de experiencia". El número cuenta desde 0. */
function Premio(p: { valor: number; unidad: string; etiqueta: string; fondo: string; color: string }) {
  return (
    <View style={[styles.premio, { backgroundColor: p.fondo }]}>
      <View style={styles.premioFila}>
        <NumeroAnimado valor={p.valor} prefijo="+" style={[textNino.display, styles.premioNumero, { color: p.color }]} />
        <Text style={[textNino.h3, { color: p.color }]}>{p.unidad}</Text>
      </View>
      <Text style={[textNino.etiqueta, styles.textoCentro, { color: p.color }]}>{p.etiqueta}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: {
    flexGrow: 1,
    padding: space.lg,
    paddingBottom: space.xl,
    gap: space.lg,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  volver: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, minHeight: touch.min, alignSelf: 'flex-start' },
  centro: { alignItems: 'center', gap: space.sm },
  estrellaCaja: { width: 128, height: 128, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
  onda: { position: 'absolute', width: 128, height: 128, borderRadius: 64, backgroundColor: palette.ondaEstrella },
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
  premios: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm + 2 },
  premio: {
    flexGrow: 1,
    flexBasis: 140,
    alignItems: 'center',
    gap: 2,
    borderRadius: radius.md,
    paddingVertical: space.lg,
    paddingHorizontal: space.md,
  },
  premioFila: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs + 2 },
  premioNumero: { fontVariant: ['tabular-nums'] },
  tarjeta: {
    backgroundColor: palette.blanco,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.lg,
    gap: space.md,
  },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  // Botones de la app: mismo alto, borde de 2 px; miden lo que pide su texto y se apilan si no caben.
  boton: {
    flexGrow: 1,
    flexBasis: 'auto',
    minHeight: touch.min + 4,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderWidth: 2,
    borderColor: palette.lilaOscuro,
  },
  botonBorde: { backgroundColor: palette.blanco },
  botonRelleno: { backgroundColor: palette.lilaOscuro },
});
