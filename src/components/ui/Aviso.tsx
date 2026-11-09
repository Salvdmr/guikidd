import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, palette, radius, space } from '@/theme/tokens';
import { useReducedMotion } from '@/lib/useReducedMotion';

/**
 * Aviso flotante arriba de la pantalla (el "toast" del prototipo).
 * Se oculta solo a los 3,2 segundos y VoiceOver lo lee en voz alta.
 * Con una acción (por ejemplo "Deshacer") dura 6 segundos, para alcanzar a tocarla (WCAG 2.2.1).
 */

export type AccionAviso = { texto: string; onPress: () => void };
type MostrarAviso = (icono: string, texto: string, accion?: AccionAviso) => void;

const AvisoContext = createContext<MostrarAviso>(() => {});

export function useAviso(): MostrarAviso {
  return useContext(AvisoContext);
}

export function AvisoProvider({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<{ icono: string; texto: string; accion?: AccionAviso; clave: number } | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mostrar = useCallback<MostrarAviso>((icono, texto, accion) => {
    if (temporizador.current) clearTimeout(temporizador.current);
    setAviso({ icono, texto, accion, clave: Date.now() });
    AccessibilityInfo.announceForAccessibility(accion ? `${texto} Puedes tocar ${accion.texto}.` : texto);
    temporizador.current = setTimeout(() => setAviso(null), accion ? 6000 : 3200);
  }, []);

  const usarAccion = useCallback((accion: AccionAviso) => {
    if (temporizador.current) clearTimeout(temporizador.current);
    setAviso(null);
    accion.onPress();
  }, []);

  useEffect(() => () => {
    if (temporizador.current) clearTimeout(temporizador.current);
  }, []);

  return (
    <AvisoContext.Provider value={mostrar}>
      {children}
      {aviso && (
        <Banda
          key={aviso.clave}
          icono={aviso.icono}
          texto={aviso.texto}
          accion={aviso.accion}
          onAccion={() => aviso.accion && usarAccion(aviso.accion)}
        />
      )}
    </AvisoContext.Provider>
  );
}

function Banda({ icono, texto, accion, onAccion }: { icono: string; texto: string; accion?: AccionAviso; onAccion: () => void }) {
  const insets = useSafeAreaInsets();
  const reducido = useReducedMotion();
  const entrada = useRef(new Animated.Value(reducido ? 1 : 0)).current;

  useEffect(() => {
    if (reducido) return;
    Animated.spring(entrada, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 8 }).start();
  }, [entrada, reducido]);

  return (
    <View pointerEvents={accion ? 'box-none' : 'none'} style={[styles.capa, { top: insets.top + space.sm }]}>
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
        {accion && (
          <Pressable onPress={onAccion} style={({ pressed }) => [styles.accion, pressed && { opacity: 0.8 }]} accessibilityRole="button">
            <Text style={styles.accionTexto}>{accion.texto}</Text>
          </Pressable>
        )}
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
  accion: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: palette.blanco,
  },
  accionTexto: { color: palette.blanco, fontFamily: fonts.ninoTexto, fontSize: 16 },
  texto: { flex: 1, color: palette.blanco, fontFamily: fonts.ninoTexto, fontSize: 16, lineHeight: 22 },
});
