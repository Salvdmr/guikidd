import { useEffect, useId, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path, Polygon } from 'react-native-svg';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { palette } from '@/theme/tokens';

/**
 * Los personajes de Guikidd: las tres barras del logo con ojos, iguales a los de la web
 * (guikidd-web.vercel.app). Lila con ojos de media luna, verde con ojos inclinados y ámbar
 * con ojos felices. Al aparecer crecen desde abajo, como en la web (sin animación si el
 * teléfono tiene "Reducir movimiento").
 * Son decorativos: el lector de pantalla los salta, el texto de al lado dice lo importante.
 */

// Medidas de la web (en px) para un grupo de 356 de ancho: barras de 104 separadas por 22.
const BASE_ANCHO = 356;
const BARRA = 104;
const SEPARACION = 22;
const ALTOS = [250, 330, 200] as const;
const ALTO_ADORNOS = 50; // espacio sobre la barra más alta para los círculos
const OJOS_ARRIBA = 47;
const OJOS_IZQ = 8;
const OJOS_ANCHO = 88;
const TINTA = '#141413'; // pupilas, como en la web

type Animo = 'normal' | 'feliz';

export function Personajes({
  ancho = 180,
  animo = 'normal',
  adornos = true,
  conOjos = true,
  unaPorUna = false,
}: {
  /** Ancho total del grupo en puntos. */
  ancho?: number;
  /** "feliz": los tres con ojos felices (para logros y "todo al día"). */
  animo?: Animo;
  /** Círculos de color alrededor, como en la web. */
  adornos?: boolean;
  /** false: solo las barras del logo, sin ojos (para usarlas como gráfico de logro). */
  conOjos?: boolean;
  /** Las barras suben de a una, cada una con un pequeño rebote, en vez de casi juntas. */
  unaPorUna?: boolean;
}) {
  const k = ancho / BASE_ANCHO;
  const reducido = useReducedMotion();
  const crecer = useRef(ALTOS.map(() => new Animated.Value(reducido ? 1 : 0))).current;

  useEffect(() => {
    if (reducido) {
      crecer.forEach((v) => v.setValue(1));
      return;
    }
    const a = unaPorUna
      ? Animated.stagger(
          260,
          crecer.map((v) => Animated.spring(v, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true })),
        )
      : Animated.stagger(
          90,
          crecer.map((v) =>
            Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.bezier(0.2, 0.8, 0.2, 1), useNativeDriver: true }),
          ),
        );
    a.start();
    return () => a.stop();
  }, [reducido, crecer, unaPorUna]);

  const arriba = adornos ? ALTO_ADORNOS : 0;
  const colores = [palette.lila, palette.verde, palette.ambar];
  const ojos: ('medialunas' | 'inclinados' | 'felices')[] =
    animo === 'feliz' ? ['felices', 'felices', 'felices'] : ['medialunas', 'inclinados', 'felices'];

  return (
    <View
      style={{ width: ancho, height: (ALTOS[1] + arriba) * k }}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      {adornos && (
        <>
          <View style={[styles.circulo, { left: 34 * k, top: 0, width: 44 * k, height: 44 * k, backgroundColor: palette.ambarSuave }]} />
          <View style={[styles.circulo, { left: 311 * k, top: 78 * k, width: 26 * k, height: 26 * k, backgroundColor: '#B5B0EE' }]} />
        </>
      )}
      {ALTOS.map((alto, i) => (
        <Animated.View
          key={i}
          style={[
            styles.barra,
            {
              left: i * (BARRA + SEPARACION) * k,
              width: BARRA * k,
              height: alto * k,
              borderRadius: (BARRA * k) / 2,
              backgroundColor: colores[i],
              transformOrigin: 'bottom',
              transform: [{ scaleY: crecer[i] }],
            },
          ]}
        >
          {conOjos && (
            <View style={{ position: 'absolute', left: OJOS_IZQ * k, top: OJOS_ARRIBA * k }}>
              <Ojos tipo={ojos[i]} ancho={OJOS_ANCHO * k} />
            </View>
          )}
        </Animated.View>
      ))}
    </View>
  );
}

/** Los tres tipos de ojos de la web, con sus mismos trazos. */
function Ojos({ tipo, ancho }: { tipo: 'medialunas' | 'inclinados' | 'felices'; ancho: number }) {
  const id = useId().replace(/:/g, '');
  if (tipo === 'medialunas') {
    const izq = 'M100 167V141A71 71 0 0 1 242 141V167Z';
    const der = 'M262 167V141A71 71 0 0 1 404 141V167Z';
    return (
      <Svg width={ancho} height={(ancho * 104) / 312} viewBox="96 66 312 104">
        <Defs>
          <ClipPath id={`${id}a`}>
            <Path d={izq} />
          </ClipPath>
          <ClipPath id={`${id}b`}>
            <Path d={der} />
          </ClipPath>
        </Defs>
        <Path d={izq} fill={palette.blanco} />
        <Path d={der} fill={palette.blanco} />
        <G clipPath={`url(#${id}a)`}>
          <Circle cx={210} cy={148} r={31} fill={TINTA} />
        </G>
        <G clipPath={`url(#${id}b)`}>
          <Circle cx={372} cy={148} r={31} fill={TINTA} />
        </G>
      </Svg>
    );
  }
  if (tipo === 'inclinados') {
    return (
      <Svg width={ancho} height={(ancho * 126) / 340} viewBox="540 66 340 126">
        <Defs>
          <ClipPath id={`${id}c0`}>
            <Polygon points="530,60 710,60 710,187.4 530,151.4" />
          </ClipPath>
          <ClipPath id={`${id}o0`}>
            <Circle cx={623} cy={145} r={72} />
          </ClipPath>
          <ClipPath id={`${id}c1`}>
            <Polygon points="710,60 890,60 890,149.1 710,187.7" />
          </ClipPath>
          <ClipPath id={`${id}o1`}>
            <Circle cx={797} cy={145} r={72} />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${id}c0)`}>
          <Circle cx={623} cy={145} r={72} fill={palette.blanco} />
          <G clipPath={`url(#${id}o0)`}>
            <Circle cx={628} cy={149} r={52} fill={TINTA} />
          </G>
        </G>
        <G clipPath={`url(#${id}c1)`}>
          <Circle cx={797} cy={145} r={72} fill={palette.blanco} />
          <G clipPath={`url(#${id}o1)`}>
            <Circle cx={792} cy={149} r={52} fill={TINTA} />
          </G>
        </G>
      </Svg>
    );
  }
  // En tamaños chicos el trazo no baja de 2 pt, para que la sonrisa se siga viendo.
  const trazo = Math.max(12, 2 / (ancho / 390));
  return (
    <Svg width={ancho} height={(ancho * 72) / 390} viewBox="1005 96 390 72">
      <Path d="M1018 150Q1097 76 1176 150" stroke={TINTA} strokeWidth={trazo} strokeLinecap="round" fill="none" />
      <Path d="M1222 150Q1301 76 1380 150" stroke={TINTA} strokeWidth={trazo} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  barra: { position: 'absolute', bottom: 0, overflow: 'hidden' },
  circulo: { position: 'absolute', borderRadius: 999 },
});
