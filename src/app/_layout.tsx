import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Nunito_400Regular } from '@expo-google-fonts/nunito/400Regular';
import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { Nunito_900Black } from '@expo-google-fonts/nunito/900Black';
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { FamiliaProvider } from '@/lib/familia';
import { SesionTutorProvider } from '@/lib/sesionTutor';
import { AvisoProvider } from '@/components/ui/Aviso';
import { SelectorNinoProvider } from '@/components/nino/SelectorNino';
import { NotificacionModoProvider } from '@/components/ui/IndicadorModo';
import { PantallaCarga } from '@/components/brand/PantallaCarga';
import { colors } from '@/theme/tokens';
import { useReducedMotion } from '@/lib/useReducedMotion';

// Mantiene la pantalla de carga hasta que las fuentes estén listas.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Con "Reducir movimiento", todas las transiciones son un fundido simple.
  const reducido = useReducedMotion();
  const [cargadas, error] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
  });

  useEffect(() => {
    if (cargadas || error) SplashScreen.hideAsync();
  }, [cargadas, error]);

  if (!cargadas && !error) return null;

  return (
    <SafeAreaProvider>
      <FamiliaProvider>
        <SesionTutorProvider>
        <AvisoProvider>
          <NotificacionModoProvider>
            <SelectorNinoProvider>
              <StatusBar style="dark" />
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: colors.fondo },
                  animation: reducido ? 'fade' : 'slide_from_right',
                }}
              >
                {/* El banco de actividades de la web sube desde abajo, como una hoja aparte. */}
                <Stack.Screen name="web-actividades" options={{ presentation: 'modal' }} />
                {/* Abrir una misión o un premio: la pantalla sube y aparece desde la tarjeta (abajo). */}
                {/* Modo Tutor: sin el gesto de volver deslizando desde el borde. Ahí deslizar a la derecha
                    aprueba misiones, y así tampoco se sale de la zona del PIN por accidente. */}
                <Stack.Screen name="tutor" options={{ gestureEnabled: false }} />
                <Stack.Screen name="mision-nino" options={{ animation: reducido ? 'fade' : 'fade_from_bottom' }} />
                <Stack.Screen name="celebracion" options={{ animation: reducido ? 'fade' : 'fade_from_bottom' }} />
              </Stack>
              {/* Logo animado al abrir la app (encima de todo, se quita solo). */}
              <PantallaCarga />
            </SelectorNinoProvider>
          </NotificacionModoProvider>
        </AvisoProvider>
        </SesionTutorProvider>
      </FamiliaProvider>
    </SafeAreaProvider>
  );
}
