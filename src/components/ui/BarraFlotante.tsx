import { ComponentProps, useEffect, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { IconoNav, NombreNav } from '@/components/ui/IconosNav';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { vibrarLigero } from '@/lib/hapticos';
import { fonts, palette, sombra, space } from '@/theme/tokens';

type PropsBarra = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** Ícono de cada pestaña (su color sale de tabBarActiveTintColor). */
export type ConfigPestanas = Record<string, { icono: NombreNav }>;

const ALTO_BARRA = { nino: 66, tutor: 60 };
const CIRCULO = 58;
/** Media anchura de la muesca: el círculo más un aire alrededor. */
const MUESCA = CIRCULO / 2 + 7;
/** Profundidad de la muesca: una curva suave, sin abrir un hueco grande. */
const HONDO = 22;
/** El círculo queda apoyado en la muesca, 6 pt por encima de su fondo. */
export const SOBRESALE = CIRCULO - HONDO + 6;
const ESQUINA = 24;
const MARGEN = space.md;

/**
 * Silueta de la barra: rectángulo redondeado con una muesca curva donde "se apoya" el círculo.
 * x es el centro de la pestaña elegida.
 */
function silueta(ancho: number, alto: number, x: number) {
  const r = ESQUINA;
  const m = MUESCA;
  const izq = Math.max(r, x - m - 14);
  const der = Math.min(ancho - r, x + m + 14);
  return [
    `M0 ${r}`,
    `Q0 0 ${r} 0`,
    `L${izq} 0`,
    // Bajada suave hacia la muesca, arco por debajo del círculo y subida.
    `C${x - m + 2} 0 ${x - m + 4} ${HONDO} ${x} ${HONDO}`,
    `C${x + m - 4} ${HONDO} ${x + m - 2} 0 ${der} 0`,
    `L${ancho - r} 0`,
    `Q${ancho} 0 ${ancho} ${r}`,
    `L${ancho} ${alto - r}`,
    `Q${ancho} ${alto} ${ancho - r} ${alto}`,
    `L${r} ${alto}`,
    `Q0 ${alto} 0 ${alto - r}`,
    'Z',
  ].join(' ');
}

/**
 * Barra de pestañas flotante (idea del boceto): la sección elegida sube a un círculo de su color
 * que sobresale de la barra, y la barra se curva por debajo. Al cambiar de sección, el círculo y la
 * muesca se deslizan hasta la nueva pestaña y el ícono da un saltito.
 * Niño: con rebote. Tutor: sobrio. Con "Reducir movimiento": cambia de lugar sin deslizarse.
 */
export function BarraFlotante({
  state,
  descriptors,
  emitter,
  navigateToTab,
  pestanas,
  modo,
  ocultar,
}: PropsBarra & {
  pestanas: ConfigPestanas;
  modo: 'nino' | 'tutor';
  /** Desplazamiento para esconder la barra al bajar por la pantalla. */
  ocultar: Animated.AnimatedInterpolation<number>;
}) {
  const insets = useSafeAreaInsets();
  const reducido = useReducedMotion();
  const alto = ALTO_BARRA[modo];
  const rutas = state.routes.filter((r) => pestanas[r.name]);
  const elegida = Math.max(0, rutas.findIndex((r) => r.key === state.routes[state.index]?.key));
  const [ancho, setAncho] = useState(0);
  const anchoPestana = ancho / Math.max(1, rutas.length);

  // Posición del círculo (índice de la pestaña). La muesca se redibuja siguiendo este valor.
  const posicion = useRef(new Animated.Value(elegida)).current;
  const salto = useRef(new Animated.Value(1)).current;
  const [x, setX] = useState(elegida);
  useEffect(() => {
    const id = posicion.addListener(({ value }) => setX(value));
    return () => posicion.removeListener(id);
  }, [posicion]);

  useEffect(() => {
    if (reducido) {
      posicion.setValue(elegida);
      return;
    }
    const nino = modo === 'nino';
    Animated.parallel([
      nino
        ? Animated.spring(posicion, { toValue: elegida, friction: 8, tension: 70, useNativeDriver: false })
        : Animated.timing(posicion, { toValue: elegida, duration: 320, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
      Animated.sequence([
        Animated.timing(salto, { toValue: nino ? 0.75 : 0.85, duration: 120, useNativeDriver: false }),
        nino
          ? Animated.spring(salto, { toValue: 1, friction: 4, tension: 160, useNativeDriver: false })
          : Animated.timing(salto, { toValue: 1, duration: 200, easing: Easing.out(Easing.ease), useNativeDriver: false }),
      ]),
    ]).start();
  }, [elegida, modo, reducido, posicion, salto]);

  const rutaElegida = rutas[elegida];
  const opcionesElegida = rutaElegida ? descriptors[rutaElegida.key].options : undefined;
  const colorElegida = (opcionesElegida?.tabBarActiveTintColor as string) ?? palette.lilaOscuro;
  const configElegida = rutaElegida ? pestanas[rutaElegida.name] : undefined;
  const centro = anchoPestana * (x + 0.5);

  return (
    <Animated.View
      style={[styles.capa, { paddingBottom: Math.max(insets.bottom - 8, space.md), transform: [{ translateY: ocultar }] }]}
      pointerEvents="box-none"
    >
      <View style={[styles.barra, { height: alto }]} onLayout={(e: LayoutChangeEvent) => setAncho(e.nativeEvent.layout.width)} accessibilityRole="tablist">
        {ancho > 0 && (
          <Svg width={ancho} height={alto} style={StyleSheet.absoluteFill}>
            <Path d={silueta(ancho, alto, centro)} fill={palette.blanco} />
          </Svg>
        )}

        {/* Círculo de la sección elegida, sobresaliendo por encima de la barra */}
        {ancho > 0 && configElegida && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.circulo,
              {
                backgroundColor: colorElegida,
                left: centro - CIRCULO / 2,
                transform: [{ scale: salto }],
              },
            ]}
          >
            <IconoNav nombre={configElegida.icono} color={colorElegida} activa invertido tamano={30} />
          </Animated.View>
        )}

        <View style={styles.fila}>
          {rutas.map((ruta, i) => {
            const { options } = descriptors[ruta.key];
            const activa = i === elegida;
            const config = pestanas[ruta.name];
            const titulo = typeof options.title === 'string' ? options.title : ruta.name;
            const color = activa ? colorElegida : palette.gris;
            const aviso = options.tabBarBadge;
            const tocar = () => {
              vibrarLigero();
              const evento = emitter.emit({ type: 'tabPress', target: ruta.key, canPreventDefault: true });
              if (!activa && !evento.defaultPrevented) navigateToTab(ruta.key);
            };
            return (
              <Pressable
                key={ruta.key}
                onPress={tocar}
                style={styles.pestana}
                accessibilityRole="tab"
                accessibilityState={{ selected: activa }}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? titulo}
              >
                {/* La elegida deja su lugar libre: su ícono está en el círculo de arriba */}
                <View style={styles.icono}>
                  {!activa && <IconoNav nombre={config.icono} color={palette.gris} activa={false} tamano={26} />}
                  {aviso !== undefined && (
                    <View style={[styles.aviso, activa && styles.avisoArriba]}>
                      <Text style={styles.avisoTexto}>{String(aviso)}</Text>
                    </View>
                  )}
                </View>
                <Text
                  style={[
                    styles.titulo,
                    modo === 'nino' ? styles.tituloNino : styles.tituloTutor,
                    { color, fontFamily: activa ? (modo === 'nino' ? fonts.ninoTexto : fonts.cuerpoBold) : modo === 'nino' ? fonts.ninoSemi : fonts.cuerpoMedio },
                  ]}
                  numberOfLines={1}
                >
                  {titulo}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  capa: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: MARGEN },
  barra: {
    borderRadius: ESQUINA,
    ...sombra,
    shadowOpacity: 0.14,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  fila: { flex: 1, flexDirection: 'row' },
  pestana: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 8, minHeight: 48 },
  icono: { width: 30, height: 28, alignItems: 'center', justifyContent: 'center' },
  titulo: { marginTop: 2 },
  tituloNino: { fontSize: 15, lineHeight: 19 },
  tituloTutor: { fontSize: 12, lineHeight: 16 },
  circulo: {
    position: 'absolute',
    top: -SOBRESALE,
    width: CIRCULO,
    height: CIRCULO,
    borderRadius: CIRCULO / 2,
    alignItems: 'center',
    justifyContent: 'center',
    // Sin sombra: caería sobre la muesca como una mancha. El borde blanco lo separa del fondo.
    borderWidth: 4,
    borderColor: palette.blanco,
  },
  aviso: {
    position: 'absolute',
    top: -6,
    right: -12,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.ambarMedio,
    borderWidth: 2,
    borderColor: palette.blanco,
  },
  // Si la pestaña con aviso es la elegida, el número sube junto al círculo.
  avisoArriba: { top: -SOBRESALE - 8, right: -20 },
  avisoTexto: { color: palette.blanco, fontFamily: fonts.cuerpoBold, fontSize: 12, lineHeight: 14 },
});
