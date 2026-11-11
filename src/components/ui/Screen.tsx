import { ReactNode, RefObject } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from '@/theme/tokens';
import { useBarraPestanas } from '@/components/ui/BarraPestanas';

type Props = {
  children: ReactNode;
  /** Si es true, la pantalla se desplaza (formularios y listas largas). */
  scroll?: boolean;
  fondo?: string;
  contenidoStyle?: ViewStyle;
  /** Pantallas con barra inferior de pestañas: la barra ya respeta el borde de abajo. */
  conPestanas?: boolean;
  /** Dibujo decorativo detrás del contenido (queda quieto mientras se desplaza la pantalla). */
  decoracion?: ReactNode;
  /** Para desplazar la pantalla desde afuera (por ejemplo, hasta el primer error de un formulario). */
  scrollRef?: RefObject<ScrollViewInstance | null>;
};

/**
 * Contenedor base de cada pantalla: respeta el notch y la barra inferior del iPhone,
 * sube el contenido cuando aparece el teclado y limita el ancho en pantallas grandes.
 */
export function Screen({
  children,
  scroll = false,
  fondo = colors.fondo,
  contenidoStyle,
  conPestanas = false,
  decoracion,
  scrollRef,
}: Props) {
  // En pestañas, la barra flota sobre el contenido: se deja su espacio abajo y se le avisa al desplazar.
  const barra = useBarraPestanas();
  const conBarra = conPestanas && barra;
  const espacioBarra = conBarra ? { paddingBottom: barra.altoBarra } : undefined;
  const contenido = <View style={[styles.contenido, contenidoStyle, !scroll && espacioBarra]}>{children}</View>;

  return (
    <SafeAreaView
      style={[styles.raiz, { backgroundColor: fondo }]}
      edges={conPestanas ? ['top'] : ['top', 'bottom']}
    >
      {decoracion}
      <KeyboardAvoidingView
        style={styles.raiz}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {scroll ? (
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={[styles.scroll, espacioBarra]}
            onScroll={conBarra ? barra.alDesplazar : undefined}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {contenido}
          </ScrollView>
        ) : (
          contenido
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1 },
  scroll: { flexGrow: 1 },
  contenido: {
    flex: 1,
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
    paddingHorizontal: space.lg,
  },
});
