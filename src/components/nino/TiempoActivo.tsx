import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icono } from '@/components/ui/Icono';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { EXTRA_MINUTOS, useControlesTiempo } from '@/components/nino/useControlesTiempo';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { enPalabras, formatoReloj } from '@/lib/tiempoLibre';
import { palette, radius, space, textNino, touch } from '@/theme/tokens';

/**
 * Tarjeta "Tiempo libre" con su reloj y un menú desplegable: Pausar o Seguir, 5 min más y Terminar.
 * Solo aparece si el niño activo tiene tiempo corriendo o en pausa (en Misiones y en Mis premios).
 * Se abre sola al canjear, para que el niño vea de inmediato cómo controlar su tiempo.
 *
 * WCAG 2.2.1: el tiempo se puede pausar y alargar. El reloj no parpadea (2.3.1) y no se anuncia
 * cada segundo: VoiceOver lo lee al tocar la tarjeta. Con "Reducir movimiento" no se anima.
 */
export function TiempoActivo() {
  const reducido = useReducedMotion();
  const c = useControlesTiempo();
  const t = c.tiempo;
  const [abierto, setAbierto] = useState(false);
  const menu = useRef(new Animated.Value(0)).current;

  const animarAlto = () => {
    if (!reducido) {
      LayoutAnimation.configureNext(
        LayoutAnimation.create(240, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity),
      );
    }
  };

  // Al aparecer un tiempo nuevo (recién canjeado), el menú se abre solo.
  const habiaTiempo = useRef(!!t);
  useEffect(() => {
    if (t && !habiaTiempo.current) {
      animarAlto();
      setAbierto(true);
    }
    habiaTiempo.current = !!t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

  // Entrada del menú: baja un poco y aparece.
  useEffect(() => {
    if (!abierto) return;
    if (reducido) {
      menu.setValue(1);
      return;
    }
    menu.setValue(0);
    const a = Animated.timing(menu, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [abierto, reducido, menu]);

  if (!t) return null;

  const alternar = () => {
    animarAlto();
    setAbierto((v) => !v);
  };
  const terminar = () => {
    animarAlto();
    setAbierto(false);
    c.terminarAntes();
  };

  return (
    <View style={[styles.tarjeta, c.casiTermina && styles.tarjetaAviso]}>
      {/* Cabecera: un toque abre o cierra el menú */}
      <Pressable
        onPress={alternar}
        style={({ pressed }) => [styles.cabecera, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
        accessibilityLabel={`Tiempo libre en ${t.app.nombre}: quedan ${enPalabras(c.queda)}${c.enPausa ? ', en pausa' : ''}`}
        accessibilityHint={abierto ? 'Cierra las opciones' : 'Abre las opciones para pausar o terminar'}
      >
        <View style={styles.icono}>
          <Text style={{ fontSize: 22 }}>{t.app.icono}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[textNino.etiqueta, { color: palette.tintaSuave }]}>
            {c.enPausa ? 'Tiempo libre en pausa' : `Tiempo libre · ${t.app.nombre}`}
          </Text>
          <Text style={styles.numero}>{formatoReloj(c.queda)}</Text>
        </View>
        <View style={[styles.flecha, abierto && { transform: [{ rotate: '90deg' }] }]}>
          <Icono nombre="adelante" color={palette.lilaOscuro} tamano={16} />
        </View>
      </Pressable>

      <ProgressBar
        progreso={c.queda / (t.minutos * 60_000)}
        color={c.casiTermina ? palette.ambarMedio : palette.lilaOscuro}
        fondo={palette.blancoVelado}
        alto={8}
        etiquetaAccesible="Tiempo que queda"
      />

      {/* Aviso suave: ámbar, con ícono y texto (nunca rojo) */}
      {c.casiTermina && (
        <View style={styles.avisoSuave}>
          <Icono nombre="espera" color={palette.ambarOscuro} tamano={16} />
          <Text style={[textNino.etiqueta, { color: palette.ambarTexto, flex: 1 }]}>Queda poquito. Ve cerrando con calma.</Text>
        </View>
      )}

      {abierto && (
        <Animated.View
          style={[
            styles.menu,
            {
              opacity: menu,
              transform: [{ translateY: menu.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }],
            },
          ]}
        >
          <View style={styles.acciones}>
            <Pressable
              onPress={c.alternarPausa}
              style={({ pressed }) => [styles.boton, styles.botonRelleno, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              accessibilityLabel={c.enPausa ? 'Seguir mi tiempo' : 'Pausar mi tiempo'}
            >
              <Icono nombre={c.enPausa ? 'play' : 'pausa'} color={palette.blanco} tamano={16} />
              <Text style={[textNino.boton, { color: palette.blanco }]}>{c.enPausa ? 'Seguir' : 'Pausar'}</Text>
            </Pressable>
            <Pressable
              onPress={c.sumarTiempo}
              disabled={!c.puedeSumar}
              style={({ pressed }) => [
                styles.boton,
                styles.botonBorde,
                !c.puedeSumar && { borderColor: palette.bordeControl },
                pressed && { opacity: 0.85 },
              ]}
              accessibilityRole="button"
              accessibilityState={{ disabled: !c.puedeSumar }}
              accessibilityLabel={`Sumar ${EXTRA_MINUTOS} minutos de mi banco`}
              accessibilityHint={`Tienes ${c.banco} minutos en tu banco`}
            >
              <Icono nombre="mas" color={c.puedeSumar ? palette.lilaOscuro : palette.gris} tamano={16} />
              <Text style={[textNino.boton, { color: c.puedeSumar ? palette.lilaOscuro : palette.gris }]}>
                {EXTRA_MINUTOS} min más
              </Text>
            </Pressable>
          </View>
          <Text style={[textNino.cuerpo, styles.centro, { color: palette.gris }]}>
            {c.puedeSumar
              ? `Tu banco tiene ${c.banco} min.`
              : `Tu banco tiene ${c.banco} min. Completa una misión para sumar más.`}
          </Text>

          {/* Terminar: lo que no usó vuelve al banco (nada se pierde) */}
          <Pressable
            onPress={terminar}
            style={({ pressed }) => [styles.enlace, pressed && { opacity: 0.7 }]}
            accessibilityRole="button"
            accessibilityLabel="Terminar ahora y guardar lo que me queda en mi banco"
          >
            <Icono nombre="checkCirculo" color={palette.lilaOscuro} tamano={16} />
            <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Terminar y guardar lo que queda</Text>
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    gap: space.sm + 2,
    backgroundColor: palette.lilaClaro,
    borderWidth: 2,
    borderColor: palette.lilaSuave,
    borderRadius: radius.md,
    padding: space.md,
  },
  tarjetaAviso: { backgroundColor: palette.ambarFondo, borderColor: palette.ambarBorde },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min },
  icono: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numero: {
    fontFamily: textNino.display.fontFamily,
    fontSize: 26,
    lineHeight: 32,
    color: palette.tinta,
    fontVariant: ['tabular-nums'],
  },
  flecha: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avisoSuave: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: palette.blancoVelado,
    borderRadius: radius.sm,
    padding: space.sm + 2,
  },
  menu: { gap: space.sm, paddingTop: space.xs },
  centro: { textAlign: 'center' },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  boton: {
    flexGrow: 1,
    flexBasis: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min,
    borderRadius: radius.sm,
    paddingHorizontal: space.lg,
    borderWidth: 2,
    borderColor: palette.lilaOscuro,
  },
  botonRelleno: { backgroundColor: palette.lilaOscuro },
  botonBorde: { backgroundColor: palette.blanco },
  enlace: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, minHeight: touch.min },
});
