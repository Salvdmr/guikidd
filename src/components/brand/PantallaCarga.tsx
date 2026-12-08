import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { router, useRootNavigationState } from 'expo-router';
import { LogoApilado } from '@/components/brand/Logo';
import { useReducedMotion } from '@/lib/useReducedMotion';

/** Mismo crema de la pantalla de carga del sistema (app.json → expo-splash-screen), para que no se note el cambio. */
const CREMA = '#F4F1E5';

/**
 * Figuras grandes y suaves que asoman por las esquinas, con los colores de la marca un poco más claros
 * (como en la pantalla de carga diseñada para Guikidd). Medidas en proporción a la pantalla:
 * x e y son el centro (0 a 1), "lado" es el diámetro en relación al ancho.
 */
const FIGURAS = [
  { color: '#A39BEB', x: -0.06, y: 0.04, lado: 0.78, alto: 1, desde: { x: -1, y: -1 } }, // círculo lila, arriba a la izquierda
  { color: '#F8BE4C', x: 0.3, y: 1.02, lado: 0.74, alto: 1, desde: { x: -1, y: 1 } }, // círculo ámbar, abajo a la izquierda
  { color: '#A3DCC3', x: 0.88, y: 1.03, lado: 0.62, alto: 1, desde: { x: 1, y: 1 } }, // círculo verde claro, abajo a la derecha
  { color: '#2BA87A', x: 1.0, y: 0.86, lado: 0.34, alto: 1.75, desde: { x: 1, y: 1 } }, // píldora verde, abajo a la derecha
] as const;

/**
 * Pantalla de carga animada. Aparece al abrir la app, justo cuando se va la pantalla de carga
 * del sistema (esa es una imagen fija y no se puede animar).
 * 1. Las figuras de color entran desde sus esquinas con un pequeño rebote.
 * 2. El logo apilado (barras arriba, nombre abajo) llega grande y se aleja hasta su tamaño (zoom out),
 *    terminando con un rebote suave.
 * 3. Una pausa corta y todo se desvanece dejando ver la app.
 * Dura cerca de 1,8 s. Con "Reducir movimiento" todo aparece quieto y solo se desvanece.
 * Las figuras son decorativas. Mientras se ve, tapa la app (no se puede tocar nada detrás).
 *
 * Al abrir, la app siempre parte en el inicio ("¿Quién usa Guikidd hoy?"), aunque Expo Go o el
 * navegador intenten volver a la última pantalla. El cambio ocurre detrás del logo, sin que se vea.
 * Así cada participante de las pruebas parte desde el mismo lugar.
 */
export function PantallaCarga() {
  const reducido = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const escala = useRef(new Animated.Value(reducido ? 1 : 2.2)).current;
  const logo = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  const figuras = useRef(FIGURAS.map(() => new Animated.Value(reducido ? 1 : 0))).current;
  const capa = useRef(new Animated.Value(1)).current;
  const [visible, setVisible] = useState(true);
  const navegacion = useRootNavigationState();
  const listo = !!navegacion?.key;
  const yaVolvio = useRef(false);

  // Volver al inicio una sola vez, apenas la navegación esté lista.
  useEffect(() => {
    if (!listo || yaVolvio.current) return;
    // Se espera un instante: si la app abrió en el Modo Tutor, primero su candado redirige al PIN,
    // y recién después se vuelve al inicio.
    const t = setTimeout(() => {
      yaVolvio.current = true;
      if (router.canDismiss()) router.dismissAll();
      router.replace('/');
    }, 150);
    return () => clearTimeout(t);
  }, [listo]);

  useEffect(() => {
    const salir = Animated.timing(capa, { toValue: 0, duration: 320, easing: Easing.out(Easing.quad), useNativeDriver: true });
    const a = reducido
      ? Animated.sequence([Animated.delay(800), salir])
      : Animated.sequence([
          Animated.parallel([
            // Figuras: cada una entra desde su esquina, una tras otra.
            Animated.stagger(
              90,
              figuras.map((f) => Animated.spring(f, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true })),
            ),
            Animated.sequence([
              Animated.delay(120),
              Animated.parallel([
                // Zoom out: de grande a un poco más chico que su tamaño final...
                Animated.timing(escala, { toValue: 0.94, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
                Animated.timing(logo, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: true }),
              ]),
              // ...y vuelve a 1 con un rebote suave.
              Animated.spring(escala, { toValue: 1, friction: 4, tension: 90, restSpeedThreshold: 0.02, restDisplacementThreshold: 0.005, useNativeDriver: true }),
            ]),
          ]),
          Animated.delay(300),
          salir,
        ]);
    a.start(({ finished }) => finished && setVisible(false));
    return () => a.stop();
  }, [reducido, escala, logo, figuras, capa]);

  if (!visible) return null;
  const anchoNombre = Math.min(width * 0.66, 320);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.capa, { opacity: capa }]}>
      <View style={StyleSheet.absoluteFill} accessible={false} importantForAccessibility="no-hide-descendants">
        {FIGURAS.map((f, i) => {
          const ancho = f.lado * width;
          const alto = ancho * f.alto;
          return (
            <Animated.View
              key={f.color}
              style={{
                position: 'absolute',
                left: f.x * width - ancho / 2,
                top: f.y * height - alto / 2,
                width: ancho,
                height: alto,
                borderRadius: ancho / 2,
                backgroundColor: f.color,
                opacity: figuras[i].interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
                transform: [
                  { translateX: figuras[i].interpolate({ inputRange: [0, 1], outputRange: [f.desde.x * ancho * 0.5, 0] }) },
                  { translateY: figuras[i].interpolate({ inputRange: [0, 1], outputRange: [f.desde.y * alto * 0.5, 0] }) },
                  { scale: figuras[i].interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
                ],
              }}
            />
          );
        })}
      </View>
      <Animated.View style={{ opacity: logo, transform: [{ scale: escala }] }}>
        <LogoApilado ancho={anchoNombre} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  capa: { backgroundColor: CREMA, alignItems: 'center', justifyContent: 'center', zIndex: 100, overflow: 'hidden' },
});
