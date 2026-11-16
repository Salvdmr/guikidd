import { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Icono, NombreIcono } from '@/components/ui/Icono';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { vibrarExito, vibrarLigero } from '@/lib/hapticos';
import { palette, radius, space, textNino, textTutor, touch } from '@/theme/tokens';

/** "blanco" y "contorno" son para botones sobre tarjetas de color (por ejemplo, la misión en curso). */
export type VarianteBoton = 'primario' | 'secundario' | 'texto' | 'suave' | 'premio' | 'blanco' | 'contorno';

type Colores = { fondo: string; texto: string; borde?: string; base?: string };

/**
 * Colores por modo y variante. "base" es la sombra sólida de abajo (botón físico del modo niño).
 * Todos los textos cumplen 4.5:1 sobre su fondo.
 */
const COLORES: Record<'nino' | 'tutor', Record<VarianteBoton, Colores>> = {
  nino: {
    primario: { fondo: palette.lilaOscuro, texto: palette.blanco, base: palette.lilaProfundo },
    secundario: { fondo: palette.blanco, texto: palette.lilaOscuro, borde: palette.lilaOscuro, base: palette.lilaBase },
    texto: { fondo: 'transparent', texto: palette.lilaOscuro },
    suave: { fondo: palette.coralClaro, texto: palette.coralOscuro, borde: palette.coralBorde, base: palette.coralBorde },
    premio: { fondo: palette.ambar, texto: palette.ambarProfundo, base: palette.ambarMedio },
    blanco: { fondo: palette.blanco, texto: palette.lilaOscuro, base: palette.lilaProfundo },
    contorno: { fondo: 'transparent', texto: palette.blanco, borde: palette.blanco },
  },
  tutor: {
    primario: { fondo: palette.verdeOscuro, texto: palette.blanco },
    // Como el botón de contorno de la web: borde y texto oscuros, con el puntito verde.
    secundario: { fondo: palette.blanco, texto: palette.tinta, borde: palette.tinta },
    texto: { fondo: 'transparent', texto: palette.verdeOscuro },
    suave: { fondo: palette.coralClaro, texto: palette.coralOscuro, borde: palette.coralBorde },
    premio: { fondo: palette.ambar, texto: palette.ambarProfundo },
    blanco: { fondo: palette.blanco, texto: palette.verdeOscuro },
    contorno: { fondo: 'transparent', texto: palette.blanco, borde: palette.blanco },
  },
};

const DESHABILITADO: Colores = { fondo: palette.campo, texto: palette.gris };
/** Cuánto se hunde el botón del niño al presionarlo (alto de su sombra sólida). */
const HUNDIR = 4;

type Props = {
  texto: string;
  onPress: () => void;
  /** Niño: grande (56 pt), Nunito y sombra que se hunde. Tutor: 48 pt, DM Sans y sobrio. */
  modo?: 'nino' | 'tutor';
  variante?: VarianteBoton;
  icono?: NombreIcono;
  disabled?: boolean;
  /** Muestra una ruedita y no se puede presionar. */
  cargando?: boolean;
  /** Muestra un check que aparece con un pequeño salto (y vibra de éxito). */
  completado?: boolean;
  /** Ocupa todo el ancho disponible. */
  ancho?: boolean;
  /** Se aplasta y se estira antes de actuar (para acciones que terminan algo, como "Marcar como listo"). */
  estirar?: boolean;
  /** Vibración al presionar ("exito" para acciones que terminan algo). */
  vibracion?: 'ligera' | 'exito';
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Botón único de la app (Fase 1 de pulido).
 * Al presionar: se achica a 0.95 con un resorte, vibra suave y, en el modo niño, se hunde sobre su sombra.
 * Con "Reducir movimiento" no se achica ni rebota: solo cambia de inmediato.
 */
export function Boton({
  texto,
  onPress,
  modo = 'nino',
  variante = 'primario',
  icono,
  disabled = false,
  cargando = false,
  completado = false,
  ancho = false,
  vibracion = 'ligera',
  estirar = false,
  accessibilityLabel,
  accessibilityHint,
  style,
}: Props) {
  const reducido = useReducedMotion();
  const esNino = modo === 'nino';
  const inactivo = disabled || cargando;
  const c = disabled ? DESHABILITADO : COLORES[modo][variante];
  const conBase = esNino && !!c.base && !disabled;
  // En el modo niño todos (menos el de texto) reservan el alto de la sombra: así quedan parejos en una fila.
  const reserva = esNino && variante !== 'texto';

  const escala = useRef(new Animated.Value(1)).current;
  const hundido = useRef(new Animated.Value(0)).current;
  const check = useRef(new Animated.Value(completado ? 1 : 0)).current;
  // Aplastar (1) y estirar (-1) antes de volver a su forma (0).
  const estiro = useRef(new Animated.Value(0)).current;
  const actuando = useRef(false);

  // El check aparece con un salto corto la primera vez que se completa.
  const antes = useRef(completado);
  useEffect(() => {
    if (completado && !antes.current) {
      vibrarExito();
      if (reducido) check.setValue(1);
      else {
        check.setValue(0);
        Animated.spring(check, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }).start();
      }
    }
    if (!completado) check.setValue(0);
    antes.current = completado;
  }, [completado, reducido, check]);

  const presionar = (abajo: boolean) => {
    if (reducido) {
      hundido.setValue(abajo ? 1 : 0);
      return;
    }
    Animated.parallel([
      esNino
        ? Animated.spring(escala, { toValue: abajo ? 0.95 : 1, friction: 5, tension: 260, useNativeDriver: true })
        : Animated.timing(escala, { toValue: abajo ? 0.97 : 1, duration: 150, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(hundido, { toValue: abajo ? 1 : 0, duration: abajo ? 80 : 150, useNativeDriver: true }),
    ]).start();
  };

  const estiloTexto = esNino ? textNino.boton : { ...textTutor.etiqueta, fontSize: 17, lineHeight: 22 };
  const alto = esNino ? 56 : touch.min;
  // Píldora en los dos modos, como los botones de la web.
  const forma = radius.pill;
  // Sello de la web: un puntito al final de los botones del tutor que no llevan ícono
  // (blanco sobre el verde, verde sobre el blanco). Es decorativo: el lector de pantalla no lo lee.
  const punto = !esNino && !icono && !cargando && !completado && (variante === 'primario' || variante === 'secundario')
    ? (variante === 'primario' ? palette.blanco : palette.verde)
    : null;

  return (
    <Pressable
      onPress={() => {
        if (vibracion === 'exito') vibrarExito();
        if (!estirar || reducido) {
          onPress();
          return;
        }
        if (actuando.current) return;
        actuando.current = true;
        Animated.sequence([
          Animated.timing(estiro, { toValue: 1, duration: 110, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(estiro, { toValue: -1, duration: 110, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.spring(estiro, { toValue: 0, friction: 4, tension: 200, useNativeDriver: true }),
        ]).start();
        // Actúa cuando termina de estirarse: el check llega justo después.
        setTimeout(() => {
          actuando.current = false;
          onPress();
        }, 230);
      }}
      onPressIn={() => {
        if (vibracion === 'ligera') vibrarLigero();
        presionar(true);
      }}
      onPressOut={() => presionar(false)}
      disabled={inactivo}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? texto}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactivo, busy: cargando }}
      style={[ancho && styles.ancho, style]}
    >
      <Animated.View
        style={{
          transform: [
            { scale: escala },
            { scaleX: estiro.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.96, 1, 1.08] }) },
            { scaleY: estiro.interpolate({ inputRange: [-1, 0, 1], outputRange: [1.06, 1, 0.9] }) },
          ],
          paddingBottom: reserva ? HUNDIR : 0,
        }}
      >
        {conBase && <View style={[styles.base, { top: HUNDIR, borderRadius: forma, backgroundColor: c.base }]} />}
        <Animated.View
          style={[
            styles.cara,
            {
              minHeight: alto,
              borderRadius: forma,
              backgroundColor: c.fondo,
              borderColor: c.borde ?? 'transparent',
              borderWidth: c.borde ? 2 : 0,
              paddingHorizontal: variante === 'texto' ? space.sm : space.lg,
            },
            conBase && { transform: [{ translateY: hundido.interpolate({ inputRange: [0, 1], outputRange: [0, HUNDIR] }) }] },
            !esNino && { opacity: hundido.interpolate({ inputRange: [0, 1], outputRange: [1, 0.85] }) },
          ]}
        >
          {cargando ? (
            <ActivityIndicator color={c.texto} />
          ) : completado ? (
            <Animated.View style={{ transform: [{ scale: check }] }}>
              <Icono nombre="checkCirculo" color={c.texto} tamano={esNino ? 20 : 17} />
            </Animated.View>
          ) : (
            icono && <Icono nombre={icono} color={c.texto} tamano={esNino ? 18 : 16} />
          )}
          <Text style={[estiloTexto, styles.texto, { color: c.texto }]}>{texto}</Text>
          {punto && !disabled && <View style={[styles.punto, { backgroundColor: punto }]} accessible={false} />}
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ancho: { alignSelf: 'stretch' },
  base: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  cara: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingVertical: space.sm,
  },
  texto: { textAlign: 'center', flexShrink: 1 },
  punto: { width: 8, height: 8, borderRadius: 4 },
});
