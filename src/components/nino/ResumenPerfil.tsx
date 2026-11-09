import { ReactNode, useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icono, NombreIcono } from '@/components/ui/Icono';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ImagenInsignia } from '@/components/nino/Logros';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { cumplidasDe, diasActivosDe, Insignia, rachaDe, semanaDe } from '@/lib/estadisticas';
import { Evento } from '@/lib/datos';
import { palette, radius, sombra, space, textNino } from '@/theme/tokens';

const DIAS_RACHA = 21;

/**
 * Resumen del Perfil en tarjetas tipo "widget": cada una con su ícono y título de color,
 * un número grande y un dibujito que lo explica (días, barras o insignias).
 * Racha en verde (como los minutos ganados), misiones en lila e insignias en ámbar (premios).
 */
export function ResumenPerfil({ ninoId, eventos, insignias }: { ninoId: string; eventos: Evento[]; insignias: Insignia[] }) {
  const router = useRouter();
  const racha = rachaDe(eventos, ninoId);
  const dias = diasActivosDe(eventos, ninoId, DIAS_RACHA);
  const activos = dias.filter(Boolean).length;
  const cumplidas = cumplidasDe(eventos, ninoId);
  const semana = semanaDe(eventos, ninoId);
  const maximo = Math.max(1, ...semana.map((d) => d.real));
  const ganadas = insignias.filter((i) => i.lograda);

  return (
    <View style={styles.grilla}>
      {/* Racha: tarjeta ancha con los últimos 21 días */}
      <Tarjeta
        icono="calendario"
        titulo="Mi racha"
        color={palette.esmeraldaOscuro}
        etiqueta={
          racha > 0
            ? `Racha de ${racha} ${racha === 1 ? 'día' : 'días'}. Hiciste misiones ${activos} de los últimos ${DIAS_RACHA} días.`
            : `Hiciste misiones ${activos} de los últimos ${DIAS_RACHA} días. ¡Empieza tu racha hoy!`
        }
      >
        <View style={styles.filaNumero}>
          <View style={styles.numeroConUnidad}>
            {/* Sin racha, el número grande cuenta lo que SÍ hizo (nunca un "0" que se siente como perder). */}
            <NumeroAnimado valor={racha > 0 ? racha : activos} style={[textNino.display, styles.numero]} />
            <Text style={[textNino.h3, { color: palette.tintaSuave }]}>
              {racha > 0 ? (racha === 1 ? 'día seguido' : 'días seguidos') : activos === 1 ? 'día con misiones' : 'días con misiones'}
            </Text>
          </View>
          {racha > 0 ? (
            <Text style={[textNino.etiqueta, styles.derecha, { color: palette.gris }]}>
              {activos} de {DIAS_RACHA} días
            </Text>
          ) : (
            <Text style={[textNino.etiqueta, styles.derecha, { color: palette.esmeraldaOscuro }]}>¡Empieza tu racha hoy!</Text>
          )}
        </View>
        <Puntos dias={dias} />
      </Tarjeta>

      <View style={styles.fila}>
        {/* Misiones: cuántas y cómo le fue esta semana */}
        <Tarjeta
          icono="misiones"
          titulo="Misiones"
          color={palette.lilaOscuro}
          mitad
          etiqueta={`${cumplidas} misiones cumplidas en total.`}
        >
          <NumeroAnimado valor={cumplidas} style={[textNino.display, styles.numero]} />
          <Text style={[textNino.mini, { color: palette.gris }]}>cumplidas</Text>
          <View style={styles.barras}>
            {semana.map((d, i) => (
              <Barra key={i} alto={d.real / maximo} indice={i} esHoy={i === semana.length - 1} />
            ))}
          </View>
        </Tarjeta>

        {/* Insignias: las últimas ganadas y su avance; abre Mis logros */}
        <Tarjeta
          icono="trofeo"
          titulo="Insignias"
          color={palette.ambarOscuro}
          mitad
          onPress={() => router.push('/mis-logros')}
          etiqueta={`${ganadas.length} de ${insignias.length} insignias. Ver mis logros.`}
        >
          <View style={styles.numeroConUnidad}>
            <NumeroAnimado valor={ganadas.length} style={[textNino.display, styles.numero]} />
            <Text style={[textNino.mini, { color: palette.gris }]}>de {insignias.length}</Text>
          </View>
          <View style={styles.insignias}>
            {ganadas.slice(-3).map((i) => (
              <ImagenInsignia key={i.id} insignia={i} tamano={34} />
            ))}
          </View>
          <ProgressBar progreso={ganadas.length / Math.max(1, insignias.length)} color={palette.ambar} alto={6} etiquetaAccesible="Avance de insignias" />
        </Tarjeta>
      </View>
    </View>
  );
}

function Tarjeta({
  icono,
  titulo,
  color,
  etiqueta,
  mitad,
  onPress,
  children,
}: {
  icono: NombreIcono;
  titulo: string;
  color: string;
  etiqueta: string;
  mitad?: boolean;
  onPress?: () => void;
  children: ReactNode;
}) {
  const cabecera = (
    <View style={styles.cabecera}>
      <Icono nombre={icono} color={color} tamano={18} />
      <Text style={[textNino.h3, { color, flexShrink: 1 }]}>{titulo}</Text>
      {onPress && <Icono nombre="adelante" color={color} tamano={12} />}
    </View>
  );
  const estilo = [styles.tarjeta, mitad && styles.mitad];
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [...estilo, pressed && { transform: [{ scale: 0.98 }] }]}
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
      >
        {cabecera}
        {children}
      </Pressable>
    );
  }
  return (
    <View style={estilo} accessible accessibilityLabel={etiqueta}>
      {cabecera}
      {children}
    </View>
  );
}

/** Un punto por día (del más antiguo a hoy). Verde si hizo misiones; hoy lleva un anillo. Aparecen en cascada. */
function Puntos({ dias }: { dias: boolean[] }) {
  const reducido = useReducedMotion();
  const t = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  useEffect(() => {
    if (reducido) return;
    const a = Animated.timing(t, { toValue: 1, duration: 700, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [reducido, t]);

  // Una fila por semana (7 días), para leerlo como un calendario.
  const semanas = Array.from({ length: Math.ceil(dias.length / 7) }, (_, s) => dias.slice(s * 7, s * 7 + 7));
  return (
    <View style={styles.puntos}>
      {semanas.map((semana, s) => (
        <View key={s} style={styles.semana}>
          {semana.map((activo, j) => {
            const i = s * 7 + j;
        const hoy = i === dias.length - 1;
        const inicio = (i / dias.length) * 0.7;
        return (
          <Animated.View
            key={i}
            style={[
              styles.punto,
              activo ? styles.puntoActivo : styles.puntoVacio,
              hoy && styles.puntoHoy,
              {
                opacity: t.interpolate({ inputRange: [inicio, inicio + 0.3], outputRange: [0, 1], extrapolate: 'clamp' }),
                transform: [{ scale: t.interpolate({ inputRange: [inicio, inicio + 0.3], outputRange: [0.4, 1], extrapolate: 'clamp' }) }],
              },
            ]}
          />
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Barra de un día de la semana (minutos de misiones), crece al entrar. */
function Barra({ alto, indice, esHoy }: { alto: number; indice: number; esHoy: boolean }) {
  const reducido = useReducedMotion();
  const t = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  useEffect(() => {
    if (reducido) return;
    const a = Animated.sequence([Animated.delay(indice * 50), Animated.spring(t, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true })]);
    a.start();
    return () => a.stop();
  }, [indice, reducido, t]);
  return (
    <View style={styles.barraPista}>
      <Animated.View
        style={[
          styles.barra,
          { height: `${Math.max(8, alto * 100)}%`, backgroundColor: esHoy ? palette.lilaOscuro : palette.lila },
          { transform: [{ scaleY: t }], transformOrigin: 'bottom' },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  grilla: { gap: space.sm + 2 },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm + 2 },
  tarjeta: {
    gap: space.xs + 2,
    backgroundColor: palette.blanco,
    borderRadius: 22,
    padding: space.md + 2,
    ...sombra,
    shadowOpacity: 0.06,
  },
  mitad: { flexGrow: 1, flexBasis: 150 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: 2 },
  filaNumero: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.sm },
  numeroConUnidad: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs + 2 },
  numero: { color: palette.tinta, fontVariant: ['tabular-nums'] },
  derecha: { marginBottom: 4 },
  puntos: { gap: 10, marginTop: space.xs },
  semana: { flexDirection: 'row', justifyContent: 'space-between' },
  punto: { width: 22, height: 22, borderRadius: 11 },
  puntoActivo: { backgroundColor: palette.verde },
  puntoVacio: { backgroundColor: palette.campo },
  puntoHoy: { borderWidth: 3, borderColor: palette.lilaOscuro },
  barras: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 40, marginTop: space.xs },
  barraPista: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  barra: { width: '100%', borderRadius: 4 },
  insignias: { flexDirection: 'row', gap: space.xs, minHeight: 34, marginVertical: 2 },
});
