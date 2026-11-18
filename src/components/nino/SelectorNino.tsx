import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ventana } from '@/components/ui/Ventana';
import { Icono } from '@/components/ui/Icono';
import { AvatarNino } from '@/components/ui/AvatarNino';
import { useFamilia } from '@/lib/familia';
import { calcularNivel } from '@/lib/progreso';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { Nino } from '@/lib/datos';
import { colorCategoria, palette, radius, space, textNino, touch } from '@/theme/tokens';

/**
 * Ventana "¿Quién eres hoy?" para cambiar de niño: se elige como un personaje de juego.
 * Se abre desde "Cambiar niño". Solo avatar, nombre y nivel: los detalles están en cada pantalla.
 */

/** desdeTutor: se abre sobre el Modo Tutor y recién al elegir se entra al Modo Niño. */
const SelectorContext = createContext<(opciones?: { desdeTutor?: boolean }) => void>(() => {});
/** Si "¿Quién eres hoy?" está abierto (el saludo del Modo Niño espera a que elija). */
const SelectorAbiertoContext = createContext(false);

/** Abre "¿Quién eres hoy?" desde el Modo Niño o el Inicio (sirve directo como onPress). */
export function useAbrirSelectorNino() {
  const abrir = useContext(SelectorContext);
  return useCallback(() => abrir(), [abrir]);
}

export function useSelectorNinoAbierto() {
  return useContext(SelectorAbiertoContext);
}

/**
 * Pasar del Modo Tutor al Modo Niño: quien toma el teléfono elige su perfil.
 * Con un solo niño no hay nada que elegir y entra directo.
 */
export function useIrAModoNino() {
  const router = useRouter();
  const abrirSelector = useContext(SelectorContext);
  const { ninos } = useFamilia();
  return () => {
    // Primero se pregunta quién es (sobre la pantalla del tutor); se entra al elegir.
    // Si se cierra sin elegir, sigue en el Modo Tutor.
    if (Object.keys(ninos).length > 1) abrirSelector({ desdeTutor: true });
    else router.replace('/nino');
  };
}

export function SelectorNinoProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [desdeTutor, setDesdeTutor] = useState(false);
  const abrir = useCallback((opciones?: { desdeTutor?: boolean }) => {
    setDesdeTutor(!!opciones?.desdeTutor);
    setVisible(true);
  }, []);

  return (
    <SelectorContext.Provider value={abrir}>
      <SelectorAbiertoContext.Provider value={visible}>
        {children}
        <SelectorNino visible={visible} desdeTutor={desdeTutor} onCerrar={() => setVisible(false)} />
      </SelectorAbiertoContext.Provider>
    </SelectorContext.Provider>
  );
}

/** Color de cada personaje, para reconocerse incluso sin leer bien. */
const COLORES = [colorCategoria.Cognitiva, colorCategoria.Física, colorCategoria.Creativa, colorCategoria.Social, colorCategoria.Hogar];

function SelectorNino({ visible, desdeTutor, onCerrar }: { visible: boolean; desdeTutor: boolean; onCerrar: () => void }) {
  const router = useRouter();
  const reducido = useReducedMotion();
  const { ninos, ninoActivoId, enviar } = useFamilia();
  const lista = useMemo(() => Object.values(ninos), [ninos]);
  // Evita elegir dos veces mientras el avatar da su salto.
  const eligiendo = useRef(false);
  useEffect(() => {
    if (visible) eligiendo.current = false;
  }, [visible]);

  // Desde el tutor se reemplaza la pantalla (no se vuelve al tutor con "atrás" sin PIN).
  const entrar = () => (desdeTutor ? router.replace('/nino') : router.navigate('/nino'));

  const elegir = (id: string) => {
    if (eligiendo.current) return;
    eligiendo.current = true;
    if (id === ninoActivoId) {
      // Ya era el niño activo: no cambia nada, pero igual entra al Modo Niño
      // (desde el Inicio la ventana se abre antes de navegar; si ya está ahí, no pasa nada).
      onCerrar();
      entrar();
      return;
    }
    const seguir = () => {
      enviar({ tipo: 'elegirNino', ninoId: id });
      onCerrar();
      // El cambio lo muestra el indicador del Modo Niño (animado y anunciado a VoiceOver).
      entrar();
    };
    // Un instante para ver el salto del avatar (de inmediato con "Reducir movimiento").
    if (reducido) seguir();
    else setTimeout(seguir, 350);
  };

  return (
    <Ventana visible={visible} onCerrar={onCerrar}>
      <View style={styles.encabezado}>
        <Text style={[textNino.h1, { color: palette.tinta, flex: 1 }]} accessibilityRole="header">
          ¿Quién eres hoy?
        </Text>
        <Pressable onPress={onCerrar} style={styles.cerrar} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={8}>
          <Icono nombre="cerrar" color={palette.gris} tamano={14} />
        </Pressable>
      </View>

      <View style={styles.cuadricula}>
        {lista.map((n, i) => (
          <Personaje
            key={n.id}
            nino={n}
            indice={i}
            elegido={n.id === ninoActivoId}
            reducido={reducido}
            onElegir={() => elegir(n.id)}
          />
        ))}
      </View>

      {/* Para el adulto: tarjetita centrada con el verde del tutor. Sigue pidiendo el PIN. */}
      <Pressable
        onPress={() => {
          onCerrar();
          // Si se abrió desde el tutor, ya está ahí: solo se cierra.
          if (!desdeTutor) router.replace('/tutor');
        }}
        style={({ pressed }) => [styles.tutor, pressed && { transform: [{ scale: 0.97 }] }]}
        accessibilityRole="button"
        accessibilityLabel="Modo Tutor"
        accessibilityHint="Pide el PIN"
      >
        <View style={styles.tutorIcono}>
          <Icono nombre="perfil" color={palette.blanco} tamano={14} />
        </View>
        <Text style={[textNino.etiqueta, { color: palette.verdeOscuro }]}>Modo Tutor</Text>
      </Pressable>

      <Pressable
        onPress={() => {
          onCerrar();
          router.replace('/');
        }}
        style={({ pressed }) => [styles.enlace, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
      >
        <Icono nombre="casa" color={palette.tintaSuave} tamano={14} />
        <Text style={[textNino.etiqueta, { color: palette.tintaSuave }]}>Inicio</Text>
      </Pressable>
    </Ventana>
  );
}

/** Tarjeta de un niño: entra con un rebote (una tras otra) y el avatar salta al tocarla. Toda es el botón. */
function Personaje({
  nino: n,
  indice,
  elegido,
  reducido,
  onElegir,
}: {
  nino: Nino;
  indice: number;
  elegido: boolean;
  reducido: boolean;
  onElegir: () => void;
}) {
  const t = COLORES[indice % COLORES.length];
  const nivel = calcularNivel(n.xp).nivel;
  const entrada = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  const salto = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducido) {
      entrada.setValue(1);
      return;
    }
    const a = Animated.spring(entrada, { toValue: 1, delay: indice * 70, friction: 6, tension: 90, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [reducido, indice, entrada]);

  const tocar = () => {
    if (!reducido) {
      salto.setValue(0);
      Animated.sequence([
        Animated.timing(salto, { toValue: 1, duration: 140, useNativeDriver: true }),
        Animated.spring(salto, { toValue: 0, friction: 4, tension: 140, useNativeDriver: true }),
      ]).start();
    }
    onElegir();
  };

  return (
    <Animated.View
      style={[
        styles.personajeCaja,
        {
          opacity: entrada,
          transform: [{ scale: entrada.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
        },
      ]}
    >
      <Pressable
        onPress={tocar}
        style={({ pressed }) => [
          styles.personaje,
          { backgroundColor: t.fondo, borderColor: elegido ? palette.lilaOscuro : t.borde },
          elegido && styles.personajeElegido,
          pressed && { transform: [{ scale: 0.97 }] },
        ]}
        accessibilityRole="button"
        accessibilityState={{ selected: elegido }}
        accessibilityLabel={`${n.nombre}, ${n.edad} años, nivel ${nivel}${elegido ? '. Eres tú ahora' : ''}`}
      >
        {/* Marca del activo: check además del borde (no solo color) */}
        {elegido && (
          <View style={styles.marca}>
            <Icono nombre="check" color={palette.blanco} tamano={13} />
          </View>
        )}
        <Animated.View
          style={[
            styles.avatar,
            { transform: [{ translateY: salto.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) }] },
          ]}
          accessible={false}
        >
          <AvatarNino nino={n} tamano={76} />
        </Animated.View>
        <Text style={[textNino.h3, styles.centro, { color: palette.tinta }]} numberOfLines={1}>
          {n.nombre}
        </Text>
        <Text style={[textNino.mini, styles.centro, { color: t.texto }]}>Nivel {nivel}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.lg },
  cerrar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.campo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Dos por fila; si queda una sola en la última fila, ocupa todo el ancho.
  cuadricula: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginBottom: space.md },
  personajeCaja: { flexGrow: 1, flexBasis: 130 },
  personaje: {
    alignItems: 'center',
    gap: 2,
    borderRadius: 24,
    borderWidth: 2,
    paddingVertical: space.lg,
    paddingHorizontal: space.sm,
    minHeight: touch.min,
  },
  personajeElegido: { borderWidth: 3 },
  marca: {
    position: 'absolute',
    top: space.sm,
    right: space.sm,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: palette.lilaOscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  centro: { textAlign: 'center' },
  tutor: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: touch.min + 4,
    paddingLeft: space.sm,
    paddingRight: space.lg,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: palette.tutorTarjetaBorde,
    backgroundColor: palette.verdeClaro,
  },
  tutorIcono: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: palette.verdeOscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  enlace: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    minHeight: touch.min,
    paddingHorizontal: space.md,
    marginTop: space.xs,
  },
});
