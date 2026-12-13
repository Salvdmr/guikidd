import { useEffect } from "react";
import { Tabs } from "expo-router";
import { useSesionTutor } from "@/lib/sesionTutor";
import { Icono } from "@/components/ui/Icono";
import { useFamilia } from "@/lib/familia";
import { VigilanteTiempo } from "@/components/nino/VigilanteTiempo";
import { fonts, palette } from "@/theme/tokens";
import { BarraPestanasProvider, useBarraOcultable } from '@/components/ui/BarraPestanas';
import { vibrarLigero } from '@/lib/hapticos';
import { BarraFlotante, ConfigPestanas } from '@/components/ui/BarraFlotante';

/** Ícono de cada pestaña en la barra flotante (el color sale de tabBarActiveTintColor). */
const PESTANAS: ConfigPestanas = { index: { icono: 'misiones' }, 'en-curso': { icono: 'libro' }, premios: { icono: 'trofeo' }, perfil: { icono: 'perfil' } };

/** Modo niño: barra inferior Misiones · En curso · Premios · Perfil (igual que el prototipo). */
export default function LayoutNino() {
  const { ninoActivoId, propuestas } = useFamilia();
  // Respuestas del tutor a sus ideas que el niño aún no ve: número en la pestaña Perfil.
  const respuestas = propuestas.filter(
    (p) => p.ninoId === ninoActivoId && p.estado !== "esperando" && !p.vista,
  ).length;
  const { bloquear } = useSesionTutor();
  // Al entrar al Modo Niño, el Modo Tutor queda bloqueado (si el niño vuelve, se pide el PIN).
  useEffect(() => bloquear(), [bloquear]);
  // Barra que se esconde al bajar por la pantalla y vuelve al subir (el alto incluye el círculo que sobresale).
  const barra = useBarraOcultable(115);

  return (
    <BarraPestanasProvider valor={barra.valor}>
      {/* Avisa a los 2 minutos y al terminar el tiempo libre, en cualquier pantalla */}
      <VigilanteTiempo />
      <Tabs
        // Barra flotante propia: la sección elegida sube a un círculo de su color (boceto).
        tabBar={(props) => <BarraFlotante {...props} pestanas={PESTANAS} modo="nino" ocultar={barra.desplazamiento} />}
        // Vibración suave al cambiar de pestaña.
        screenListeners={{ tabPress: () => vibrarLigero(), focus: () => barra.valor.mostrar() }}
        backBehavior="history"
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: palette.lilaOscuro,
          tabBarInactiveTintColor: palette.gris,
          // Etiquetas de 16 px: ningún texto del modo niño baja de ese tamaño.
          tabBarLabelStyle: {
            fontFamily: fonts.ninoSemi,
            fontSize: 16,
            lineHeight: 20,
          },
          tabBarStyle: {
            backgroundColor: palette.blanco,
            borderTopColor: palette.campo,
          },
          sceneStyle: { backgroundColor: palette.fondo },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Misiones",
            // Cada pestaña con su color.
            tabBarActiveTintColor: palette.lilaOscuro,
          }}
        />
        <Tabs.Screen
          name="en-curso"
          options={{
            title: "En curso",
            // Cada pestaña con su color.
            tabBarActiveTintColor: palette.azulOscuro,
          }}
        />
        <Tabs.Screen
          name="premios"
          options={{
            title: "Premios",
            // Cada pestaña con su color.
            tabBarActiveTintColor: palette.ambarOscuro,
          }}
        />
        <Tabs.Screen
          name="perfil"
          options={{
            title: "Perfil",
            // Morado: el color del Modo Niño.
            tabBarActiveTintColor: palette.lilaOscuro,
            tabBarBadge: respuestas > 0 ? respuestas : undefined,
            tabBarBadgeStyle: {
              // El número va en la esquina, sin tapar el ícono.
              transform: [{ translateX: 8 }, { translateY: -6 }],
              backgroundColor: palette.ambarMedio,
              color: palette.blanco,
              fontFamily: fonts.ninoSemi,
            },
            tabBarAccessibilityLabel:
              respuestas > 0
                ? `Perfil, ${respuestas} respuestas a tus ideas`
                : "Perfil",
          }}
        />
        </Tabs>
    </BarraPestanasProvider>
  );
}
