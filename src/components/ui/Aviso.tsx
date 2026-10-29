import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, palette, radius, space } from '@/theme/tokens';
import { useReducedMotion } from '@/lib/useReducedMotion';

/**
 * Aviso flotante arriba de la pantalla (el "toast" del prototipo).
 * Se oculta solo a los 3,2 segundos y VoiceOver lo lee en voz alta.
 */

type MostrarAviso = (icono: string, texto: string) => void;

const AvisoContext = createContext<MostrarAviso>(() => {});

export function useAviso(): MostrarAviso {
  return useContext(AvisoContext);
}

export function AvisoProvider({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<{ icono: string; texto: string; clave: number } | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mostrar = useCallback<MostrarAviso>((icono, texto) => {
    if (temporizador.current) clearTimeout(temporizador.current);
    setAviso({ icono, texto, clave: Date.now() });
    AccessibilityInfo.announceForAccessibility(texto);
    temporizador.current = setTimeout(() => setAviso(null), 3200);
  }, []);

  useEffect(() => () => {
    if (temporizador.current) clearTimeout(temporizador.current);
  }, []);

  return (
    <AvisoContext.Provider value={mostrar}>
      {children}
      {aviso && <Banda key={aviso.clave} icono={aviso.icono} texto={aviso.texto} />}
    </AvisoContext.Provider>
  );
}

function Banda({ icono, texto }: { icono: string; texto: string }) {
  const insets = useSafeAreaInsets();
  const reducido = useReducedMotion();
  const entrada = useRef(new Animated.Value(reducido ? 1 : 0)).current;

  useEffect(() => {
    if (reducido) return;
    Animated.spring(entrada, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 8 }).start();
  }, [entrada, reducido]);

  return (
    <View pointerEvents="none" style={[styles.capa, { top: insets.top + space.sm }]}>
      <Animated.View
        style={[
          styles.banda,
          {
            opacity: entrada,
            transform: [{ scale: entrada.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
          },
        ]}
      >
        <Text style={styles.icono}>{icono}</Text>
        <Text style={styles.texto}>{texto}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  capa: { position: 'absolute', left: space.lg, right: space.lg, alignItems: 'center' },
  banda: {
    width: '100%',
    maxWidth: 520,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: palette.aviso,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  icono: { fontSize: 20 },
  texto: { flex: 1, color: palette.blanco, fontFamily: fonts.ninoTexto, fontSize: 16, lineHeight: 22 },
});
