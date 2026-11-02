import { useEffect, useState } from 'react';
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

import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';

/**
 * Pantalla 5 — Celebración: el niño recibe su premio cuando el tutor aprueba la misión.
 * Tres momentos:
 *  - Aún no la aprueba: "Cuando Ana la apruebe, esto es lo que ganas".
 *  - Aprobada y sin abrir: "¡Ana aprobó tu misión!" con el botón "Abrir mi premio".
 *  - Al abrirlo: los premios cuentan hacia arriba y su banco sube (45 → 75 min).
 * Mismas piezas que el resto del Modo Niño: XP en ámbar y minutos en verde (números que cuentan),
 * el mismo resumen de nivel que Misiones y Premios, y el par de botones borde/relleno.
 * La estrella flota y la onda brilla una sola vez (menos de 3 s); quietas con "Reducir movimiento".
 */
export default function Celebracion() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { tutor, misiones, ninos, enviar } = useFamilia();
  const m = misiones.find((x) => String(x.id) === id);
  const nino = m ? ninos[m.ninoId] : undefined;
  // Premio por abrir: se muestra cerrado hasta que el niño lo toca.
  const [abierto, setAbierto] = useState(() => !m?.premioPorVer);
  // Solo si lo abre ahora el banco "sube"; si vuelve a mirar un premio ya abierto, se muestra quieto.
  const [abrioAhora, setAbrioAhora] = useState(false);
  const porAbrir = !!m && m.estado !== 'enviada' && !!m.premioPorVer && !abierto;

  // Anuncia el premio al llegar (WCAG 4.1.3). Va antes del "return" porque los hooks no pueden ser condicionales.
  useEffect(() => {
    if (!m) return;
    anunciar(
      porAbrir
        ? `¡${tutor.nombre} aprobó tu misión! Toca abrir mi premio.`
        : m.estado === 'aprobada' || m.premioPorVer === false
          ? `¡Misión cumplida! Ganaste ${m.xp} XP y ${m.minutos} minutos de tiempo libre.`
          : `Cuando ${tutor.nombre} apruebe tu misión, ganarás ${m.xp} XP y ${m.minutos} minutos.`,
    );
    // Solo al llegar y al abrir el premio.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.id, abierto]);

  if (!m || !nino) return <Redirect href="/nino" />;

  // Aprobada (aunque al día siguiente una diaria vuelva a "disponible", el premio sigue siendo suyo).
  const aprobada = m.estado === 'aprobada' || m.premioPorVer !== undefined;

  const abrirPremio = () => {
    enviar({ tipo: 'verPremio', misionId: m.id });
    setAbierto(true);
    setAbrioAhora(true);
  };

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
              {porAbrir ? `¡${tutor.nombre} aprobó tu misión!` : aprobada ? '¡Misión cumplida!' : '¡Muy bien!'}
            </Text>
            <Text style={[textNino.cuerpo, styles.textoCentro, { color: palette.tintaSuave }]}>
              {porAbrir ? 'Por ' : aprobada ? `${tutor.nombre} aprobó ` : `Cuando ${tutor.nombre} apruebe `}
              <Text style={{ fontFamily: textNino.cuerpoBold.fontFamily, color: palette.tinta }}>"{m.titulo}"</Text>
              {porAbrir ? '. ¡Tu premio te espera!' : aprobada ? '.' : ', esto es lo que ganas.'}
            </Text>
          </View>

          {porAbrir ? (
            // Premio cerrado: un solo botón grande para abrirlo
            <Pressable
              onPress={abrirPremio}
              style={({ pressed }) => [styles.abrir, pressed && { transform: [{ scale: 0.98 }] }]}
              accessibilityRole="button"
              accessibilityLabel="Abrir mi premio"
            >
              <Icono nombre="trofeo" color={palette.blanco} tamano={22} />
              <Text style={[textNino.boton, { color: palette.blanco, fontSize: 20 }]}>Abrir mi premio</Text>
            </Pressable>
          ) : (
            <>

          {/* Premios: XP en ámbar y minutos en verde, como en toda la app. Los números cuentan. */}
          <View
            style={styles.premios}
            accessible
            accessibilityLabel={`${aprobada ? 'Ganaste' : 'Ganarás'} ${m.xp} XP y ${m.minutos} minutos de tiempo libre`}
          >
            <Premio valor={m.xp} unidad="XP" etiqueta="de experiencia" fondo={palette.ambarClaro} color={palette.ambarOscuro} />
            <Premio valor={m.minutos} unidad="min" etiqueta="de tiempo libre" fondo={palette.esmeraldaClaro} color={palette.esmeraldaOscuro} />
          </View>
          {/* Al abrirlo: el banco sube con los minutos nuevos */}
          {aprobada && abierto && (
            <View style={styles.banco} accessible accessibilityLabel={`Tu banco de tiempo libre ahora tiene ${nino.minutos} minutos`}>
              <Text style={[textNino.etiqueta, { color: palette.esmeraldaOscuro }]}>Tu banco de tiempo libre</Text>
              <BancoQueSube hasta={nino.minutos} suma={m.minutos} animar={abrioAhora} />
            </View>
          )}
          <Text style={[textNino.cuerpo, styles.textoCentro, { color: palette.tintaSuave }]}>
            {aprobada
              ? 'Úsalos en tus juegos y videos favoritos cuando quieras.'
              : `Te avisaremos cuando ${tutor.nombre} la apruebe.`}
          </Text>
            </>
          )}

          {/* Nivel y botones: solo cuando ya no hay un premio cerrado (para no competir con "Abrir") */}
          {!porAbrir && (
            <>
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
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

/** Banco que sube: parte en lo que tenía antes y cuenta hasta lo que tiene ahora. */
function BancoQueSube({ hasta, suma, animar }: { hasta: number; suma: number; animar: boolean }) {
  const [valor, setValor] = useState(animar ? Math.max(0, hasta - suma) : hasta);
  useEffect(() => {
    // Un instante después de abrir, para que se vea subir.
    const t = setTimeout(() => setValor(hasta), 450);
    return () => clearTimeout(t);
  }, [hasta]);
  return <NumeroAnimado valor={valor} sufijo=" min" duracion={1200} style={[textNino.display, { color: palette.esmeraldaOscuro, fontVariant: ['tabular-nums'] }]} />;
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
  abrir: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min + 20,
    borderRadius: radius.md,
    backgroundColor: palette.lilaOscuro,
    ...sombra,
    shadowOpacity: 0.2,
  },
  banco: {
    alignItems: 'center',
    gap: 2,
    backgroundColor: palette.esmeraldaFondo,
    borderWidth: 1,
    borderColor: palette.esmeraldaBorde,
    borderRadius: radius.md,
    paddingVertical: space.md,
  },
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
