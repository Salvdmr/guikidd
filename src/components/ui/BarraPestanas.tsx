import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, NativeScrollEvent, NativeSyntheticEvent, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from '@/lib/useReducedMotion';

type ValorBarra = {
  /** Las pantallas avisan cuando se desplazan. */
  alDesplazar: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
  /** Alto total de la barra (con la zona segura): espacio que dejan abajo las pantallas. */
  altoBarra: number;
  mostrar: () => void;
  /** 0 = barra visible, 1 = escondida: para que otros elementos flotantes la acompañen. */
  oculta: Animated.Value;
};

const BarraContext = createContext<ValorBarra | null>(null);

/** Para Screen: null fuera de una pantalla con pestañas. */
export function useBarraPestanas() {
  return useContext(BarraContext);
}

export function BarraPestanasProvider({ valor, children }: { valor: ValorBarra; children: ReactNode }) {
  return <BarraContext.Provider value={valor}>{children}</BarraContext.Provider>;
}

function useLectorPantalla() {
  const [activo, setActivo] = useState(false);
  useEffect(() => {
    // El navegador no puede saber si hay lector de pantalla (siempre respondería "sí").
    // Ahí la barra solo se desplaza a la vista: sigue en la página y el lector la encuentra igual.
    if (Platform.OS === 'web') return;
    AccessibilityInfo.isScreenReaderEnabled().then(setActivo).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setActivo);
    return () => sub.remove();
  }, []);
  return activo;
}

/**
 * Barra de pestañas que se esconde al bajar por la pantalla y vuelve al subir (o al volver arriba).
 * Así queda más espacio para el contenido sin perder la navegación.
 * Con VoiceOver o "Reducir movimiento" la barra queda siempre visible (no desaparece ni se mueve).
 */
export function useBarraOcultable(altoBase: number) {
  const insets = useSafeAreaInsets();
  const reducido = useReducedMotion();
  const lector = useLectorPantalla();
  const alto = altoBase + insets.bottom;
  const oculta = useRef(new Animated.Value(0)).current;
  const estado = useRef(false);
  const ultimaY = useRef(0);

  const mover = useCallback(
    (ocultar: boolean) => {
      if (estado.current === ocultar) return;
      estado.current = ocultar;
      Animated.timing(oculta, {
        toValue: ocultar ? 1 : 0,
        duration: ocultar ? 260 : 320,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }).start();
    },
    [oculta],
  );

  // Si se activa VoiceOver o "Reducir movimiento" con la barra escondida, vuelve.
  useEffect(() => {
    if (reducido || lector) mover(false);
  }, [reducido, lector, mover]);

  const alDesplazar = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
      // Se ignora el rebote de iOS al pasar el principio o el final (si no, la barra "parpadearía").
      const maximo = Math.max(0, contentSize.height - layoutMeasurement.height);
      const y = Math.min(Math.max(contentOffset.y, 0), maximo);
      const dy = y - ultimaY.current;
      ultimaY.current = y;
      if (reducido || lector) return;
      // Arriba del todo, siempre visible. En listas cortas también se esconde al bajar.
      if (y < 24) return mover(false);
      if (dy > 6) mover(true);
      else if (dy < -6) mover(false);
    },
    [reducido, lector, mover],
  );

  const valor = useMemo(() => ({ alDesplazar, altoBarra: alto, mostrar: () => mover(false), oculta }), [alDesplazar, alto, mover, oculta]);

  // Flota sobre el contenido para poder deslizarse hacia abajo sin dejar un hueco.
  const estilo = {
    position: 'absolute' as const,
    left: 0,
    right: 0,
    bottom: 0,
    height: alto,
    transform: [{ translateY: oculta.interpolate({ inputRange: [0, 1], outputRange: [0, alto + 8] }) }],
  };

  // Para la barra flotante propia: cuánto se baja (0 = visible).
  const desplazamiento = oculta.interpolate({ inputRange: [0, 1], outputRange: [0, alto + 60] });

  return { valor, estilo, desplazamiento };
}
