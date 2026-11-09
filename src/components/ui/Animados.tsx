import { ReactNode, useEffect, useRef } from 'react';
import Svg, { Path } from 'react-native-svg';
import { Icono } from '@/components/ui/Icono';
import { IconoNav, NombreNav } from '@/components/ui/IconosNav';
import { Animated, ColorValue, Easing, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useReducedMotion } from '@/lib/useReducedMotion';

type Props = { children?: ReactNode; style?: StyleProp<ViewStyle> };

/**
 * Flota una vez hacia arriba y abajo (2,6 s) y se queda quieto.
 * Dura menos de 3 s y no se repite (WCAG 2.2.2). Quieto con "Reducir movimiento".
 */
export function Flotar({ children, style }: Props) {
  const reducido = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducido) {
      t.setValue(0);
      return;
    }
    const ciclo = Animated.sequence([
      Animated.timing(t, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(t, { toValue: 0, duration: 1300, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    ]);
    ciclo.start();
    return () => ciclo.stop();
  }, [reducido, t]);

  return (
    <Animated.View
      style={[
        style,
        {
          transform: [
            { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) },
            { scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Onda que crece y se desvanece dos veces (2,4 s en total) detrás de la estrella de celebración.
 * Menos de 3 s, sin destellos (menos de 1 por segundo). Se omite con "Reducir movimiento".
 */
export function Onda({ style }: { style?: StyleProp<ViewStyle> }) {
  const reducido = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducido) return;
    const ciclo = Animated.loop(
      Animated.timing(t, { toValue: 1, duration: 1200, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      { iterations: 2 },
    );
    ciclo.start();
    return () => ciclo.stop();
  }, [reducido, t]);

  if (reducido) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        style,
        {
          opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
          transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.35] }) }],
        },
      ]}
    />
  );
}

/**
 * Reloj de arena que se da vuelta con calma: "tu misión está esperando", no "te castigamos".
 * Gira 3 veces (cada 2 s) y se queda quieto, para no distraer (WCAG 2.2.2). Quieto con "Reducir movimiento".
 */
export function RelojArena({ color, tamano }: { color: string; tamano: number }) {
  const reducido = useReducedMotion();
  const giro = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducido) {
      giro.setValue(0);
      return;
    }
    giro.setValue(0);
    const vuelta = (hasta: number) =>
      Animated.sequence([
        Animated.delay(1400),
        Animated.timing(giro, { toValue: hasta, duration: 600, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      ]);
    const a = Animated.sequence([vuelta(1), vuelta(2), vuelta(3)]);
    a.start();
    return () => a.stop();
  }, [reducido, giro]);

  return (
    <Animated.View
      accessible={false}
      style={{ transform: [{ rotate: giro.interpolate({ inputRange: [0, 3], outputRange: ['0deg', '540deg'] }) }] }}
    >
      <Icono nombre="espera" color={color} tamano={tamano} />
    </Animated.View>
  );
}

/**
 * Entrada escalonada para listas: cada elemento aparece subiendo un poco, 65 ms después del anterior.
 * Resorte con un rebote moderado (modo niño). Con "Reducir movimiento", solo un fundido corto.
 */
export function EntradaEscalonada({ indice, children, style }: Props & { indice: number }) {
  const reducido = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const a = reducido
      ? Animated.timing(t, { toValue: 1, duration: 200, useNativeDriver: true })
      : Animated.sequence([
          Animated.delay(Math.min(indice, 8) * 65),
          Animated.spring(t, { toValue: 1, friction: 7, tension: 90, useNativeDriver: true }),
        ]);
    a.start();
    return () => a.stop();
    // Solo al aparecer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
          transform: reducido ? [] : [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Rebote al tocar una tarjeta: se achica un poco con un resorte y vuelve.
 * Devuelve el estilo para un Animated.View y los manejadores para el Pressable.
 */
export function useRebote(escalaMinima = 0.97) {
  const reducido = useReducedMotion();
  const escala = useRef(new Animated.Value(1)).current;
  const ir = (valor: number) => {
    if (reducido) return;
    Animated.spring(escala, { toValue: valor, friction: 4, tension: 240, useNativeDriver: true }).start();
  };
  return {
    estilo: { transform: [{ scale: escala }] },
    onPressIn: () => ir(escalaMinima),
    onPressOut: () => ir(1),
  };
}

const RutaAnimada = Animated.createAnimatedComponent(Path);
/** Largo aproximado del trazo del check (para dibujarlo de principio a fin). */
const LARGO_CHECK = 26;

/**
 * Check que se dibuja: el círculo aparece con un pequeño salto (aplastar y estirar)
 * y luego el visto se traza solo. Unos 700 ms. Con "Reducir movimiento" aparece completo.
 */
export function CheckDibujado({ tamano, fondo, color }: { tamano: number; fondo: string; color: string }) {
  const reducido = useReducedMotion();
  const salto = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  const trazo = useRef(new Animated.Value(reducido ? 1 : 0)).current;

  useEffect(() => {
    if (reducido) return;
    const a = Animated.sequence([
      Animated.spring(salto, { toValue: 1, friction: 4, tension: 140, useNativeDriver: true }),
      Animated.timing(trazo, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
    ]);
    a.start();
    return () => a.stop();
    // Solo al aparecer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Animated.View
      accessible={false}
      style={{
        width: tamano,
        height: tamano,
        borderRadius: tamano / 2,
        backgroundColor: fondo,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [
          { scaleX: salto.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.4, 1.12, 1] }) },
          { scaleY: salto.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.4, 0.92, 1] }) },
        ],
      }}
    >
      <Svg width={tamano * 0.5} height={tamano * 0.5} viewBox="0 0 28 28">
        <RutaAnimada
          d="M6 14.5 L11.5 20 L22 8"
          stroke={color}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          strokeDasharray={LARGO_CHECK}
          strokeDashoffset={trazo.interpolate({ inputRange: [0, 1], outputRange: [LARGO_CHECK, 0] })}
        />
      </Svg>
    </Animated.View>
  );
}

/**
 * Gesto propio de cada ícono al elegirlo (g va de 0 a 1 en unos 0,4 s):
 * la bandera ondea, el libro se abre, el trofeo salta, la carita asiente, las barras crecen...
 */
function gestoDe(nombre: NombreNav, g: Animated.Value) {
  switch (nombre) {
    case 'misiones':
      return [{ rotate: g.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: ['0deg', '-14deg', '10deg', '-5deg', '0deg'] }) }];
    case 'libro':
      return [{ scaleX: g.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 1.25, 1] }) }];
    case 'trofeo':
      return [{ translateY: g.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, -7, 0] }) }];
    case 'perfil':
      return [{ rotate: g.interpolate({ inputRange: [0, 0.35, 0.7, 1], outputRange: ['0deg', '16deg', '-8deg', '0deg'] }) }];
    case 'casa':
      return [{ translateY: g.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, -5, 0] }) }];
    case 'checkCirculo':
      return [{ rotate: g.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', '-18deg', '0deg'] }) }];
    case 'grafico':
      return [{ scaleY: g.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.6, 1.12, 1] }) }];
    case 'biblioteca':
      return [{ scaleX: g.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 1.18, 1] }) }];
  }
}

/**
 * Ícono de pestaña. Al elegirlo:
 *  - aparece detrás una pastilla de su color (se lee "estás aquí" también por la forma),
 *  - crece (130 %) y se achica a un poco más grande que el resto (110 %),
 *  - y hace su gesto propio.
 * Niño: con rebote. Tutor: sin rebote y más corto. Con "Reducir movimiento": solo pastilla y color, sin moverse.
 */
export function IconoPestana({
  nombre,
  color,
  fondo,
  activa,
  modo,
}: {
  nombre: NombreNav;
  color: ColorValue;
  /** Color suave de la pastilla de la pestaña elegida. */
  fondo: string;
  activa: boolean;
  modo: 'nino' | 'tutor';
}) {
  const reducido = useReducedMotion();
  const tamano = useRef(new Animated.Value(activa && !reducido ? 1.1 : 1)).current;
  const pastilla = useRef(new Animated.Value(activa ? 1 : 0)).current;
  const gesto = useRef(new Animated.Value(1)).current;
  const antes = useRef(activa);

  useEffect(() => {
    if (activa === antes.current) return;
    antes.current = activa;
    if (reducido) {
      pastilla.setValue(activa ? 1 : 0);
      tamano.setValue(1);
      return;
    }
    if (!activa) {
      Animated.parallel([
        Animated.timing(tamano, { toValue: 1, duration: 150, useNativeDriver: true }),
        Animated.timing(pastilla, { toValue: 0, duration: 150, useNativeDriver: true }),
      ]).start();
      return;
    }
    const nino = modo === 'nino';
    gesto.setValue(0);
    Animated.parallel([
      Animated.sequence([
        Animated.timing(tamano, { toValue: nino ? 1.3 : 1.2, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        nino
          ? Animated.spring(tamano, { toValue: 1.1, friction: 4, tension: 160, useNativeDriver: true })
          : Animated.timing(tamano, { toValue: 1.1, duration: 180, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
      nino
        ? Animated.spring(pastilla, { toValue: 1, friction: 6, tension: 120, useNativeDriver: true })
        : Animated.timing(pastilla, { toValue: 1, duration: 220, easing: Easing.out(Easing.ease), useNativeDriver: true }),
      Animated.timing(gesto, { toValue: 1, duration: nino ? 420 : 320, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    ]).start();
  }, [activa, modo, reducido, tamano, pastilla, gesto]);

  return (
    <View style={styles.pestana}>
      <Animated.View style={[styles.pastilla, { backgroundColor: fondo, opacity: pastilla, transform: [{ scaleX: pastilla }] }]} />
      <Animated.View style={{ transform: [{ scale: tamano }, ...(reducido ? [] : gestoDe(nombre, gesto))], transformOrigin: nombre === 'grafico' ? 'bottom' : 'center' }}>
        <IconoNav nombre={nombre} color={color} activa={activa} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  pestana: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  pastilla: { position: 'absolute', width: 60, height: 34, borderRadius: 17, left: -15, top: -1 },
});

/**
 * Esqueleto de carga: tarjetas grises con la forma del contenido que viene (ícono y dos líneas),
 * con un pulso suave de los colores de la marca (1,2 s por ciclo, sin destellos).
 * Solo se ve mientras algo carga de internet. Quieto con "Reducir movimiento".
 */
export function Esqueleto({ tarjetas = 3, fondo, relleno }: { tarjetas?: number; fondo: string; relleno: string }) {
  const reducido = useReducedMotion();
  const pulso = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducido) return;
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(pulso, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulso, { toValue: 0, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    a.start();
    return () => a.stop();
  }, [reducido, pulso]);

  const opacity = pulso.interpolate({ inputRange: [0, 1], outputRange: [1, 0.55] });
  return (
    <View style={{ gap: 12, alignSelf: 'stretch' }} accessible={false} importantForAccessibility="no-hide-descendants">
      {Array.from({ length: tarjetas }, (_, i) => (
        <Animated.View
          key={i}
          style={{ opacity, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: fondo }}
        >
          <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: relleno }} />
          <View style={{ flex: 1, gap: 8 }}>
            <View style={{ height: 14, width: '70%', borderRadius: 7, backgroundColor: relleno }} />
            <View style={{ height: 12, width: '45%', borderRadius: 6, backgroundColor: relleno }} />
          </View>
        </Animated.View>
      ))}
    </View>
  );
}
