import { ReactNode, useEffect, useRef } from 'react';
import { Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet } from 'react-native';
import { palette, space } from '@/theme/tokens';
import { useReducedMotion } from '@/lib/useReducedMotion';

type Props = {
  visible: boolean;
  onCerrar: () => void;
  children: ReactNode;
};

/**
 * Ventana emergente centrada con fondo oscurecido (los "modales" del prototipo).
 * Entra con un pequeño rebote; tocar fuera o el gesto "atrás" la cierra.
 */
export function Ventana({ visible, onCerrar, children }: Props) {
  const reducido = useReducedMotion();
  const escala = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    if (!visible) return;
    if (reducido) {
      escala.setValue(1);
      return;
    }
    escala.setValue(0.85);
    Animated.spring(escala, { toValue: 1, useNativeDriver: true, speed: 16, bounciness: 9 }).start();
  }, [visible, reducido, escala]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCerrar} statusBarTranslucent>
      {/* Con teclado abierto, la ventana sube para que sus botones no queden tapados. */}
      <KeyboardAvoidingView style={styles.velo} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onCerrar}
          accessibilityRole="button"
          accessibilityLabel="Cerrar ventana"
        />
        <Animated.View style={[styles.tarjeta, { transform: [{ scale: escala }] }]} accessibilityViewIsModal>
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.contenido}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  velo: {
    flex: 1,
    backgroundColor: palette.velo,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.lg,
  },
  tarjeta: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '88%',
    backgroundColor: palette.blanco,
    borderRadius: 32,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  contenido: { padding: space.xl },
});
