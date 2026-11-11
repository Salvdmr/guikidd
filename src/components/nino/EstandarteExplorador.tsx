import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icono } from '@/components/ui/Icono';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { AvatarNino } from '@/components/ui/AvatarNino';
import { EscenaNivel } from '@/components/nino/EscenaNivel';
import { useAbrirSelectorNino } from '@/components/nino/SelectorNino';
import { useFamilia } from '@/lib/familia';
import { calcularNivel } from '@/lib/progreso';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';

/**
 * Estandarte del explorador: el "personaje" del niño, arriba en Misiones y en Perfil.
 * Cinta con un paisaje que cambia con su nivel, su avatar grande saliéndose del marco y,
 * abajo, una franja oscura con nombre, título, trofeo con XP, minutos y avance.
 * El avatar entra saludando y respira dos veces (menos de 5 s). Quieto con "Reducir movimiento".
 */
export function EstandarteExplorador({
  titulo,
  onPress,
  onAvatar,
  editable = false,
}: {
  /** Texto grande: "¡Hola, Mateo!" o solo el nombre. */
  titulo: string;
  /** Si se indica, toda la franja se puede tocar. */
  onPress?: () => void;
  /** Si se indica, tocar el avatar lo lleva a su perfil. */
  onAvatar?: () => void;
  /** En su perfil: tocar el avatar cambia su imagen (lleva un lápiz). */
  editable?: boolean;
}) {
  const reducido = useReducedMotion();
  const abrirSelector = useAbrirSelectorNino();
  const { ninoActivo: nino } = useFamilia();
  const nivel = calcularNivel(nino.xp);
  const faltan = nivel.xpSiguienteNivel ? nivel.xpSiguienteNivel - nivel.xpActual : 0;

  // Entra con un salto y un saludo; se repite al cambiar de niño.
  const entrada = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  const saludo = useRef(new Animated.Value(0)).current;
  const flotar = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reducido) {
      entrada.setValue(1);
      saludo.setValue(0);
      flotar.setValue(0);
      return;
    }
    entrada.setValue(0);
    const curva = Easing.inOut(Easing.ease);
    const a = Animated.parallel([
      Animated.spring(entrada, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
      Animated.sequence([
        Animated.delay(250),
        Animated.timing(saludo, { toValue: 1, duration: 170, easing: curva, useNativeDriver: true }),
        Animated.timing(saludo, { toValue: -1, duration: 260, easing: curva, useNativeDriver: true }),
        Animated.timing(saludo, { toValue: 0, duration: 170, easing: curva, useNativeDriver: true }),
      ]),
      // Respira dos veces y se queda quieto (todo termina antes de 5 s, WCAG 2.2.2).
      Animated.sequence([
        Animated.delay(800),
        Animated.timing(flotar, { toValue: 1, duration: 1000, easing: curva, useNativeDriver: true }),
        Animated.timing(flotar, { toValue: 0, duration: 1000, easing: curva, useNativeDriver: true }),
        Animated.timing(flotar, { toValue: 1, duration: 1000, easing: curva, useNativeDriver: true }),
        Animated.timing(flotar, { toValue: 0, duration: 1000, easing: curva, useNativeDriver: true }),
      ]),
    ]);
    a.start();
    return () => a.stop();
  }, [nino.id, reducido, entrada, saludo, flotar]);

  const franja = (
    <LinearGradient colors={[palette.estandarteFranja, palette.estandarteFranjaFin]} style={styles.franja}>
      <View style={styles.filaTitulo}>
        <View style={{ flex: 1 }}>
          <Text style={[textNino.h1, { color: palette.blanco }]} accessibilityRole="header">
            {titulo}
          </Text>
          <Text style={[textNino.etiqueta, { color: palette.estandarteTitulo }]}>
            Nivel {nivel.nivel} · {nivel.nombre}
          </Text>
        </View>
        {/* Trofeo con la XP: ícono + número + "XP" */}
        <View style={styles.trofeo}>
          <Icono nombre="trofeo" color={palette.ambarBorde} tamano={24} />
          <NumeroAnimado valor={nino.xp} style={[textNino.h2, styles.numero]} />
          <Text style={[textNino.mini, { color: palette.ambarBorde }]}>XP</Text>
        </View>
      </View>

      <ProgressBar
        progreso={nivel.progreso}
        color={palette.ambarBorde}
        fondo={palette.blancoTenue}
        alto={8}
        etiquetaAccesible="Avance de tu nivel"
      />

      <View style={styles.filaPie}>
        <View style={styles.minutos}>
          <Icono nombre="espera" color={palette.esmeraldaBorde} tamano={14} />
          <Text style={[textNino.etiqueta, { color: palette.esmeraldaBorde }]}>{nino.minutos} min para usar</Text>
        </View>
        <Text style={[textNino.mini, { color: palette.estandarteTitulo, flexShrink: 1, textAlign: 'right' }]}>
          {nivel.xpSiguienteNivel ? `Faltan ${faltan} XP` : '¡Nivel máximo!'}
        </Text>
      </View>
    </LinearGradient>
  );

  const etiqueta = `${titulo}. Nivel ${nivel.nivel}, ${nivel.nombre}. ${nino.xp} XP y ${nino.minutos} minutos ganados.${
    nivel.xpSiguienteNivel ? ` Te faltan ${faltan} XP para el siguiente nivel.` : ''
  }`;

  return (
    <View style={styles.contenedor}>
      <View style={styles.cinta}>
        <EscenaNivel nivel={nivel.nivel} id={nino.id} />
      </View>

      {/* El avatar se sale del marco de la cinta */}
      <Animated.View
        style={[
          styles.avatar,
          {
            opacity: entrada,
            transform: [
              { translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) },
              { translateY: flotar.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) },
              { scale: flotar.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }) },
              { rotate: saludo.interpolate({ inputRange: [-1, 1], outputRange: ['-8deg', '8deg'] }) },
            ],
          },
        ]}
        accessible={false}
        importantForAccessibility={onAvatar ? 'auto' : 'no-hide-descendants'}
      >
        {onAvatar ? (
          <Pressable
            onPress={onAvatar}
            style={({ pressed }) => [styles.avatarToque, pressed && { transform: [{ scale: 0.94 }] }]}
            accessibilityRole="button"
            accessibilityLabel={editable ? 'Cambiar mi imagen' : 'Abrir mi perfil'}
          >
            <AvatarNino nino={nino} tamano={114} />
          </Pressable>
        ) : (
          <AvatarNino nino={nino} tamano={114} />
        )}
        {editable && (
          <View style={styles.lapiz} pointerEvents="none">
            <Icono nombre="lapiz" color={palette.blanco} tamano={14} />
          </View>
        )}
      </Animated.View>

      <Pressable
        onPress={abrirSelector}
        style={({ pressed }) => [styles.cambiar, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
        accessibilityLabel="Cambiar de niño"
        hitSlop={4}
      >
        <Icono nombre="cambiar" color={palette.blanco} tamano={13} />
        <Text style={[textNino.mini, { color: palette.blanco }]}>Cambiar</Text>
      </Pressable>

      {onPress ? (
        <Pressable
          onPress={onPress}
          style={({ pressed }) => [pressed && { opacity: 0.9 }]}
          accessibilityRole="button"
          accessibilityLabel={etiqueta}
          accessibilityHint="Abre tus premios"
        >
          {franja}
        </Pressable>
      ) : (
        <View accessible accessibilityLabel={etiqueta}>
          {franja}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Espacio arriba para que el avatar se salga de la cinta sin taparse.
  contenedor: { paddingTop: 22 },
  cinta: { height: 132 },
  avatar: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    width: 124,
    height: 124,
    borderRadius: 62,
    backgroundColor: palette.blanco,
    borderWidth: 5,
    borderColor: palette.ambarBorde,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra,
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  avatarToque: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  lapiz: {
    position: 'absolute',
    right: -6,
    bottom: -2,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: palette.blanco,
    backgroundColor: palette.lilaOscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Arriba a la derecha, sobre el borde de la cinta: ahí no choca con el corte ni con el avatar.
  // Lila oscuro con texto blanco (6:1) y borde blanco para separarlo de cualquier paisaje.
  cambiar: {
    position: 'absolute',
    top: 4,
    right: space.sm + 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: touch.min - 8,
    paddingHorizontal: space.sm + 2,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: palette.blanco,
    backgroundColor: palette.lilaOscuro,
    ...sombra,
  },
  franja: {
    gap: space.sm + 2,
    padding: space.md + 2,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    ...sombra,
  },
  filaTitulo: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  trofeo: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  numero: { color: palette.ambarBorde, fontVariant: ['tabular-nums'] },
  filaPie: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  minutos: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
});
