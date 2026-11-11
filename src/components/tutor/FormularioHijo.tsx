import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { TextField } from '@/components/ui/TextField';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { SelectorAvatar } from '@/components/ui/SelectorAvatar';
import { SelectorGustos } from '@/components/ui/SelectorGustos';
import { Icono } from '@/components/ui/Icono';
import { useAviso } from '@/components/ui/Aviso';
import { useFamilia } from '@/lib/familia';
import type { Nino } from '@/lib/datos';
import { anunciar } from '@/lib/anunciar';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { palette, radius, sombra, space, textTutor, touch } from '@/theme/tokens';
import { Boton } from '@/components/ui/Boton';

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
  nino,
}: {
  abierto: boolean;
  onCerrar: () => void;
  onSalida: () => void;
  /** Si viene, el formulario edita el perfil de este niño en vez de agregar uno nuevo. */
  nino?: Nino;
}) {
  const { enviar } = useFamilia();
  const aviso = useAviso();
  const reducido = useReducedMotion();
  const editando = !!nino;
  const [nombre, setNombre] = useState(nino?.nombre ?? '');
  const [edad, setEdad] = useState<number | null>(nino?.edad ?? null);
  const [avatar, setAvatar] = useState<string | null>(nino?.avatar ?? null);
  const [gustos, setGustos] = useState<string[]>(nino?.gustos ?? []);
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
    const datos = { nombre, edad: edad as number, avatar: avatar as string, gustos };
    if (nino) {
      enviar({ tipo: 'editarNino', ninoId: nino.id, datos });
      aviso(avatar as string, `Listo: guardamos el perfil de ${nombre.trim()}.`);
    } else {
      enviar({ tipo: 'agregarNino', nino: datos });
      aviso(avatar as string, `${nombre.trim()} ya es parte de la familia.`);
    }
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
            <Icono nombre={editando ? 'lapiz' : 'mas'} color={palette.blanco} tamano={14} />
          </View>
          <View style={{ flexShrink: 1 }}>
            <Text style={[textTutor.h3, { color: palette.tinta }]} accessibilityRole="header">
              {editando ? `Editar perfil de ${nino.nombre}` : 'Agregar hijo o hija'}
            </Text>
            <Text style={[textTutor.mini, { color: palette.gris }]}>
              {editando ? 'Sus misiones, minutos y nivel no cambian.' : 'Tendrá sus propias misiones, minutos y nivel.'}
            </Text>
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

        <SelectorGustos valor={gustos} onCambiar={setGustos} />

        {/* Mismo par de botones de la app: Cancelar (borde) y Agregar (relleno) */}
        <View style={styles.acciones}>
          <Boton
            texto="Cancelar"
            onPress={onCerrar}
            modo="tutor"
            variante="secundario"
            accessibilityLabel="Cancelar"
            style={styles.botonFlex}
          />
          <Boton
            texto={editando ? 'Guardar' : 'Agregar'}
            onPress={agregar}
            modo="tutor"
            icono="check"
            accessibilityLabel={editando ? 'Guardar los cambios' : 'Agregar a la familia'}
            style={styles.botonFlex}
          />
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
  botonFlex: { flexGrow: 1, flexBasis: 'auto' },
  botonBorde: { backgroundColor: palette.blanco },
  botonRelleno: { backgroundColor: palette.verdeOscuro },
});
