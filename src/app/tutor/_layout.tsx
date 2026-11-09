import { Redirect, Tabs } from 'expo-router';
import { useSesionTutor } from '@/lib/sesionTutor';
import { Icono } from '@/components/ui/Icono';
import { useFamilia } from '@/lib/familia';
import { fonts, palette } from '@/theme/tokens';
import { IconoPestana } from '@/components/ui/Animados';
import { BarraPestanasProvider, useBarraOcultable } from '@/components/ui/BarraPestanas';
import { vibrarLigero } from '@/lib/hapticos';

/** Modo tutor: barra inferior Misiones · Validar · Progreso · Biblioteca (igual que el prototipo). */
export default function LayoutTutor() {
  const { misiones } = useFamilia();
  const pendientes = misiones.filter((m) => m.estado === 'enviada').length;
  const { desbloqueado } = useSesionTutor();
  // Barra que se esconde al bajar por la pantalla y vuelve al subir.
  const barra = useBarraOcultable(60);

  // Candado: sin PIN no se entra a ninguna pantalla del tutor, venga de donde venga.
  if (!desbloqueado) return <Redirect href="/pin" />;

  return (
    <BarraPestanasProvider valor={barra.valor}>
      <Tabs
      // Vibración suave al cambiar de pestaña.
      screenListeners={{ tabPress: () => vibrarLigero(), focus: () => barra.valor.mostrar() }}
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.verdeOscuro,
        tabBarInactiveTintColor: palette.gris,
        tabBarLabelStyle: { fontFamily: fonts.cuerpoBold, fontSize: 12 },
        tabBarStyle: { ...barra.estilo, backgroundColor: palette.blanco, borderTopColor: palette.campo },
        sceneStyle: { backgroundColor: palette.fondo },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Misiones',
          // Cada pestaña con su color.
          tabBarActiveTintColor: palette.verdeOscuro,
          tabBarIcon: ({ color, focused }) => <IconoPestana nombre="casa" color={color} fondo={palette.verdeSuave} activa={focused} modo="tutor" />,
        }}
      />
      <Tabs.Screen
        name="validar"
        options={{
          title: 'Validar',
          // Cada pestaña con su color.
          tabBarActiveTintColor: palette.ambarMedio,
          tabBarIcon: ({ color, focused }) => <IconoPestana nombre="checkCirculo" color={color} fondo={palette.ambarSuave} activa={focused} modo="tutor" />,
          tabBarBadge: pendientes > 0 ? pendientes : undefined,
          // El número va en la esquina, sin tapar el ícono.
          tabBarBadgeStyle: { backgroundColor: palette.ambarMedio, color: palette.blanco, fontFamily: fonts.cuerpoBold, transform: [{ translateX: 8 }, { translateY: -6 }] },
          tabBarAccessibilityLabel: pendientes > 0 ? `Validar, ${pendientes} pendientes` : 'Validar',
        }}
      />
      <Tabs.Screen
        name="progreso"
        options={{
          title: 'Progreso',
          // Cada pestaña con su color.
          tabBarActiveTintColor: palette.azulOscuro,
          tabBarIcon: ({ color, focused }) => <IconoPestana nombre="grafico" color={color} fondo={palette.azulBorde} activa={focused} modo="tutor" />,
        }}
      />
      <Tabs.Screen
        name="biblioteca"
        options={{
          title: 'Biblioteca',
          // Cada pestaña con su color.
          tabBarActiveTintColor: palette.lilaOscuro,
          tabBarIcon: ({ color, focused }) => <IconoPestana nombre="biblioteca" color={color} fondo={palette.lilaSuave} activa={focused} modo="tutor" />,
        }}
      />
      </Tabs>
    </BarraPestanasProvider>
  );
}
