import { useEffect } from "react";
import { Tabs } from "expo-router";
import { useSesionTutor } from "@/lib/sesionTutor";
import { Icono } from "@/components/ui/Icono";
import { useAbrirSelectorNino } from "@/components/nino/SelectorNino";
import { VigilanteTiempo } from "@/components/nino/VigilanteTiempo";
import { fonts, palette } from "@/theme/tokens";

/** Modo niño: barra inferior Misiones · En curso · Premios · Perfil (igual que el prototipo). */
export default function LayoutNino() {
  const abrirSelector = useAbrirSelectorNino();
  const { bloquear } = useSesionTutor();
  // Al entrar al Modo Niño, el Modo Tutor queda bloqueado (si el niño vuelve, se pide el PIN).
  useEffect(() => bloquear(), [bloquear]);

  return (
    <>
      {/* Avisa a los 2 minutos y al terminar el tiempo libre, en cualquier pantalla */}
      <VigilanteTiempo />
      <Tabs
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
            tabBarIcon: ({ color }) => (
              <Icono nombre="misiones" color={color} tamano={22} />
            ),
          }}
        />
        <Tabs.Screen
          name="en-curso"
          options={{
            title: "En curso",
            tabBarIcon: ({ color }) => (
              <Icono nombre="libro" color={color} tamano={22} />
            ),
          }}
        />
        <Tabs.Screen
          name="premios"
          options={{
            title: "Premios",
            tabBarIcon: ({ color }) => (
              <Icono nombre="trofeo" color={color} tamano={22} />
            ),
          }}
        />
        <Tabs.Screen
          name="perfil"
          options={{
            title: "Perfil",
            tabBarIcon: ({ color }) => (
              <Icono nombre="perfil" color={color} tamano={22} />
            ),
            tabBarAccessibilityLabel: "Perfil: cambiar de niño",
          }}
          listeners={{
            // Perfil no es una pantalla: abre la ventana "¿Quién eres hoy?".
            tabPress: (e) => {
              e.preventDefault();
              abrirSelector();
            },
          }}
        />
        {/* Pantallas sin botón en la barra (se llega desde las misiones). */}
        <Tabs.Screen name="mision/[id]" options={{ href: null }} />
        <Tabs.Screen name="celebracion" options={{ href: null }} />
        <Tabs.Screen name="tiempo" options={{ href: null }} />
      </Tabs>
    </>
  );
}
