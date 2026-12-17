import { Redirect, Tabs } from 'expo-router';
import { useSesionTutor } from '@/lib/sesionTutor';
import { Icono } from '@/components/ui/Icono';
import { useFamilia } from '@/lib/familia';
import { fonts, palette } from '@/theme/tokens';
import { BarraPestanasProvider, useBarraOcultable } from '@/components/ui/BarraPestanas';
import { vibrarLigero } from '@/lib/hapticos';
import { BarraFlotante, ConfigPestanas } from '@/components/ui/BarraFlotante';

/** Ícono de cada pestaña en la barra flotante (el color sale de tabBarActiveTintColor). */
const PESTANAS: ConfigPestanas = { index: { icono: 'casa' }, validar: { icono: 'checkCirculo' }, progreso: { icono: 'grafico' }, biblioteca: { icono: 'biblioteca' } };

/** Modo tutor: barra inferior Misiones · Validar · Progreso · Biblioteca (igual que el prototipo). */
export default function LayoutTutor() {
  const { misiones } = useFamilia();
  const pendientes = misiones.filter((m) => m.estado === 'enviada').length;
  const { desbloqueado } = useSesionTutor();
  // Barra que se esconde al bajar por la pantalla y vuelve al subir (el alto incluye el círculo que sobresale).
  const barra = useBarraOcultable(110);

  // Candado: sin PIN no se entra a ninguna pantalla del tutor, venga de donde venga.
  if (!desbloqueado) return <Redirect href="/pin" />;

  return (
    <BarraPestanasProvider valor={barra.valor}>
      <Tabs
        // Barra flotante propia: la sección elegida sube a un círculo de su color (boceto).
        tabBar={(props) => <BarraFlotante {...props} pestanas={PESTANAS} modo="tutor" ocultar={barra.desplazamiento} />}
      // Vibración suave al cambiar de pestaña.
      screenListeners={{ tabPress: () => vibrarLigero(), focus: () => barra.valor.mostrar() }}
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.verdeOscuro,
        tabBarInactiveTintColor: palette.gris,
        tabBarLabelStyle: { fontFamily: fonts.cuerpoBold, fontSize: 12 },
        tabBarStyle: { backgroundColor: palette.blanco, borderTopColor: palette.campo },
        sceneStyle: { backgroundColor: palette.fondo },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Inicio',
          // Cada pestaña con su color.
          tabBarActiveTintColor: palette.verdeOscuro,
        }}
      />
      <Tabs.Screen
        name="validar"
        options={{
          title: 'Validar',
          // Cada pestaña con su color.
          tabBarActiveTintColor: palette.ambarMedio,
          tabBarBadge: pendientes > 0 ? pendientes : undefined,
          // El número va en la esquina, sin tapar el ícono.
          tabBarBadgeStyle: { backgroundColor: palette.ambarMedio, color: palette.blanco, fontFamily: fonts.cuerpoBold, transform: [{ translateX: 8 }, { translateY: -6 }] },
          tabBarAccessibilityLabel: pendientes > 0 ? `Validar, ${pendientes} ${pendientes === 1 ? 'pendiente' : 'pendientes'}` : 'Validar',
        }}
      />
      <Tabs.Screen
        name="progreso"
        options={{
          title: 'Progreso',
          // Cada pestaña con su color.
          tabBarActiveTintColor: palette.azulOscuro,
        }}
      />
      <Tabs.Screen
        name="biblioteca"
        options={{
          title: 'Biblioteca',
          // Cada pestaña con su color.
          tabBarActiveTintColor: palette.lilaOscuro,
        }}
      />
      </Tabs>
    </BarraPestanasProvider>
  );
}
