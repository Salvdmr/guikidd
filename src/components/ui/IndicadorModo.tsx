import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icono } from '@/components/ui/Icono';
import { anunciar } from '@/lib/anunciar';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { fonts, modos, Modo, palette, radius, sombra, space, textNino, textTutor } from '@/theme/tokens';

/**
 * Notificación de modo: "Estás en el Modo Tutor · Panel de Ana" / "Estás en el Modo Niño · ¡Hola, Mateo!".
 *
 * Aparece flotando sobre la parte superior SOLO cuando cambia el modo o el perfil,
 * se queda unos segundos y se va sola. Como flota encima, al irse no mueve el contenido.
 * - Al cambiar de modo espera a que termine la transición de pantalla para que se alcance a ver.
 * - Al pasar entre pestañas del mismo modo y perfil no aparece, para no distraer.
 * - VoiceOver anuncia el cambio (WCAG 4.1.3), así la información no depende de verla a tiempo.
 * - Se puede cerrar antes tocándola. Con "Reducir movimiento" aparece y se va sin desplazarse.
 */

/** Lo que dura la transición entre pantallas (más el cierre de una ventana), en milisegundos. */
const ESPERA_CAMBIO_DE_MODO_MS = 500;
/** Tiempo que la notificación se queda visible antes de irse sola. */
const VISIBLE_MS = 2500;

type Notificacion = {
  modo: Modo;
  titulo: string;
  detalle: string;
  avatar?: string;
  /** Cambia en cada aviso para reiniciar la animación. */
  id: number;
};

type Props = Omit<Notificacion, 'id'> & {
  /** Cambia cuando cambia el perfil (por ejemplo, el id del niño activo). */
  perfil: string;
};

const NotificacionContext = createContext<(n: Omit<Notificacion, 'id'>, esperaMs: number) => void>(() => {});

/** Último modo y perfil avisados. Sirve para avisar solo cuando de verdad cambian. */
let ultimaClave: string | null = null;

/** La pantalla de Inicio lo llama: así, al volver a entrar a un modo, se avisa de nuevo. */
export function reiniciarIndicadorModo() {
  ultimaClave = null;
}

/** Va en la raíz de la app: dibuja la notificación encima de todas las pantallas. */
export function NotificacionModoProvider({ children }: { children: ReactNode }) {
  const [actual, setActual] = useState<Notificacion | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mostrar = useCallback((n: Omit<Notificacion, 'id'>, esperaMs: number) => {
    if (espera.current) clearTimeout(espera.current);
    espera.current = setTimeout(() => {
      espera.current = null;
      // El anuncio va después de la transición para que VoiceOver no lo pise con el cambio de pantalla.
      anunciar(`Estás en el ${n.titulo}. ${n.detalle}`);
      setActual({ ...n, id: Date.now() });
    }, esperaMs);
  }, []);

  // Estable entre renders: si cambiara, la notificación reiniciaría su animación a medias.
  const terminar = useCallback(() => setActual(null), []);

  useEffect(
    () => () => {
      if (espera.current) clearTimeout(espera.current);
    },
    [],
  );

  return (
    <NotificacionContext.Provider value={mostrar}>
      {children}
      {actual && <Banda key={actual.id} n={actual} onTerminar={terminar} />}
    </NotificacionContext.Provider>
  );
}

/**
 * Se pone arriba de cada pantalla de un modo. No dibuja nada en su lugar:
 * solo detecta si cambió el modo o el perfil y, si cambió, pide la notificación flotante.
 */
export function IndicadorModo({ modo, titulo, detalle, perfil, avatar }: Props) {
  const enfocada = useIsFocused();
  const mostrar = useContext(NotificacionContext);
  const clave = `${modo}:${perfil}`;

  useEffect(() => {
    // Solo la pantalla visible decide (las pestañas ocultas siguen montadas).
    if (!enfocada || ultimaClave === clave) return;
    const cambioDeModo = ultimaClave === null || !ultimaClave.startsWith(`${modo}:`);
    ultimaClave = clave;
    mostrar({ modo, titulo, detalle, avatar }, cambioDeModo ? ESPERA_CAMBIO_DE_MODO_MS : 0);
  }, [enfocada, clave, modo, titulo, detalle, avatar, mostrar]);

  return null;
}

/** La notificación en sí: baja, espera, sube y desaparece. */
function Banda({ n, onTerminar }: { n: Notificacion; onTerminar: () => void }) {
  const insets = useSafeAreaInsets();
  const reducido = useReducedMotion();
  // 0 = oculta arriba, 1 = en su lugar.
  const t = useRef(new Animated.Value(0)).current;
  const c = modos[n.modo];
  const esNino = n.modo === 'nino';

  const salir = useCallback(() => {
    Animated.timing(t, {
      toValue: 0,
      duration: reducido ? 200 : 320,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => finished && onTerminar());
  }, [t, reducido, onTerminar]);

  useEffect(() => {
    const entrar = reducido
      ? Animated.timing(t, { toValue: 1, duration: 200, useNativeDriver: true })
      : Animated.spring(t, { toValue: 1, useNativeDriver: true, speed: 9, bounciness: 9 });
    entrar.start();
    const temporizador = setTimeout(salir, VISIBLE_MS);
    return () => clearTimeout(temporizador);
  }, [t, reducido, salir]);

  // Con "Reducir movimiento" solo cambia la opacidad; si no, baja desde arriba con un rebote.
  const desplazamiento = reducido ? 0 : -90;
  // El ícono da un pequeño "saludo" (gira y vuelve) mientras la notificación entra.
  const giro = t.interpolate({
    inputRange: [0, 0.5, 0.8, 1],
    outputRange: reducido ? ['0deg', '0deg', '0deg', '0deg'] : ['-18deg', '14deg', '-6deg', '0deg'],
    extrapolate: 'clamp',
  });

  return (
    <View pointerEvents="box-none" style={[styles.capa, { top: insets.top + space.sm }]}>
      <Animated.View
        style={{
          width: '100%',
          maxWidth: 520,
          opacity: t.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
          transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [desplazamiento, 0] }) }],
        }}
      >
        <Pressable
          onPress={salir}
          accessibilityRole="button"
          accessibilityLabel={`Estás en el ${n.titulo}. ${n.detalle}.`}
          accessibilityHint="Toca para cerrar el aviso"
          style={[styles.franja, { backgroundColor: c.suave, borderLeftColor: c.boton, borderColor: c.borde }]}
        >
          <Animated.View style={[styles.icono, { backgroundColor: c.boton, transform: [{ rotate: giro }] }]}>
            {n.avatar ? (
              <Text style={styles.avatar}>{n.avatar}</Text>
            ) : (
              <Icono nombre="perfil" color={palette.blanco} tamano={16} />
            )}
          </Animated.View>
          <Text style={[esNino ? styles.textoNino : styles.textoTutor, { color: c.texto }]}>
            Estás en el <Text style={{ fontFamily: esNino ? fonts.ninoTexto : fonts.cuerpoBold }}>{n.titulo}</Text> ·{' '}
            {n.detalle}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  capa: { position: 'absolute', left: space.lg, right: space.lg, alignItems: 'center' },
  franja: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    borderWidth: 1,
    borderLeftWidth: 5,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    minHeight: 48,
    ...sombra,
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 8,
  },
  icono: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: { fontSize: 18 },
  textoTutor: { ...textTutor.cuerpoMedio, flex: 1 },
  // Modo niño: 16 px o más.
  textoNino: { ...textNino.cuerpo, flex: 1 },
});
