import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { TextInputInstance } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { Button } from '@/components/ui/Button';
import { Familia } from '@/components/brand/Familia';
import { breakpoints, colors, radius, space, text, touch } from '@/theme/tokens';

const EDADES = [6, 7, 8, 9, 10, 11, 12].map((n) => ({ valor: n, etiqueta: String(n) }));

type Errores = Partial<Record<'nombre' | 'correo' | 'hijo' | 'edad' | 'contrasena', string>>;

/** Pantalla "Crea tu perfil familiar" (registro del tutor y su primer hijo/a). */
export default function Registro() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const ancha = width >= breakpoints.ancho;

  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [hijo, setHijo] = useState('');
  const [edad, setEdad] = useState<number | null>(null);
  const [contrasena, setContrasena] = useState('');
  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState(false);

  const refCorreo = useRef<TextInputInstance>(null);
  const refHijo = useRef<TextInputInstance>(null);
  const refContrasena = useRef<TextInputInstance>(null);

  const validar = (): Errores => {
    const e: Errores = {};
    if (nombre.trim().length < 2) e.nombre = 'Escribe tu nombre.';
    if (!/^\S+@\S+\.\S+$/.test(correo.trim()))
      e.correo = 'Escribe un correo válido, por ejemplo nombre@correo.cl.';
    if (hijo.trim().length < 2) e.hijo = 'Escribe el nombre de tu hijo o hija.';
    if (edad === null) e.edad = 'Elige la edad.';
    if (contrasena.length < 8) e.contrasena = 'Usa al menos 8 caracteres.';
    return e;
  };

  const crearPerfil = () => {
    const e = validar();
    setErrores(e);
    if (Object.keys(e).length > 0) return;

    // Fase 3: aquí se creará la cuenta en Supabase. Por ahora simulamos una espera corta.
    setEnviando(true);
    setTimeout(() => {
      setEnviando(false);
      router.replace({ pathname: '/tutor', params: { nombre: nombre.trim(), hijo: hijo.trim() } });
    }, 600);
  };

  const limpiar = (campo: keyof Errores) =>
    errores[campo] && setErrores((prev) => ({ ...prev, [campo]: undefined }));

  return (
    <Screen scroll contenidoStyle={{ paddingHorizontal: 0 }}>
      <View style={[styles.cuerpo, ancha && styles.cuerpoAncho]}>
        <View style={[styles.ilustracion, ancha && styles.ilustracionAncha]}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Volver"
            style={styles.volver}
            hitSlop={8}
          >
            <Svg width={24} height={24} viewBox="0 0 24 24" accessible={false}>
              <Path
                d="M15 5l-7 7 7 7"
                stroke={colors.texto}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </Svg>
          </Pressable>
          <Familia ancho={ancha ? Math.min(460, width * 0.4) : Math.min(220, width * 0.55)} />
        </View>

        <View style={[styles.tarjeta, ancha && styles.tarjetaAncha]}>
          <Text style={[text.display, styles.titulo]} accessibilityRole="header">
            Crea tu perfil familiar
          </Text>

          <TextField
            etiqueta="Tu nombre"
            obligatorio
            value={nombre}
            onChangeText={(t) => {
              setNombre(t);
              limpiar('nombre');
            }}
            error={errores.nombre}
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            onSubmitEditing={() => refCorreo.current?.focus()}
            placeholder="Bárbara Román"
          />
          <TextField
            ref={refCorreo}
            etiqueta="Tu correo"
            obligatorio
            ayuda="Lo usarás para entrar y recuperar tu contraseña."
            value={correo}
            onChangeText={(t) => {
              setCorreo(t);
              limpiar('correo');
            }}
            error={errores.correo}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => refHijo.current?.focus()}
            placeholder="nombre@correo.cl"
          />
          <TextField
            ref={refHijo}
            etiqueta="Nombre de tu hijo o hija"
            obligatorio
            ayuda="Después podrás agregar más hijos o hijas."
            value={hijo}
            onChangeText={(t) => {
              setHijo(t);
              limpiar('hijo');
            }}
            error={errores.hijo}
            returnKeyType="next"
            placeholder="Mateo"
          />
          <OptionGroup
            etiqueta="Edad"
            obligatorio
            opciones={EDADES}
            valor={edad}
            onCambiar={(v) => {
              setEdad(v);
              limpiar('edad');
            }}
            error={errores.edad}
          />
          <TextField
            ref={refContrasena}
            etiqueta="Contraseña"
            obligatorio
            esContrasena
            ayuda="Mínimo 8 caracteres."
            value={contrasena}
            onChangeText={(t) => {
              setContrasena(t);
              limpiar('contrasena');
            }}
            error={errores.contrasena}
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={crearPerfil}
          />

          <Button
            titulo="Crear perfil"
            onPress={crearPerfil}
            cargando={enviando}
            ayudaAccesible="Crea la cuenta familiar y abre el panel del tutor"
            style={{ marginTop: space.md }}
          />
          <Text style={[text.ayuda, styles.legal]}>
            Tus datos y los de tu familia se protegen según la Ley 19.628 y la Ley 21.719.
          </Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cuerpo: { flex: 1 },
  cuerpoAncho: { flexDirection: 'row', alignItems: 'stretch' },
  ilustracion: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: space.md,
    paddingHorizontal: space.lg,
  },
  ilustracionAncha: { flex: 1, justifyContent: 'center' },
  volver: {
    alignSelf: 'flex-start',
    width: touch.min,
    height: touch.min,
    borderRadius: radius.pill,
    backgroundColor: colors.superficie,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  tarjeta: {
    flex: 1,
    backgroundColor: colors.superficie,
    borderTopLeftRadius: radius.lg + 8,
    borderTopRightRadius: radius.lg + 8,
    paddingHorizontal: space.xl,
    paddingTop: space.xxl,
    paddingBottom: space.xxxl,
    gap: space.lg,
  },
  tarjetaAncha: {
    borderRadius: radius.lg + 8,
    margin: space.xl,
    maxWidth: 560,
  },
  titulo: { color: colors.texto, marginBottom: space.sm },
  legal: { color: colors.textoAyuda, textAlign: 'center' },
});
