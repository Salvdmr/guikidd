import { ReactNode, useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icono } from '@/components/ui/Icono';
import { AvatarNino } from '@/components/ui/AvatarNino';
import { TextoConCheck } from '@/components/ui/TextoConCheck';
import { TarjetaMisionTutor } from '@/components/tutor/TarjetaMisionTutor';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { Mision, Nino } from '@/lib/datos';
import { palette, radius, sombra, space, textTutor, touch } from '@/theme/tokens';

/** Orden dentro del desplegable: primero lo que necesita al tutor. */
const PRIORIDAD: Record<Mision['estado'], number> = { enviada: 0, en_curso: 1, disponible: 2, aprobada: 3 };

type Props = {
  nino: Nino;
  misiones: Mision[];
  abierto: boolean;
  onAlternar: () => void;
};

/**
 * Desplegable de un niño en el Inicio del tutor.
 * Cerrado: solo un resumen (avatar, nombre, cuántas misiones y si hay algo por aprobar).
 * Abierto: sus misiones, ordenadas con lo pendiente primero.
 *
 * Animaciones suaves (se apagan con "Reducir movimiento"):
 * - la flecha gira al abrir y cerrar;
 * - la tarjeta se hunde levemente al tocarla;
 * - las misiones entran una tras otra, subiendo y apareciendo.
 * La expansión de la tarjeta la anima la pantalla (LayoutAnimation) al cambiar cuál está abierta.
 */
export function DesplegableNino({ nino, misiones, abierto, onAlternar }: Props) {
  const reducido = useReducedMotion();
  const router = useRouter();
  const giro = useRef(new Animated.Value(abierto ? 1 : 0)).current;
  const presion = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reducido) {
      giro.setValue(abierto ? 1 : 0);
      return;
    }
    Animated.timing(giro, {
      toValue: abierto ? 1 : 0,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [abierto, reducido, giro]);

  const hundir = (v: number) => {
    if (reducido) return;
    Animated.spring(presion, { toValue: v, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  };

  const porAprobar = misiones.filter((m) => m.estado === 'enviada').length;
  const enCurso = misiones.filter((m) => m.estado === 'en_curso').length;
  const ordenadas = [...misiones].sort((a, b) => PRIORIDAD[a.estado] - PRIORIDAD[b.estado]);

  const resumen = `${misiones.length} ${misiones.length === 1 ? 'misión' : 'misiones'} · ${enCurso} en curso`;

  return (
    <View style={[styles.contenedor, abierto && styles.contenedorAbierto]}>
      <Animated.View style={{ transform: [{ scale: presion }] }}>
        <Pressable
          onPress={onAlternar}
          onPressIn={() => hundir(0.98)}
          onPressOut={() => hundir(1)}
          accessibilityRole="button"
          accessibilityState={{ expanded: abierto }}
          accessibilityLabel={`${nino.nombre}, ${nino.edad} años. ${resumen}. ${
            porAprobar > 0 ? `${porAprobar} por aprobar` : 'Todo al día'
          }`}
          accessibilityHint={abierto ? 'Toca para ocultar sus misiones' : 'Toca para ver sus misiones'}
          style={styles.cabecera}
        >
          <View style={[styles.avatar, abierto && { backgroundColor: palette.verdeClaro }]} accessible={false}>
            <AvatarNino nino={nino} tamano={52} />
          </View>

          <View style={styles.textos}>
            <Text style={[textTutor.h2, { color: palette.tinta }]}>{nino.nombre}</Text>
            <Text style={[textTutor.mini, { color: palette.gris }]}>
              {nino.edad} años · {resumen}
            </Text>
            {/* Estado con texto y símbolo, no solo color (WCAG 1.4.1) */}
            {porAprobar > 0 ? (
              <Text style={[styles.estado, { backgroundColor: palette.ambarClaro, color: palette.ambarTexto }]}>
                ● {porAprobar} por aprobar
              </Text>
            ) : (
              <View style={[styles.estadoPildora, { backgroundColor: palette.esmeraldaClaro }]}>
                <TextoConCheck color={palette.esmeraldaOscuro} style={textTutor.etiqueta}>
                  Todo al día
                </TextoConCheck>
              </View>
            )}
          </View>

          <Animated.View
            style={[
              styles.flecha,
              abierto && { backgroundColor: palette.verdeOscuro },
              {
                transform: [
                  { rotate: giro.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] }) },
                ],
              },
            ]}
          >
            <Icono nombre="adelante" color={abierto ? palette.blanco : palette.verdeOscuro} tamano={14} />
          </Animated.View>
        </Pressable>
      </Animated.View>

      {abierto && (
        <View style={styles.cuerpo}>
          {/* Lo que le gusta (si el tutor lo indicó al agregarlo): ideas para sus misiones */}
          {!!nino.gustos?.length && (
            <Text style={[textTutor.mini, { color: palette.tintaSuave }]}>
              <Text style={{ color: palette.verdeOscuro }}>Le gusta: </Text>
              {nino.gustos.join(' · ')}
            </Text>
          )}
          {ordenadas.length === 0 ? (
            <Text style={[textTutor.cuerpo, { color: palette.gris, textAlign: 'center' }]}>
              {nino.nombre} no tiene misiones asignadas.
            </Text>
          ) : (
            ordenadas.map((m, i) => (
              <AparecerEscalonado key={m.id} indice={i} reducido={reducido}>
                <TarjetaMisionTutor mision={m} nino={nino} />
              </AparecerEscalonado>
            ))
          )}

          {/* Asignar una misión a este niño: abre "Nueva misión" con él ya elegido */}
          <Pressable
            onPress={() => router.push({ pathname: '/nueva-mision', params: { nino: nino.id } })}
            style={({ pressed }) => [styles.asignar, pressed && { backgroundColor: palette.verdeSuave }]}
            accessibilityRole="button"
            accessibilityLabel={`Asignar una misión a ${nino.nombre}`}
          >
            <Icono nombre="mas" color={palette.verdeOscuro} tamano={14} />
            <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Asignar misión a {nino.nombre}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/** Cada misión entra un poco después que la anterior (60 ms), subiendo 10 px y apareciendo. */
function AparecerEscalonado({
  indice,
  reducido,
  children,
}: {
  indice: number;
  reducido: boolean;
  children: ReactNode;
}) {
  const t = useRef(new Animated.Value(reducido ? 1 : 0)).current;

  useEffect(() => {
    if (reducido) {
      t.setValue(1);
      return;
    }
    Animated.timing(t, {
      toValue: 1,
      duration: 280,
      delay: 80 + indice * 60,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [t, indice, reducido]);

  return (
    <Animated.View
      style={{
        opacity: t,
        transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    backgroundColor: palette.blanco,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.borde,
    overflow: 'hidden',
    ...sombra,
  },
  // Abierto: borde verde para que se note cuál está desplegado (además de la flecha girada).
  contenedorAbierto: { borderColor: palette.verde, borderWidth: 2 },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    minHeight: touch.min + 24,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: palette.campo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: { flex: 1, gap: 2, alignItems: 'flex-start' },
  estadoPildora: {
    alignSelf: 'flex-start',
    marginTop: space.xs,
    paddingHorizontal: space.sm + 2,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  estado: {
    ...textTutor.etiqueta,
    marginTop: space.xs,
    paddingHorizontal: space.sm + 2,
    paddingVertical: 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  flecha: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.verdeClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  asignar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: palette.verdeOscuro,
    backgroundColor: palette.verdeClaro,
    paddingHorizontal: space.md,
  },
  cuerpo: {
    gap: space.sm + 2,
    paddingHorizontal: space.md,
    paddingBottom: space.md,
    paddingTop: space.md,
    backgroundColor: palette.fondo,
    borderTopWidth: 1,
    borderTopColor: palette.borde,
  },
});
