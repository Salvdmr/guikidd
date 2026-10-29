import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { TextField } from '@/components/ui/TextField';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { SelectorAvatar } from '@/components/ui/SelectorAvatar';
import { Icono } from '@/components/ui/Icono';
import { useAviso } from '@/components/ui/Aviso';
import { useFamilia } from '@/lib/familia';
import { anunciar } from '@/lib/anunciar';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { GUSTOS } from '@/lib/datos';
import { palette, radius, sombra, space, textTutor, touch } from '@/theme/tokens';

const EDADES = [6, 7, 8, 9, 10, 11, 12].map((n) => ({ valor: n, etiqueta: String(n) }));

type Errores = Partial<Record<'nombre' | 'edad' | 'avatar', string>>;

/**
 * Formulario desplegable para agregar un hijo o hija, dentro del Inicio del tutor (sin cambiar de pantalla).
 * Pide lo justo: nombre, edad y avatar (obligatorios) y lo que le gusta (opcional, para conocerlo
 * y elegir misiones que lo motiven). Etiquetas arriba de cada campo y errores junto al campo,
 * anunciados a VoiceOver (WCAG 1.3.1 y 3.3.1).
 *
 * Animación igual que el editor de misiones: entra bajando con un leve rebote y sale
 * desvaneciéndose antes de desmontarse (onSalida). Sin animación con "Reducir movimiento".
 */
export function FormularioHijo({
  abierto,
  onCerrar,
  onSalida,
}: {
  abierto: boolean;
  onCerrar: () => void;
  onSalida: () => void;
}) {
  const { enviar } = useFamilia();
  const aviso = useAviso();
  const reducido = useReducedMotion();
  const [nombre, setNombre] = useState('');
  const [edad, setEdad] = useState<number | null>(null);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [gustos, setGustos] = useState<string[]>([]);
  const [errores, setErrores] = useState<Errores>({});

  const visible = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  useEffect(() => {
    if (reducido) {
      visible.setValue(abierto ? 1 : 0);
      if (!abierto) onSalida();
      return;
    }
    const animacion = abierto
      ? Animated.spring(visible, { toValue: 1, friction: 8, tension: 70, useNativeDriver: true })
      : Animated.timing(visible, { toValue: 0, duration: 180, easing: Easing.in(Easing.quad), useNativeDriver: true });
    animacion.start(({ finished }) => {
      if (finished && !abierto) onSalida();
    });
    return () => animacion.stop();
    // onSalida cambia en cada render de la pantalla; solo importa el cambio de "abierto".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, reducido, visible]);

  const limpiar = (campo: keyof Errores) =>
    errores[campo] && setErrores((prev) => ({ ...prev, [campo]: undefined }));

  const alternarGusto = (g: string) =>
    setGustos((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));

  const agregar = () => {
    const e: Errores = {};
    if (nombre.trim().length < 2) e.nombre = 'Escribe su nombre.';
    if (edad === null) e.edad = 'Elige la edad.';
    if (avatar === null) e.avatar = 'Elige un avatar.';
    setErrores(e);
    const cantidad = Object.keys(e).length;
    if (cantidad > 0) {
      anunciar(cantidad === 1 ? 'Revisa 1 campo marcado.' : `Revisa ${cantidad} campos marcados.`);
      return;
    }
    enviar({ tipo: 'agregarNino', nino: { nombre, edad: edad as number, avatar: avatar as string, gustos } });
    aviso(avatar as string, `${nombre.trim()} ya es parte de la familia.`);
    onCerrar();
  };

  return (
    <Animated.View
      style={[
        styles.panel,
        {
          opacity: visible,
          transform: [
            { translateY: visible.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) },
            { scale: visible.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) },
          ],
        },
      ]}
    >
      <LinearGradient
        colors={[palette.verdeClaro, palette.blanco]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.25 }}
        style={styles.degradado}
      >
        <View style={styles.encabezado}>
          <View style={styles.insignia} accessible={false}>
            <Icono nombre="mas" color={palette.blanco} tamano={14} />
          </View>
          <View style={{ flexShrink: 1 }}>
            <Text style={[textTutor.h3, { color: palette.tinta }]} accessibilityRole="header">
              Agregar hijo o hija
            </Text>
            <Text style={[textTutor.mini, { color: palette.gris }]}>Tendrá sus propias misiones, minutos y nivel.</Text>
          </View>
        </View>

        <TextField
          etiqueta="Su nombre"
          obligatorio
          value={nombre}
          onChangeText={(t) => {
            setNombre(t);
            limpiar('nombre');
          }}
          error={errores.nombre}
          returnKeyType="done"
          placeholder="Ej.: Sofía"
          maxLength={20}
        />

        <OptionGroup
          etiqueta="Su edad"
          obligatorio
          opciones={EDADES}
          valor={edad}
          onCambiar={(v) => {
            setEdad(v);
            limpiar('edad');
          }}
          error={errores.edad}
        />

        <SelectorAvatar
          valor={avatar}
          onCambiar={(a) => {
            setAvatar(a);
            limpiar('avatar');
          }}
          error={errores.avatar}
        />

        {/* Gustos: selección múltiple y opcional. El elegido lleva ✓ y relleno (no solo color). */}
        <View style={{ gap: space.xs + 2 }}>
          <Text style={[textTutor.etiqueta, { color: palette.tinta }]}>
            ¿Qué le gusta? <Text style={{ color: palette.gris }}>(opcional)</Text>
          </Text>
          <Text style={[textTutor.mini, { color: palette.gris }]}>Te ayuda a elegir misiones que lo motiven.</Text>
          <View style={styles.gustos} accessibilityLabel="Lo que le gusta">
            {GUSTOS.map((g) => {
              const elegido = gustos.includes(g);
              return (
                <Pressable
                  key={g}
                  onPress={() => alternarGusto(g)}
                  style={({ pressed }) => [styles.gusto, elegido && styles.gustoElegido, pressed && { opacity: 0.85 }]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: elegido }}
                  accessibilityLabel={g}
                >
                  {elegido && <Icono nombre="check" color={palette.blanco} tamano={12} />}
                  <Text style={[textTutor.etiqueta, { color: elegido ? palette.blanco : palette.tinta }]}>{g}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Mismo par de botones de la app: Cancelar (borde) y Agregar (relleno) */}
        <View style={styles.acciones}>
          <Pressable
            onPress={onCerrar}
            style={({ pressed }) => [styles.boton, styles.botonBorde, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel="Cancelar"
          >
            <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Cancelar</Text>
          </Pressable>
          <Pressable
            onPress={agregar}
            style={({ pressed }) => [styles.boton, styles.botonRelleno, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel="Agregar a la familia"
          >
            <Icono nombre="check" color={palette.blanco} tamano={13} />
            <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Agregar</Text>
          </Pressable>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: {
    ...sombra,
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    borderRadius: radius.md,
    backgroundColor: palette.blanco,
  },
  degradado: {
    gap: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.verdeSuave,
    padding: space.md,
    overflow: 'hidden',
  },
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  insignia: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: palette.verdeOscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gustos: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  gusto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    minHeight: touch.min,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    backgroundColor: palette.blanco,
  },
  gustoElegido: { backgroundColor: palette.verdeOscuro, borderColor: palette.verdeOscuro },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  boton: {
    flexGrow: 1,
    flexBasis: 'auto',
    minHeight: touch.min,
    borderRadius: radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderWidth: 2,
    borderColor: palette.verdeOscuro,
  },
  botonBorde: { backgroundColor: palette.blanco },
  botonRelleno: { backgroundColor: palette.verdeOscuro },
});
