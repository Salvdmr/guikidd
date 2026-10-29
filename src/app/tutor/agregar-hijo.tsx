import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { SelectorAvatar } from '@/components/ui/SelectorAvatar';
import { Icono } from '@/components/ui/Icono';
import { useAviso } from '@/components/ui/Aviso';
import { EncabezadoTutor, IndicadorModoTutor, SeccionTutor } from '@/components/tutor/Comunes';
import { useFamilia } from '@/lib/familia';
import { anunciar } from '@/lib/anunciar';
import { palette, radius, space, textTutor, touch } from '@/theme/tokens';

const EDADES = [6, 7, 8, 9, 10, 11, 12].map((n) => ({ valor: n, etiqueta: String(n) }));

type Errores = Partial<Record<'nombre' | 'edad' | 'avatar', string>>;

/**
 * Agregar un hijo o hija a la familia (Modo Tutor). Mismos campos que el registro:
 * nombre, edad y avatar (con el avatar el niño se reconoce al entrar, sin contraseña).
 */
export default function AgregarHijo() {
  const router = useRouter();
  const aviso = useAviso();
  const { enviar } = useFamilia();
  const [nombre, setNombre] = useState('');
  const [edad, setEdad] = useState<number | null>(null);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [errores, setErrores] = useState<Errores>({});

  // Al volver a esta pantalla, el formulario parte limpio.
  useFocusEffect(
    useCallback(() => {
      setNombre('');
      setEdad(null);
      setAvatar(null);
      setErrores({});
    }, []),
  );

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
    enviar({ tipo: 'agregarNino', nino: { nombre, edad: edad as number, avatar: avatar as string } });
    aviso(avatar as string, `${nombre.trim()} ya es parte de la familia.`);
    router.navigate('/tutor');
  };

  const limpiar = (campo: keyof Errores) =>
    errores[campo] && setErrores((prev) => ({ ...prev, [campo]: undefined }));

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoTutor />

      <EncabezadoTutor
        titulo="Agregar hijo o hija"
        bajada="Tendrá sus propias misiones, minutos y nivel."
        volver={{ texto: 'Misiones', onPress: () => router.navigate('/tutor') }}
      />

      <SeccionTutor numero={1} titulo="Sus datos">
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
      </SeccionTutor>

      <Pressable
        onPress={agregar}
        style={({ pressed }) => [styles.boton, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
        accessibilityLabel="Agregar a la familia"
      >
        <Icono nombre="mas" color={palette.blanco} tamano={16} />
        <Text style={[textTutor.boton, { color: palette.blanco }]}>Agregar a la familia</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min + 8,
    borderRadius: radius.md,
    backgroundColor: palette.verdeOscuro,
    paddingHorizontal: space.lg,
  },
});
