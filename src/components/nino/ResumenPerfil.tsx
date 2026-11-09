import { ReactNode, useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icono, NombreIcono } from '@/components/ui/Icono';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ImagenInsignia } from '@/components/nino/Logros';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { cumplidasDe, diasActivosDe, Insignia, rachaDe, resumenSemanaDe } from '@/lib/estadisticas';
import { diasAtras, letraDia, nombreDia } from '@/lib/tiempo';
import { Evento } from '@/lib/datos';
import { palette, radius, space, textNino } from '@/theme/tokens';

type Tema = { fondo: string; borde: string; fuerte: string };
const VERDE: Tema = { fondo: palette.esmeraldaFondo, borde: palette.esmeraldaBorde, fuerte: palette.esmeraldaOscuro };
const LILA: Tema = { fondo: palette.lilaClaro, borde: palette.lilaSuave, fuerte: palette.lilaOscuro };
const AMBAR: Tema = { fondo: palette.ambarFondo, borde: palette.ambarSuave, fuerte: palette.ambarOscuro };

/**
 * Resumen del Perfil en tarjetas tipo "widget", cada una con su color: verde (su semana),
 * lila (misiones) y ámbar (insignias). Número grande del color de la tarjeta y un dibujo simple
 * que un niño entiende de un vistazo. Todo en positivo: nunca se destaca un cero.
 */
export function ResumenPerfil({ ninoId, eventos, insignias }: { ninoId: string; eventos: Evento[]; insignias: Insignia[] }) {
  const router = useRouter();
  const ahora = new Date();
  const racha = rachaDe(eventos, ninoId);
  const semana = diasActivosDe(eventos, ninoId, 7, ahora);
  const activos = semana.filter(Boolean).length;
  const cumplidas = cumplidasDe(eventos, ninoId);
  const estaSemana = resumenSemanaDe(eventos, ninoId, ahora).misiones;
  const ganadas = insignias.filter((i) => i.lograda);
  const ultimas = ganadas.slice(-3);
  const resto = ganadas.length - ultimas.length;
  const mensaje = racha > 0 ? (racha === 1 ? '¡Llevas 1 día seguido!' : `¡Llevas ${racha} días seguidos!`) : '¡Empieza tu racha hoy!';

  return (
    <View style={styles.grilla}>
      {/* Su semana: un círculo por día, con su letra */}
      <Tarjeta
        tema={VERDE}
        icono="calendario"
        titulo="Mi semana"
        extra={`${activos} de 7 días`}
        etiqueta={`Mi semana: hiciste misiones ${activos} de los últimos 7 días. ${mensaje}`}
      >
        <View style={styles.semana}>
          {semana.map((hecho, i) => {
            const fecha = diasAtras(ahora, 6 - i);
            return <Dia key={i} hecho={hecho} hoy={i === 6} letra={letraDia(fecha)} nombre={nombreDia(fecha)} indice={i} />;
          })}
        </View>
        <Text style={[textNino.cuerpoBold, { color: VERDE.fuerte }]}>{mensaje}</Text>
      </Tarjeta>

      <View style={styles.fila}>
        {/* Misiones: total y cuántas esta semana */}
        <Tarjeta
          tema={LILA}
          icono="misiones"
          titulo="Misiones"
          mitad
          etiqueta={`${cumplidas} misiones cumplidas. ${estaSemana} esta semana.`}
        >
          <NumeroAnimado valor={cumplidas} style={[textNino.display, styles.numero, { color: LILA.fuerte }]} />
          <Text style={[textNino.etiqueta, { color: palette.tintaSuave }]}>cumplidas</Text>
          <View style={styles.pie}>
            <View style={[styles.pastilla, { borderColor: LILA.borde }]}>
              <Text style={[textNino.mini, { color: LILA.fuerte }]}>
                {estaSemana > 0 ? `+${estaSemana} esta semana` : 'Tu próxima te espera'}
              </Text>
            </View>
          </View>
        </Tarjeta>

        {/* Insignias: las últimas como fichas; abre Mis logros */}
        <Tarjeta
          tema={AMBAR}
          icono="trofeo"
          titulo="Insignias"
          mitad
          onPress={() => router.push('/mis-logros')}
          etiqueta={`${ganadas.length} de ${insignias.length} insignias. Ver mis logros.`}
        >
          <View style={styles.numeroConUnidad}>
            <NumeroAnimado valor={ganadas.length} style={[textNino.display, styles.numero, { color: AMBAR.fuerte }]} />
            <Text style={[textNino.etiqueta, { color: palette.tintaSuave }]}>de {insignias.length}</Text>
          </View>
          <View style={styles.fichas}>
            {ultimas.map((i, n) => (
              <View key={i.id} style={[styles.ficha, n > 0 && styles.fichaEncima]}>
                <ImagenInsignia insignia={i} tamano={36} />
              </View>
            ))}
            {resto > 0 && (
              <View style={[styles.ficha, styles.fichaEncima, styles.mas]}>
                <Text style={[textNino.mini, { color: AMBAR.fuerte }]}>+{resto}</Text>
              </View>
            )}
          </View>
          <View style={styles.pie}>
            <ProgressBar
              progreso={ganadas.length / Math.max(1, insignias.length)}
              color={palette.ambar}
              fondo={palette.blanco}
              alto={10}
              etiquetaAccesible="Avance de insignias"
            />
          </View>
        </Tarjeta>
      </View>
    </View>
  );
}

function Tarjeta({
  tema,
  icono,
  titulo,
  extra,
  etiqueta,
  mitad,
  onPress,
  children,
}: {
  tema: Tema;
  icono: NombreIcono;
  titulo: string;
  /** Dato corto a la derecha del título ("3 de 7 días"). */
  extra?: string;
  etiqueta: string;
  mitad?: boolean;
  onPress?: () => void;
  children: ReactNode;
}) {
  const cabecera = (
    <View style={styles.cabecera}>
      <Icono nombre={icono} color={tema.fuerte} tamano={18} />
      <Text style={[textNino.h3, { color: tema.fuerte, flex: 1 }]}>{titulo}</Text>
      {extra && <Text style={[textNino.etiqueta, { color: tema.fuerte }]}>{extra}</Text>}
      {onPress && <Icono nombre="adelante" color={tema.fuerte} tamano={12} />}
    </View>
  );
  const estilo = [styles.tarjeta, { backgroundColor: tema.fondo, borderColor: tema.borde }, mitad && styles.mitad];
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

/** Un día de la semana: círculo con check si hizo misiones; "hoy" con anillo lila. El check entra con un saltito. */
function Dia({ hecho, hoy, letra, nombre, indice }: { hecho: boolean; hoy: boolean; letra: string; nombre: string; indice: number }) {
  const reducido = useReducedMotion();
  const salto = useRef(new Animated.Value(reducido || !hecho ? 1 : 0)).current;
  useEffect(() => {
    if (reducido || !hecho) return;
    const a = Animated.sequence([
      Animated.delay(indice * 60),
      Animated.spring(salto, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true }),
    ]);
    a.start();
    return () => a.stop();
  }, [hecho, indice, reducido, salto]);

  return (
    <View style={styles.dia} accessible={false}>
      <Animated.View style={[styles.circulo, hecho ? styles.circuloHecho : styles.circuloVacio, hoy && styles.circuloHoy, { transform: [{ scale: salto }] }]}>
        {hecho && <Icono nombre="check" color={palette.blanco} tamano={14} />}
      </Animated.View>
      <Text style={[textNino.mini, { color: hoy ? palette.lilaOscuro : palette.tintaSuave }]} accessibilityLabel={nombre}>
        {hoy ? 'Hoy' : letra}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grilla: { gap: space.sm + 2 },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm + 2 },
  tarjeta: { gap: space.xs + 2, borderRadius: 22, borderWidth: 1, padding: space.md + 2 },
  mitad: { flexGrow: 1, flexBasis: 150 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: 2 },
  semana: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: space.xs },
  dia: { alignItems: 'center', gap: 4 },
  circulo: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  circuloHecho: { backgroundColor: palette.verdeOscuro },
  circuloVacio: { backgroundColor: palette.blanco, borderWidth: 2, borderColor: palette.esmeraldaBorde },
  circuloHoy: { borderWidth: 3, borderColor: palette.lilaOscuro },
  numeroConUnidad: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs + 2 },
  numero: { fontVariant: ['tabular-nums'] },
  // Lo de abajo queda pegado al borde inferior: las dos tarjetas se ven parejas aunque midan distinto.
  pie: { flex: 1, justifyContent: 'flex-end', marginTop: space.xs },
  pastilla: {
    alignSelf: 'flex-start',
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm + 2,
    paddingVertical: 4,
  },
  fichas: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  ficha: { borderRadius: 22, borderWidth: 3, borderColor: palette.ambarFondo },
  fichaEncima: { marginLeft: -12 },
  mas: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.blanco },
});
