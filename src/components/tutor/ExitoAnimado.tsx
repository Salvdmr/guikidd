import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Personajes } from '@/components/brand/Personajes';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { vibrarExito } from '@/lib/hapticos';
import { palette, space } from '@/theme/tokens';

const CirculoAnimado = Animated.createAnimatedComponent(Circle);
const TrazoAnimado = Animated.createAnimatedComponent(Path);

const LADO = 64;
const RADIO = 29;
const PERIMETRO = 2 * Math.PI * RADIO;
const LARGO_CHECK = 40;

/** Puntitos con los colores de la marca: hacia dónde sale cada uno. */
const PUNTOS = [
  { color: palette.lila, x: -46, y: -30 },
  { color: palette.verde, x: 46, y: -26 },
  { color: palette.ambar, x: -40, y: 26 },
  { color: palette.lila, x: 42, y: 30 },
  { color: palette.ambar, x: 2, y: -50 },
  { color: palette.verde, x: -54, y: 2 },
  { color: palette.ambar, x: 54, y: 0 },
];

/**
 * Confirmación con la misma animación que el botón "Añadir a la app" de la web:
 * el borde del círculo se recorre como una carga, se rellena de verde y se dibuja el check.
 * Al cerrarse el check salen puntitos con los colores de la marca, suben las barras del logo y
 * aparece el contenido (título, texto y botones). Termina con una vibración de éxito.
 * Con "Reducir movimiento" se muestra todo de una vez, sin animación.
 * El check y los adornos son decorativos: el título dice lo importante.
 */
export function ExitoAnimado({ children, esquina }: { children: ReactNode; /** Botón de la esquina superior (por ejemplo, cerrar): visible desde el inicio. */ esquina?: ReactNode }) {
  const reducido = useReducedMotion();
  const trazo = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  const relleno = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  const check = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  const puntos = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  const contenido = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  const [personajes, setPersonajes] = useState(reducido);

  useEffect(() => {
    if (reducido) {
      vibrarExito();
      return;
    }
    const suave = Easing.bezier(0.6, 0, 0.3, 1);
    const a = Animated.sequence([
      Animated.timing(trazo, { toValue: 1, duration: 850, easing: suave, useNativeDriver: false }),
      Animated.timing(relleno, { toValue: 1, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: false }),
      Animated.timing(check, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
      Animated.parallel([
        Animated.timing(puntos, { toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(contenido, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
    ]);
    // Vibración y personajes justo cuando se cierra el check.
    const t = setTimeout(() => {
      vibrarExito();
      setPersonajes(true);
    }, 850 + 220 + 320);
    a.start();
    return () => {
      a.stop();
      clearTimeout(t);
    };
  }, [reducido, trazo, relleno, check, puntos, contenido]);

  return (
    <View style={styles.contenedor}>
      {esquina && <View style={styles.esquina}>{esquina}</View>}
      <View style={styles.marca} accessible={false} importantForAccessibility="no-hide-descendants">
        {PUNTOS.map((p, i) => (
          <Animated.View
            key={i}
            style={[
              styles.punto,
              {
                backgroundColor: p.color,
                opacity: puntos.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 1, 0] }),
                transform: [
                  { translateX: puntos.interpolate({ inputRange: [0, 1], outputRange: [0, p.x] }) },
                  { translateY: puntos.interpolate({ inputRange: [0, 1], outputRange: [0, p.y] }) },
                ],
              },
            ]}
          />
        ))}
        <Svg width={LADO} height={LADO} viewBox="0 0 64 64">
          {/* Pista suave y el trazo verde que la recorre */}
          <Circle cx={32} cy={32} r={RADIO} fill={palette.blanco} stroke={palette.borde} strokeWidth={3} />
          <CirculoAnimado
            cx={32}
            cy={32}
            r={RADIO}
            fill={palette.verdeOscuro}
            fillOpacity={relleno}
            stroke={palette.verdeOscuro}
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeDasharray={`${PERIMETRO} ${PERIMETRO}`}
            strokeDashoffset={trazo.interpolate({ inputRange: [0, 1], outputRange: [PERIMETRO, 0] })}
            transform="rotate(-90 32 32)"
          />
          <TrazoAnimado
            d="M20 33 l8 8 l16 -17"
            fill="none"
            stroke={palette.blanco}
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={`${LARGO_CHECK} ${LARGO_CHECK}`}
            strokeDashoffset={check.interpolate({ inputRange: [0, 1], outputRange: [LARGO_CHECK, 0] })}
          />
        </Svg>
      </View>

      <Animated.View
        style={[
          styles.contenido,
          {
            opacity: contenido,
            transform: [{ translateY: contenido.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
          },
        ]}
      >
        {children}
      </Animated.View>

      {/* Las barras del logo suben de a una, como un gráfico que crece */}
      <View style={styles.personajes}>{personajes && <Personajes ancho={64} adornos={false} conOjos={false} unaPorUna />}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { alignItems: 'center', gap: space.md, alignSelf: 'stretch' },
  esquina: { position: 'absolute', top: -space.sm, right: -space.sm, zIndex: 2 },
  marca: { width: LADO, height: LADO, alignItems: 'center', justifyContent: 'center' },
  punto: { position: 'absolute', width: 8, height: 8, borderRadius: 4 },
  contenido: { alignItems: 'center', gap: space.md, alignSelf: 'stretch' },
  personajes: { height: 60, justifyContent: 'flex-end', marginTop: -space.xs },
});
