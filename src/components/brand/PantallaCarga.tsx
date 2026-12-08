import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { LogoFijo } from '@/components/brand/Logo';
import { useReducedMotion } from '@/lib/useReducedMotion';

/** Mismo crema de la pantalla de carga del sistema (app.json → expo-splash-screen), para que no se note el cambio. */
const CREMA = '#F4F1E5';

/**
 * Pantalla de carga animada. Aparece al abrir la app, justo cuando se va la pantalla de carga
 * del sistema (esa es una imagen fija y no se puede animar).
 * 1. El logo completo (barras y nombre) llega grande y se aleja hasta su tamaño (zoom out).
 * 2. Termina con un rebote suave, como un resorte.
 * 3. Una pausa corta y la capa se desvanece dejando ver la app.
 * Dura cerca de 1,6 s. Con "Reducir movimiento" no hay zoom ni rebote: el logo se muestra quieto y se desvanece.
 * Mientras se ve, tapa la app (no se puede tocar nada detrás).
 */
export function PantallaCarga() {
  const reducido = useReducedMotion();
  const escala = useRef(new Animated.Value(reducido ? 1 : 2.2)).current;
  const logo = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  const capa = useRef(new Animated.Value(1)).current;
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const salir = Animated.timing(capa, { toValue: 0, duration: 300, easing: Easing.out(Easing.quad), useNativeDriver: true });
    const a = reducido
      ? Animated.sequence([Animated.delay(700), salir])
      : Animated.sequence([
          Animated.parallel([
            // Zoom out: de grande a un poco más chico que su tamaño final...
            Animated.timing(escala, { toValue: 0.94, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
            Animated.timing(logo, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          ]),
          // ...y vuelve a 1 con un rebote suave.
          Animated.spring(escala, { toValue: 1, friction: 4, tension: 90, restSpeedThreshold: 0.02, restDisplacementThreshold: 0.005, useNativeDriver: true }),
          Animated.delay(250),
          salir,
        ]);
    a.start(({ finished }) => finished && setVisible(false));
    return () => a.stop();
  }, [reducido, escala, logo, capa]);

  if (!visible) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.capa, { opacity: capa }]}>
      <Animated.View style={{ opacity: logo, transform: [{ scale: escala }] }}>
        <LogoFijo tamano={60} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  capa: { backgroundColor: CREMA, alignItems: 'center', justifyContent: 'center', zIndex: 100 },
});
