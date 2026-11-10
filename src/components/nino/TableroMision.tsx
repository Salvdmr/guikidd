import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { EscenaNivel } from '@/components/nino/EscenaNivel';
import { AvatarNino } from '@/components/ui/AvatarNino';
import { Icono } from '@/components/ui/Icono';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { calcularNivel } from '@/lib/progreso';
import { Mision, Nino } from '@/lib/datos';
import { palette, textNino } from '@/theme/tokens';

const ALTO = 150;
const MARGEN = 26;
const PARADA = 26;
const FICHA = 36;

/**
 * Tablero de la misión, como un juego de mesa: sobre el paisaje del nivel del niño, un sendero
 * con la salida, una parada numerada por paso y la meta con su bandera. La ficha es su avatar.
 *  - Antes de empezar espera en la salida; al empezar, salta a la primera parada.
 *  - Con cada paso logrado avanza a la siguiente, y el sendero recorrido se pinta de verde.
 *  - Con todos los pasos (o ya enviada), llega a la meta.
 * El salto dura 0,6 s; con "Reducir movimiento" la ficha aparece directo en su lugar.
 * El texto del paso actual va debajo, en la tarjeta; aquí VoiceOver lee un resumen.
 */
export function TableroMision({ mision: m, nino }: { mision: Mision; nino: Nino }) {
  const reducido = useReducedMotion();
  const [ancho, setAncho] = useState(0);
  const total = m.pasos.length;
  const hechos = m.pasos.filter((p) => p.hecho).length;
  const terminada = m.estado === 'enviada' || m.estado === 'aprobada' || (total > 0 && hechos === total);
  const empezada = m.estado !== 'disponible' || hechos > 0;
  // Paradas: 0 = salida, 1..total = pasos, total + 1 = meta.
  const lugar = terminada ? total + 1 : empezada ? hechos + 1 : 0;

  // Posición de cada parada: repartidas a lo ancho, subiendo y bajando como un sendero.
  const paradas = Array.from({ length: total + 2 }, (_, i) => {
    const x = MARGEN + (i * (ancho - 2 * MARGEN)) / (total + 1);
    const y = i === 0 ? ALTO * 0.74 : i === total + 1 ? ALTO * 0.36 : i % 2 === 1 ? ALTO * 0.4 : ALTO * 0.72;
    return { x, y };
  });
  const tramo = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const mx = (a.x + b.x) / 2;
    return `M${a.x} ${a.y} C${mx} ${a.y} ${mx} ${b.y} ${b.x} ${b.y}`;
  };

  // La ficha se mueve de parada en parada con un saltito.
  const posicion = useRef(new Animated.Value(lugar)).current;
  const salto = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reducido) {
      posicion.setValue(lugar);
      return;
    }
    salto.setValue(0);
    const a = Animated.parallel([
      Animated.timing(posicion, { toValue: lugar, duration: 600, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      Animated.sequence([
        Animated.timing(salto, { toValue: 1, duration: 300, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(salto, { toValue: 0, duration: 300, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]),
    ]);
    a.start();
    return () => a.stop();
  }, [lugar, reducido, posicion, salto]);

  const listo = ancho > 0;
  const rango = paradas.map((_, i) => i);
  const etiqueta = terminada
    ? '¡Llegaste a la meta!'
    : empezada
      ? `Vas en el paso ${hechos + 1} de ${total}.`
      : `Estás en la salida. La misión tiene ${total} pasos.`;

  return (
    <View
      style={styles.tablero}
      onLayout={(e: LayoutChangeEvent) => setAncho(e.nativeEvent.layout.width)}
      accessible
      accessibilityLabel={`Mapa de la misión: ${etiqueta}`}
    >
      <View style={StyleSheet.absoluteFill}>
        <EscenaNivel nivel={calcularNivel(nino.xp).nivel} id={`tablero-${m.id}`} recuadro />
      </View>

      {listo && (
        <Svg width={ancho} height={ALTO} style={StyleSheet.absoluteFill}>
          {paradas.slice(1).map((p, i) => {
            const recorrido = i < lugar;
            const d = tramo(paradas[i], p);
            return recorrido ? (
              <Path key={`t${i}`} d={d} stroke={palette.esmeraldaOscuro} strokeWidth={6} strokeLinecap="round" fill="none" />
            ) : (
              // Puntos blancos con contorno lila: se ven sobre cielos claros y oscuros.
              <Path key={`t${i}`} d={d} stroke={palette.lilaOscuro} strokeWidth={8} strokeDasharray="1 11" strokeLinecap="round" fill="none" />
            );
          })}
          {paradas.slice(1).map((p, i) =>
            i < lugar ? null : (
              <Path key={`b${i}`} d={tramo(paradas[i], p)} stroke={palette.blanco} strokeWidth={4} strokeDasharray="1 11" strokeLinecap="round" fill="none" />
            ),
          )}
          {/* Salida */}
          <Circle cx={paradas[0].x} cy={paradas[0].y} r={9} fill={palette.esmeraldaOscuro} stroke={palette.blanco} strokeWidth={2.5} />
        </Svg>
      )}

      {/* Paradas de los pasos: ✓ hecho · número en ámbar el actual · número en blanco los que faltan */}
      {listo &&
        m.pasos.map((p, i) => {
          const { x, y } = paradas[i + 1];
          const actual = !terminada && empezada && i === hechos;
          return (
            <View
              key={p.id}
              style={[
                styles.parada,
                { left: x - PARADA / 2, top: y - PARADA / 2 },
                p.hecho ? styles.paradaHecha : actual ? styles.paradaActual : styles.paradaFalta,
              ]}
            >
              {p.hecho ? (
                <Icono nombre="check" color={palette.blanco} tamano={12} />
              ) : (
                <Text style={[textNino.mini, { color: actual ? palette.ambarProfundo : palette.lilaOscuro, lineHeight: 18 }]}>{i + 1}</Text>
              )}
            </View>
          );
        })}

      {/* Meta */}
      {listo && (
        <View style={[styles.meta, { left: paradas[total + 1].x - 17, top: paradas[total + 1].y - 17 }]}>
          <Icono nombre="misiones" color={palette.blanco} tamano={16} />
        </View>
      )}

      {/* La ficha: el avatar del niño */}
      {listo && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ficha,
            {
              transform: [
                { translateX: posicion.interpolate({ inputRange: rango, outputRange: paradas.map((p) => p.x - FICHA / 2) }) },
                { translateY: posicion.interpolate({ inputRange: rango, outputRange: paradas.map((p) => p.y - FICHA - 8) }) },
                { translateY: salto.interpolate({ inputRange: [0, 1], outputRange: [0, -16] }) },
              ],
            },
          ]}
        >
          <AvatarNino nino={nino} tamano={FICHA - 6} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tablero: { height: ALTO, borderRadius: 18, overflow: 'hidden' },
  parada: {
    position: 'absolute',
    width: PARADA,
    height: PARADA,
    borderRadius: PARADA / 2,
    borderWidth: 2.5,
    borderColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paradaHecha: { backgroundColor: palette.esmeraldaOscuro },
  paradaActual: { backgroundColor: palette.ambarBorde },
  paradaFalta: { backgroundColor: palette.blanco, borderColor: palette.lilaSuave },
  meta: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: palette.ambarMedio,
    borderWidth: 3,
    borderColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ficha: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: FICHA,
    height: FICHA,
    borderRadius: FICHA / 2,
    backgroundColor: palette.blanco,
    borderWidth: 3,
    borderColor: palette.ambar,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
