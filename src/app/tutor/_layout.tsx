import { Redirect, Tabs } from 'expo-router';
import { useSesionTutor } from '@/lib/sesionTutor';
import { Icono } from '@/components/ui/Icono';
import { useFamilia } from '@/lib/familia';
import { fonts, palette } from '@/theme/tokens';

/** Modo tutor: barra inferior Misiones · Validar · Progreso · Biblioteca (igual que el prototipo). */
export default function LayoutTutor() {
  const { misiones } = useFamilia();
  const pendientes = misiones.filter((m) => m.estado === 'enviada').length;
  const { desbloqueado } = useSesionTutor();

  // Candado: sin PIN no se entra a ninguna pantalla del tutor, venga de donde venga.
  if (!desbloqueado) return <Redirect href="/pin" />;

  return (
    <Tabs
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
          title: 'Misiones',
          tabBarIcon: ({ color }) => <Icono nombre="casa" color={color} tamano={22} />,
        }}
      />
      <Tabs.Screen
        name="validar"
        options={{
          title: 'Validar',
          tabBarIcon: ({ color }) => <Icono nombre="checkCirculo" color={color} tamano={22} />,
          tabBarBadge: pendientes > 0 ? pendientes : undefined,
          tabBarBadgeStyle: { backgroundColor: palette.ambarMedio, color: palette.blanco, fontFamily: fonts.cuerpoBold },
          tabBarAccessibilityLabel: pendientes > 0 ? `Validar, ${pendientes} pendientes` : 'Validar',
        }}
      />
      <Tabs.Screen
        name="progreso"
        options={{
          title: 'Progreso',
          tabBarIcon: ({ color }) => <Icono nombre="grafico" color={color} tamano={22} />,
        }}
      />
      <Tabs.Screen
        name="biblioteca"
        options={{
          title: 'Biblioteca',
          tabBarIcon: ({ color }) => <Icono nombre="biblioteca" color={color} tamano={22} />,
        }}
      />
      {/* Se llega desde la Biblioteca. */}
      <Tabs.Screen name="configurar" options={{ href: null }} />
      <Tabs.Screen name="agregar-hijo" options={{ href: null }} />
    </Tabs>
  );
}
