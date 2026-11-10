import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pastilla } from '@/components/nino/Pastilla';
import { avanceMision, useFamilia } from '@/lib/familia';
import { TableroMision } from '@/components/nino/TableroMision';
import { leerEnVoz } from '@/lib/audioguia';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { Mision } from '@/lib/datos';
import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';
import { Boton } from '@/components/ui/Boton';

type Props = { mision: Mision; onAbrir: () => void };

/**
 * Tarjeta grande de "Misión en curso" (o "Tu próxima aventura" si aún no empieza ninguna).
 * Va siempre arriba de la lista, sin depender del orden de las misiones.
 *
 * Animaciones pensadas para niños, cortas (todas terminan antes de 3 s) y sin destellos.
 * Con "Reducir movimiento" no hay ninguna: todo aparece en su lugar.
 *  1. La tarjeta sube y aparece.
 *  2. El ícono de la misión "salta" y se mueve como saludando.
 *  3. Tres estrellitas brillan una vez alrededor del ícono.
 *  4. En el tablero, su ficha salta hasta el paso en que va (ver TableroMision).
 */
export function MisionEnCurso({ mision: m, onAbrir }: Props) {
  const reducido = useReducedMotion();
  const { ninos } = useFamilia();
  const nino = ninos[m.ninoId];
  const avance = avanceMision(m);
  const enCurso = m.estado === 'en_curso';
  const indiceActual = m.pasos.findIndex((p) => !p.hecho);
  const pasoActual = indiceActual >= 0 ? m.pasos[indiceActual] : null;

  // Valores de animación: empiezan "listos" si hay que reducir movimiento.
  const entrada = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  const salto = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  const brillo = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducido) {
      entrada.setValue(1);
      salto.setValue(1);
      brillo.setValue(0);
      return;
    }
    entrada.setValue(0);
    salto.setValue(0);
    brillo.setValue(0);
    const secuencia = Animated.parallel([
      Animated.timing(entrada, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.sequence([
        Animated.delay(200),
        Animated.spring(salto, { toValue: 1, useNativeDriver: true, speed: 8, bounciness: 14 }),
      ]),
      Animated.sequence([
        Animated.delay(450),
        Animated.timing(brillo, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]),
    ]);
    secuencia.start();
    return () => secuencia.stop();
    // Se repite al cambiar de misión (por ejemplo, al cambiar de niño).
  }, [m.id, reducido, entrada, salto, brillo]);

  const etiqueta = enCurso ? 'EN CURSO' : 'TU PRÓXIMA AVENTURA';
  const textoBoton = enCurso ? 'Continuar' : 'Empezar';

  return (
    <Animated.View
      style={{
        opacity: entrada,
        transform: [{ translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
      }}
    >
      <LinearGradient
        colors={[palette.lilaHeroInicio, palette.lilaHeroFin]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.tarjeta}
      >
        {/* Etiqueta y premios */}
        <View style={styles.filaSuperior}>
          <Text style={styles.etiqueta}>
            {enCurso ? '▶ ' : '✦ '}
            {etiqueta}
          </Text>
          <View style={styles.premios}>
            <Pastilla tipo="xpBrillante" texto={`+${m.xp} XP`} />
            <Pastilla tipo="translucida" texto={`+${m.minutos} min`} />
          </View>
        </View>

        {/* Ícono animado y título */}
        <View style={styles.filaTitulo}>
          <View style={styles.iconoCaja} accessible={false}>
            <Animated.View
              style={[
                styles.icono,
                {
                  transform: [
                    { scale: salto.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) },
                    {
                      rotate: salto.interpolate({
                        inputRange: [0, 0.6, 0.8, 1],
                        outputRange: ['-12deg', '10deg', '-4deg', '0deg'],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Text style={styles.emoji}>{m.icono}</Text>
            </Animated.View>
            {!reducido && <Estrellas brillo={brillo} />}
          </View>
          <View style={styles.textos}>
            <Text style={[textNino.h1, { color: palette.blanco }]} accessibilityRole="header">
              {m.titulo}
            </Text>
            <Text style={[textNino.cuerpo, { color: palette.blanco }]}>{m.subtitulo}</Text>
          </View>
        </View>

        {/* Camino de pasos como tablero de juego: ✓ hecho · número en ámbar el actual · número los que faltan */}
        <View
          style={styles.camino}
          accessible
          accessibilityLabel={`${avance.hechos} de ${avance.total} pasos hechos.${
            pasoActual ? ` Siguiente paso: ${pasoActual.texto}.` : ' ¡Todos los pasos listos!'
          }`}
        >
          {/* Tablero: paisaje de su nivel, sendero con paradas y su avatar como ficha */}
          {nino && <TableroMision mision={m} nino={nino} />}
          <Text style={[textNino.etiqueta, { color: palette.blanco }]}>
            {pasoActual ? `Siguiente paso: ${pasoActual.texto}` : '¡Todos los pasos listos! Avísale a tu tutor.'}
          </Text>
        </View>

        {/* Acciones: escuchar (borde) y continuar (relleno), mismo tamaño */}
        <View style={styles.acciones}>
          <Boton
            texto="Escuchar"
            onPress={() => leerEnVoz(m.audio)}
            variante="contorno"
            icono="parlante"
            accessibilityLabel={`Escuchar la misión ${m.titulo}`}
            style={styles.botonFlex}
          />
          <Boton
            texto={textoBoton}
            onPress={onAbrir}
            variante="blanco"
            icono="play"
            accessibilityLabel={`${textoBoton} la misión ${m.titulo}`}
            style={styles.botonFlex}
          />
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

/** Tres estrellitas que aparecen, crecen y se apagan una vez alrededor del ícono (decorativas). */
function Estrellas({ brillo }: { brillo: Animated.Value }) {
  const posiciones = [
    { top: -10, left: -8, retraso: 0 },
    { top: -14, right: -10, retraso: 0.2 },
    { bottom: -8, right: -12, retraso: 0.4 },
  ];
  return (
    <>
      {posiciones.map(({ retraso, ...pos }, i) => {
        const inicio = retraso;
        const pico = Math.min(1, retraso + 0.3);
        const fin = Math.min(1, retraso + 0.6);
        return (
          <Animated.Text
            key={i}
            accessible={false}
            style={[
              styles.estrella,
              pos,
              {
                opacity: brillo.interpolate({
                  inputRange: [0, inicio, pico, fin, 1],
                  outputRange: [0, 0, 1, 0, 0],
                }),
                transform: [
                  {
                    scale: brillo.interpolate({
                      inputRange: [0, inicio, pico, fin, 1],
                      outputRange: [0.3, 0.3, 1.2, 0.6, 0.6],
                    }),
                  },
                ],
              },
            ]}
          >
            ✦
          </Animated.Text>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  tarjeta: { borderRadius: radius.lg, padding: space.lg + 4, gap: space.lg, ...sombra, shadowOpacity: 0.2 },
  filaSuperior: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  etiqueta: {
    ...textNino.mini,
    color: palette.blanco,
    backgroundColor: palette.sombraClara,
    paddingHorizontal: space.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
    letterSpacing: 0.6,
  },
  premios: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2 },
  filaTitulo: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  iconoCaja: { width: 64, height: 64 },
  icono: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra,
    shadowOpacity: 0.2,
  },
  emoji: { fontSize: 34 },
  estrella: { position: 'absolute', fontSize: 18, color: palette.ambarBorde },
  textos: { flex: 1, gap: 2 },
  camino: {
    gap: space.sm + 2,
    backgroundColor: palette.sombraClara,
    borderRadius: radius.md,
    padding: space.md + 2,
  },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  botonFlex: { flexGrow: 1, flexBasis: 'auto' },
});
