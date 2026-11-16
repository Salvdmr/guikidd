import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ScrollViewInstance, TextInputInstance } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { Icono } from '@/components/ui/Icono';
import { Personajes } from '@/components/brand/Personajes';
import { EncabezadoTutor, SeccionTutor } from '@/components/tutor/Comunes';
import { SelectorAvatar } from '@/components/ui/SelectorAvatar';
import { SelectorGustos } from '@/components/ui/SelectorGustos';
import { useFamilia } from '@/lib/familia';
import { borrarFoto } from '@/lib/fotoNino';
import { esPinValido, guardarPin } from '@/lib/pin';
import { guardarRecuperacion } from '@/lib/recuperacion';
import { useSesionTutor } from '@/lib/sesionTutor';
import { anunciar } from '@/lib/anunciar';
import { palette, radius, space, textTutor, touch } from '@/theme/tokens';

const EDADES = [6, 7, 8, 9, 10, 11, 12].map((n) => ({ valor: n, etiqueta: String(n) }));

type Errores = Partial<Record<'nombre' | 'correo' | 'hijo' | 'edad' | 'avatar' | 'contrasena' | 'pin' | 'pin2', string>>;

/**
 * Pantalla "Crea tu perfil familiar" (registro del tutor y su primer hijo/a).
 * Mismo estilo que el Modo Tutor: encabezado sutil y dos secciones numeradas, como en Configurar.
 * Accesibilidad: etiqueta visible arriba de cada campo, errores junto al campo y anunciados,
 * autocompletado y gestor de contraseñas (WCAG 1.3.1, 3.3.1, 3.3.3, 3.3.8).
 */
export default function Registro() {
  const router = useRouter();
  const { esEjemplo, tutor, ninos, enviar } = useFamilia();
  const { desbloquear } = useSesionTutor();

  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [hijo, setHijo] = useState('');
  const [edad, setEdad] = useState<number | null>(null);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [gustos, setGustos] = useState<string[]>([]);
  const [contrasena, setContrasena] = useState('');
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState(false);

  // Al salir sin terminar se vacían la contraseña y el PIN: así iOS no ofrece guardar una
  // contraseña de una cuenta que no se creó (y no quedan a la vista si alguien vuelve).
  useFocusEffect(
    useCallback(
      () => () => {
        setContrasena('');
        setPin('');
        setPin2('');
      },
      [],
    ),
  );

  const refNombre = useRef<TextInputInstance>(null);
  const refCorreo = useRef<TextInputInstance>(null);
  const refContrasena = useRef<TextInputInstance>(null);
  const refHijo = useRef<TextInputInstance>(null);
  const refPin = useRef<TextInputInstance>(null);
  const refPin2 = useRef<TextInputInstance>(null);
  const refScroll = useRef<ScrollViewInstance>(null);
  // Dónde empieza cada sección (1, 2, 3), para llevar la pantalla hasta el primer error.
  const posiciones = useRef<Record<number, number>>({});

  /** Lleva la pantalla a la sección del primer error y, si es un campo de texto, pone el foco en él (WCAG 3.3.1). */
  const irAlPrimerError = (e: Errores) => {
    const orden: { campo: keyof Errores; seccion: number; ref?: { current: TextInputInstance | null } }[] = [
      { campo: 'nombre', seccion: 1, ref: refNombre },
      { campo: 'correo', seccion: 1, ref: refCorreo },
      { campo: 'contrasena', seccion: 1, ref: refContrasena },
      { campo: 'hijo', seccion: 2, ref: refHijo },
      { campo: 'edad', seccion: 2 },
      { campo: 'avatar', seccion: 2 },
      { campo: 'pin', seccion: 3, ref: refPin },
      { campo: 'pin2', seccion: 3, ref: refPin2 },
    ];
    const primero = orden.find((o) => e[o.campo]);
    if (!primero) return;
    refScroll.current?.scrollTo({ y: Math.max(0, (posiciones.current[primero.seccion] ?? 0) - space.xxl), animated: true });
    // El foco va después del desplazamiento, para que el teclado no lo interrumpa.
    if (primero.ref) setTimeout(() => primero.ref?.current?.focus(), 350);
  };

  const validar = (): Errores => {
    const e: Errores = {};
    if (nombre.trim().length < 2) e.nombre = 'Escribe tu nombre.';
    if (!/^\S+@\S+\.\S+$/.test(correo.trim()))
      e.correo = 'Escribe un correo válido, por ejemplo nombre@correo.cl.';
    if (contrasena.length < 8) e.contrasena = 'Usa al menos 8 caracteres.';
    if (hijo.trim().length < 2) e.hijo = 'Escribe el nombre de tu hijo o hija.';
    if (edad === null) e.edad = 'Elige la edad.';
    if (avatar === null) e.avatar = 'Elige un avatar.';
    if (!esPinValido(pin)) e.pin = 'El PIN son 4 números, por ejemplo 2580.';
    else if (pin2 !== pin) e.pin2 = 'Los dos PIN no son iguales. Escríbelo de nuevo.';
    return e;
  };

  // Secciones listas: su número se vuelve un check verde (mismo código que en Nueva misión).
  const listas = {
    datos: nombre.trim().length >= 2 && /^\S+@\S+\.\S+$/.test(correo.trim()) && contrasena.length >= 8,
    hijo: hijo.trim().length >= 2 && edad !== null && avatar !== null,
    pin: esPinValido(pin) && pin2 === pin,
  };

  const crearPerfil = async () => {
    const e = validar();
    setErrores(e);
    const cantidad = Object.keys(e).length;
    if (cantidad > 0) {
      // Resumen para VoiceOver; el detalle de cada error está junto a su campo (WCAG 3.3.1).
      anunciar(cantidad === 1 ? 'Revisa 1 campo marcado.' : `Revisa ${cantidad} campos marcados.`);
      irAlPrimerError(e);
      return;
    }

    // Crea la familia en este teléfono (reemplaza los datos de ejemplo) y guarda el PIN cifrado.
    // El correo y la contraseña quedan (cifrados) para recuperar el PIN en este teléfono.
    // Fase 3: aquí también se creará la cuenta en Supabase con el correo y la contraseña.
    setEnviando(true);
    try {
      await guardarPin(pin);
      await guardarRecuperacion(correo, contrasena);
      // La familia real reemplaza a la de ejemplo: sus fotos no se quedan en el teléfono.
      Object.values(ninos).forEach((n) => n.foto && borrarFoto(n.foto));
      if (tutor.foto) borrarFoto(tutor.foto);
      enviar({ tipo: 'crearFamilia', tutorNombre: nombre, nino: { nombre: hijo, edad: edad as number, avatar: avatar as string, gustos } });
      // Quien acaba de crear el PIN es el adulto: entra al Modo Tutor sin volver a escribirlo.
      desbloquear();
      anunciar(`¡Listo, ${nombre.trim()}! Tu familia quedó creada.`);
      router.replace('/tutor');
    } catch {
      anunciar('No pudimos guardar tu PIN. Inténtalo de nuevo.');
      setErrores({ pin: 'No pudimos guardar tu PIN. Inténtalo de nuevo.' });
    } finally {
      setEnviando(false);
    }
  };

  const limpiar = (campo: keyof Errores) =>
    errores[campo] && setErrores((prev) => ({ ...prev, [campo]: undefined }));

  return (
    <Screen scroll scrollRef={refScroll} contenidoStyle={styles.contenido}>
      <EncabezadoTutor
        titulo="Crea tu perfil familiar"
        bajada={
          esEjemplo
            ? 'Con esto empiezas a usar Guikidd en casa.'
            : 'Ya hay una familia en este teléfono: crear otra la reemplaza.'
        }
        volver={{ texto: 'Inicio', onPress: () => router.back() }}
        mostrarModoNino={false}
      />
      <View style={{ alignItems: 'center' }}>
        <Personajes ancho={150} />
      </View>

      {/* 1. Datos del adulto */}
      <View onLayout={(e) => (posiciones.current[1] = e.nativeEvent.layout.y)}>
      <SeccionTutor numero={1} titulo="Tus datos" bajada="Con ellos recuperas tu PIN si lo olvidas." completa={listas.datos}>
        <TextField
          ref={refNombre}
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
          placeholder="Ej.: Ana Pérez"
        />
        <TextField
          ref={refCorreo}
          etiqueta="Tu correo"
          obligatorio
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
          onSubmitEditing={() => refContrasena.current?.focus()}
          placeholder="nombre@correo.cl"
        />
        <TextField
          ref={refContrasena}
          etiqueta="Contraseña"
          obligatorio
          esContrasena
          ayuda="Mínimo 8 caracteres. Te la pediremos solo si olvidas tu PIN."
          value={contrasena}
          onChangeText={(t) => {
            setContrasena(t);
            limpiar('contrasena');
          }}
          error={errores.contrasena}
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="next"
          onSubmitEditing={() => refHijo.current?.focus()}
        />
      </SeccionTutor>
      </View>

      {/* 2. Primer hijo o hija */}
      <View onLayout={(e) => (posiciones.current[2] = e.nativeEvent.layout.y)}>
      <SeccionTutor numero={2} titulo="Tu primer hijo o hija" bajada="Después podrás agregar más." completa={listas.hijo}>
        <TextField
          ref={refHijo}
          etiqueta="Su nombre"
          obligatorio
          value={hijo}
          onChangeText={(t) => {
            setHijo(t);
            limpiar('hijo');
          }}
          error={errores.hijo}
          returnKeyType="done"
          placeholder="Ej.: Mateo"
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
      </SeccionTutor>
      </View>

      {/* 3. PIN del Modo Tutor: para que solo el adulto pueda aprobar misiones y cambiar ajustes */}
      <View onLayout={(e) => (posiciones.current[3] = e.nativeEvent.layout.y)}>
      <SeccionTutor
        numero={3}
        completa={listas.pin}
        titulo="PIN del Modo Tutor"
        bajada="4 números que solo tú sabrás. Se pide para entrar al Modo Tutor."
      >
        <TextField
          ref={refPin}
          etiqueta="Crea tu PIN"
          obligatorio
          esContrasena
          value={pin}
          onChangeText={(t) => {
            setPin(t.replace(/\D/g, '').slice(0, 4));
            limpiar('pin');
          }}
          error={errores.pin}
          keyboardType="number-pad"
          maxLength={4}
          textContentType="none"
          autoComplete="off"
          returnKeyType="next"
          onSubmitEditing={() => refPin2.current?.focus()}
          placeholder="4 números"
        />
        <TextField
          ref={refPin2}
          etiqueta="Repite tu PIN"
          obligatorio
          esContrasena
          value={pin2}
          onChangeText={(t) => {
            setPin2(t.replace(/\D/g, '').slice(0, 4));
            limpiar('pin2');
          }}
          error={errores.pin2}
          keyboardType="number-pad"
          maxLength={4}
          textContentType="none"
          autoComplete="off"
          returnKeyType="done"
          onSubmitEditing={crearPerfil}
          placeholder="4 números"
        />
      </SeccionTutor>
      </View>

      <Pressable
        onPress={crearPerfil}
        disabled={enviando}
        style={({ pressed }) => [styles.boton, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
        accessibilityLabel="Crear perfil"
        accessibilityHint="Crea la cuenta familiar y abre el panel del tutor"
        accessibilityState={{ busy: enviando }}
      >
        {enviando ? (
          <ActivityIndicator color={palette.blanco} />
        ) : (
          <>
            <Icono nombre="check" color={palette.blanco} tamano={16} />
            <Text style={[textTutor.boton, { color: palette.blanco }]}>Crear perfil</Text>
          </>
        )}
      </Pressable>

      <Text style={[textTutor.mini, styles.legal]}>
        Tus datos y los de tu familia se protegen según la Ley 19.628 y la Ley 21.719.
      </Text>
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
    borderRadius: radius.pill,
    backgroundColor: palette.verdeOscuro,
    paddingHorizontal: space.lg,
  },
  legal: { color: palette.gris, textAlign: 'center' },
});
