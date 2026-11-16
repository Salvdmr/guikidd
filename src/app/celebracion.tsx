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
import { useReducedMotion } from '@/lib/useReducedMotion';
import { LootDrop, Punto } from '@/components/nino/LootDrop';

import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';
import { Boton } from '@/components/ui/Boton';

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
  // Momento "premio" (confeti y monedas): solo al abrirlo ahora, menos de 2 s y se salta tocando.
  const reducido = useReducedMotion();
  const [lluvia, setLluvia] = useState(false);
  const [saltado, setSaltado] = useState(false);
  const [lugares, setLugares] = useState<{ estrella?: Punto; minutos?: Punto; banco?: Punto }>({});
  const poner = (clave: 'estrella' | 'minutos' | 'banco', p: Punto) => setLugares((l) => ({ ...l, [clave]: p }));
  const porAbrir = !!m && m.estado !== 'enviada' && !!m.premioPorVer && !abierto;
  // Actividad hecha en familia con la web (código GK canjeado por el tutor): solo da XP.
  const esWeb = m?.validacion === 'Código de la web';
  const ganas = (verbo: string) => (m ? (m.minutos > 0 ? `${verbo} ${m.xp} XP y ${m.minutos} minutos` : `${verbo} ${m.xp} XP`) : '');

  // Anuncia el premio al llegar (WCAG 4.1.3). Va antes del "return" porque los hooks no pueden ser condicionales.
  useEffect(() => {
    if (!m) return;
    anunciar(
      porAbrir
        ? esWeb
          ? `¡Lo lograron! Toca abrir mi premio.`
          : `¡${tutor.nombre} aprobó tu misión! Toca abrir mi premio.`
        : m.estado === 'aprobada' || m.premioPorVer === false
          ? `¡Misión cumplida! ${ganas('Ganaste')}.`
          : `Cuando ${tutor.nombre} apruebe tu misión, ${ganas('ganarás')}.`,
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
    if (!reducido) setLluvia(true);
  };

  const saltar = () => {
    setLluvia(false);
    setSaltado(true);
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

          <View
            // Con el premio cerrado hay poco contenido: se centra en la pantalla en vez de dejar un vacío abajo.
            style={[styles.centro, porAbrir && { marginTop: 'auto' }]}
            onLayout={(e) => poner('estrella', { x: e.nativeEvent.layout.x + e.nativeEvent.layout.width / 2, y: e.nativeEvent.layout.y + 64 })}
          >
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
              {esWeb ? '¡Lo lograron!' : porAbrir ? `¡${tutor.nombre} aprobó tu misión!` : aprobada ? '¡Misión cumplida!' : '¡Muy bien!'}
            </Text>
            <Text style={[textNino.cuerpo, styles.textoCentro, { color: palette.tintaSuave }]}>
              {porAbrir ? 'Por ' : esWeb ? 'Terminaron en familia ' : aprobada ? `${tutor.nombre} aprobó ` : `Cuando ${tutor.nombre} apruebe `}
              <Text style={{ fontFamily: textNino.cuerpoBold.fontFamily, color: palette.tinta }}>"{m.titulo}"</Text>
              {porAbrir ? '. ¡Tu premio te espera!' : aprobada ? '.' : ', esto es lo que ganas.'}
            </Text>
          </View>

          {porAbrir ? (
            // Premio cerrado: un solo botón grande para abrirlo
            <View style={{ marginBottom: 'auto' }}>
              <Boton
                texto="Abrir mi premio"
                onPress={abrirPremio}
                variante="premio"
                icono="trofeo"
                ancho
                vibracion="exito"
              />
            </View>
          ) : (
            <>

          {/* Premios: XP en ámbar y minutos en verde, como en toda la app. Los números cuentan. */}
          <View
            style={styles.premios}
            // Las monedas salen de los minutos ganados (la tarjeta de la derecha).
            onLayout={(e) => {
              const { x, y, width, height } = e.nativeEvent.layout;
              poner('minutos', { x: x + width * 0.75, y: y + height / 2 });
            }}
            accessible
            accessibilityLabel={ganas(aprobada ? 'Ganaste' : 'Ganarás')}
          >
            <Premio valor={m.xp} unidad="XP" etiqueta="de experiencia" fondo={palette.ambarClaro} color={palette.ambarOscuro} saltar={saltado} />
            {m.minutos > 0 && (
              <Premio valor={m.minutos} unidad="min" etiqueta="de tiempo libre" fondo={palette.esmeraldaClaro} color={palette.esmeraldaOscuro} saltar={saltado} />
            )}
          </View>
          {/* Al abrirlo: el banco sube con los minutos nuevos */}
          {aprobada && abierto && m.minutos > 0 && (
            <View
              style={styles.banco}
              onLayout={(e) => {
                const { x, y, width, height } = e.nativeEvent.layout;
                poner('banco', { x: x + width / 2, y: y + height / 2 });
              }}
              accessible accessibilityLabel={`Tu banco de tiempo libre ahora tiene ${nino.minutos} minutos`}>
              <Text style={[textNino.etiqueta, { color: palette.esmeraldaOscuro }]}>Tu banco de tiempo libre</Text>
              <BancoQueSube hasta={nino.minutos} suma={m.minutos} animar={abrioAhora} saltar={saltado} />
            </View>
          )}
          <Text style={[textNino.cuerpo, styles.textoCentro, { color: palette.tintaSuave }]}>
            {aprobada && m.minutos === 0
              ? 'Tu XP te acerca a tu próximo nivel.'
              : aprobada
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
            <Boton
              texto="Misiones"
              onPress={() => router.navigate('/nino')}
              variante="secundario"
              icono="misiones"
              style={styles.botonFlex}
            />
            <Boton
              texto="Mis premios"
              onPress={() => router.navigate('/nino/premios')}
              icono="trofeo"
              accessibilityLabel="Ver mis premios"
              style={styles.botonFlex}
            />
          </View>
            </>
          )}

          {lluvia && lugares.estrella && lugares.minutos && lugares.banco && (
            <LootDrop centro={lugares.estrella} desde={lugares.minutos} hasta={lugares.banco} onFin={() => setLluvia(false)} />
          )}
        </ScrollView>
      </SafeAreaView>
      {/* Mientras cae el premio, un toque en cualquier parte lo termina al instante. */}
      {lluvia && (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={saltar}
          accessibilityRole="button"
          accessibilityLabel="Saltar la animación del premio"
        />
      )}
    </LinearGradient>
  );
}

/** Banco que sube: parte en lo que tenía antes y cuenta hasta lo que tiene ahora. */
function BancoQueSube({ hasta, suma, animar, saltar }: { hasta: number; suma: number; animar: boolean; saltar: boolean }) {
  const [valor, setValor] = useState(animar ? Math.max(0, hasta - suma) : hasta);
  useEffect(() => {
    if (saltar) {
      setValor(hasta);
      return;
    }
    // Empieza a subir cuando llega la primera moneda.
    const t = setTimeout(() => setValor(hasta), 1000);
    return () => clearTimeout(t);
  }, [hasta, saltar]);
  return <NumeroAnimado valor={valor} sufijo=" min" duracion={saltar ? 0 : 900} style={[textNino.display, { color: palette.esmeraldaOscuro, fontVariant: ['tabular-nums'] }]} />;
}

/** Premio grande: "+50 XP / de experiencia". El número cuenta desde 0. */
function Premio(p: { valor: number; unidad: string; etiqueta: string; fondo: string; color: string; saltar: boolean }) {
  return (
    <View style={[styles.premio, { backgroundColor: p.fondo }]}>
      <View style={styles.premioFila}>
        <NumeroAnimado valor={p.valor} prefijo="+" duracion={p.saltar ? 0 : 900} style={[textNino.display, styles.premioNumero, { color: p.color }]} />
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
    borderRadius: radius.pill,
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
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderWidth: 2,
    borderColor: palette.lilaOscuro,
  },
  botonFlex: { flexGrow: 1, flexBasis: 'auto' },
  botonBorde: { backgroundColor: palette.blanco },
  botonRelleno: { backgroundColor: palette.lilaOscuro },
});
