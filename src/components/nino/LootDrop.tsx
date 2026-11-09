import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { vibrarExito } from '@/lib/hapticos';
import { palette } from '@/theme/tokens';

export type Punto = { x: number; y: number };

const PIEZAS = 18;
const MONEDAS = 5;
const COLORES = [palette.ambar, palette.lila, palette.ambarBorde, palette.lilaOscuro];
const DURACION_CONFETI = 1500;
const ESPERA_MONEDAS = 350;
const VUELO_MONEDA = 700;
const ENTRE_MONEDAS = 110;

/**
 * Momento "premio": confeti ámbar y lila que salta desde la estrella y monedas que vuelan
 * desde los minutos ganados hasta el banco. Dura menos de 2 s, no destella y es decorativo
 * (VoiceOver ya anuncia el premio). Quien lo usa lo omite con "Reducir movimiento" y lo puede saltar tocando.
 */
export function LootDrop({ centro, desde, hasta, onFin }: { centro: Punto; desde: Punto; hasta: Punto; onFin: () => void }) {
  const confeti = useRef(new Animated.Value(0)).current;
  const monedas = useRef(Array.from({ length: MONEDAS }, () => new Animated.Value(0))).current;

  // Cada pieza sale en una dirección distinta, con su color, tamaño y giro.
  const piezas = useMemo(
    () =>
      Array.from({ length: PIEZAS }, (_, i) => {
        const angulo = (i / PIEZAS) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const distancia = 70 + Math.random() * 70;
        return {
          dx: Math.cos(angulo) * distancia,
          dy: Math.sin(angulo) * distancia,
          giro: Math.round(Math.random() * 540 - 270),
          color: COLORES[i % COLORES.length],
          redonda: i % 3 === 0,
          lado: 8 + Math.round(Math.random() * 5),
        };
      }),
    [],
  );

  useEffect(() => {
    const a = Animated.parallel([
      Animated.timing(confeti, { toValue: 1, duration: DURACION_CONFETI, easing: Easing.linear, useNativeDriver: true }),
      Animated.sequence([
        Animated.delay(ESPERA_MONEDAS),
        Animated.stagger(
          ENTRE_MONEDAS,
          monedas.map((m) => Animated.timing(m, { toValue: 1, duration: VUELO_MONEDA, easing: Easing.inOut(Easing.cubic), useNativeDriver: true })),
        ),
      ]),
    ]);
    // Vibra de éxito cuando la primera moneda llega al banco.
    const vibra = setTimeout(vibrarExito, ESPERA_MONEDAS + VUELO_MONEDA);
    a.start(({ finished }) => finished && onFin());
    return () => {
      clearTimeout(vibra);
      a.stop();
    };
    // Una sola vez, al aparecer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dx = hasta.x - desde.x;
  const dy = hasta.y - desde.y;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {piezas.map((p, i) => (
        <Animated.View
          key={`c${i}`}
          style={{
            position: 'absolute',
            left: centro.x - p.lado / 2,
            top: centro.y - p.lado / 2,
            width: p.lado,
            height: p.redonda ? p.lado : p.lado * 0.6,
            borderRadius: p.redonda ? p.lado / 2 : 2,
            backgroundColor: p.color,
            opacity: confeti.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
            transform: [
              // Sale disparada y después cae, como si tuviera peso.
              { translateX: confeti.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, p.dx, p.dx * 1.25] }) },
              { translateY: confeti.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, p.dy - 30, p.dy + 130] }) },
              { rotate: confeti.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.giro}deg`] }) },
            ],
          }}
        />
      ))}
      {monedas.map((m, i) => (
        <Animated.View
          key={`m${i}`}
          style={[
            styles.moneda,
            {
              left: desde.x - 13 + (i - 2) * 6,
              top: desde.y - 13,
              opacity: m.interpolate({ inputRange: [0, 0.05, 0.85, 1], outputRange: [0, 1, 1, 0] }),
              transform: [
                { translateX: m.interpolate({ inputRange: [0, 1], outputRange: [0, dx - (i - 2) * 6] }) },
                // Un arco: sube un poco y baja al banco.
                { translateY: m.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, dy / 2 - 60, dy] }) },
                { scale: m.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0.5] }) },
              ],
            },
          ]}
        >
          <View style={styles.monedaCentro} />
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  moneda: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: palette.ambar,
    borderWidth: 2,
    borderColor: palette.ambarMedio,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monedaCentro: { width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: palette.ambarBorde },
});
