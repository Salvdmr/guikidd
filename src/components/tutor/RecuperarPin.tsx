import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ventana } from '@/components/ui/Ventana';
import { TextField } from '@/components/ui/TextField';
import { Boton } from '@/components/ui/Boton';
import { Icono } from '@/components/ui/Icono';
import { useFamilia } from '@/lib/familia';
import { esPinValido, guardarPin, PIN_EJEMPLO } from '@/lib/pin';
import { hayRecuperacion, verificarRecuperacion } from '@/lib/recuperacion';
import { useRestablecerEjemplo } from '@/lib/restablecer';
import { anunciar } from '@/lib/anunciar';
import { palette, radius, space, textTutor, touch } from '@/theme/tokens';

type Paso = 'cargando' | 'verificar' | 'nuevo' | 'sinCuenta';

/** Campos del PIN: 4 números, sin que iOS ofrezca crear o guardar una contraseña. */
const CAMPO_PIN = { textContentType: 'oneTimeCode', autoComplete: 'off', autoCorrect: false } as const;

/**
 * "¿Olvidaste tu PIN?" (pantalla del PIN).
 *  - Si la familia se creó con correo y contraseña: los pide y deja crear un PIN nuevo.
 *  - Si no (datos de ejemplo o familia antigua): explica que solo se puede volver a los datos de
 *    ejemplo, con lo que se borra el progreso, y pide confirmarlo.
 * Al crear el PIN nuevo, llama a onRecuperado (el adulto ya demostró que es él: entra directo).
 */
export function RecuperarPin({ visible, onCerrar, onRecuperado }: { visible: boolean; onCerrar: () => void; onRecuperado: () => void }) {
  const { esEjemplo } = useFamilia();
  const restablecer = useRestablecerEjemplo();
  const [paso, setPaso] = useState<Paso>('cargando');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [error, setError] = useState<string>();
  const [errorPin, setErrorPin] = useState<{ pin?: string; pin2?: string }>({});
  const [revisando, setRevisando] = useState(false);

  // Cada vez que se abre, parte de cero y revisa si hay correo y contraseña guardados.
  useEffect(() => {
    if (!visible) return;
    setCorreo('');
    setContrasena('');
    setPin('');
    setPin2('');
    setError(undefined);
    setErrorPin({});
    setPaso('cargando');
    hayRecuperacion().then((hay) => setPaso(hay ? 'verificar' : 'sinCuenta'));
  }, [visible]);

  const verificar = async () => {
    setRevisando(true);
    const ok = await verificarRecuperacion(correo, contrasena);
    setRevisando(false);
    if (!ok) {
      const m = 'El correo o la contraseña no son los del registro.';
      setError(m);
      anunciar(m);
      return;
    }
    setError(undefined);
    setPaso('nuevo');
    anunciar('Listo. Ahora crea tu PIN nuevo.');
  };

  const guardar = async () => {
    const e: { pin?: string; pin2?: string } = {};
    if (!esPinValido(pin)) e.pin = 'El PIN son 4 números.';
    else if (pin2 !== pin) e.pin2 = 'Los dos PIN no son iguales.';
    setErrorPin(e);
    if (e.pin || e.pin2) {
      anunciar((e.pin ?? e.pin2)!);
      return;
    }
    await guardarPin(pin);
    anunciar('Tu PIN cambió. Entraste al Modo Tutor.');
    onRecuperado();
  };

  const volverAEjemplo = () => {
    restablecer();
    anunciar(`Volviste a los datos de ejemplo. El PIN es ${PIN_EJEMPLO}.`);
    onCerrar();
  };

  return (
    <Ventana visible={visible} onCerrar={onCerrar}>
      <View style={styles.contenido}>
        <Text style={[textTutor.h2, { color: palette.tinta }]} accessibilityRole="header">
          {paso === 'nuevo' ? 'Crea tu PIN nuevo' : '¿Olvidaste tu PIN?'}
        </Text>

        {paso === 'verificar' && (
          <>
            <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
              Escribe el correo y la contraseña que usaste al crear tu perfil familiar.
            </Text>
            <TextField
              etiqueta="Tu correo"
              value={correo}
              onChangeText={(t) => {
                setCorreo(t);
                setError(undefined);
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
            />
            <TextField
              etiqueta="Contraseña"
              esContrasena
              value={contrasena}
              onChangeText={(t) => {
                setContrasena(t);
                setError(undefined);
              }}
              error={error}
              autoCapitalize="none"
              autoComplete="current-password"
              textContentType="password"
              onSubmitEditing={verificar}
            />
            <View style={styles.acciones}>
              <Boton texto="Cancelar" onPress={onCerrar} modo="tutor" variante="secundario" style={styles.par} />
              <Boton
                texto="Continuar"
                onPress={verificar}
                modo="tutor"
                cargando={revisando}
                disabled={!correo.trim() || !contrasena}
                style={styles.par}
              />
            </View>
          </>
        )}

        {paso === 'nuevo' && (
          <>
            <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>4 números que solo tú sabrás.</Text>
            <TextField
              etiqueta="PIN nuevo"
              esContrasena
              value={pin}
              onChangeText={(t) => {
                setPin(t.replace(/\D/g, ''));
                setErrorPin((p) => ({ ...p, pin: undefined }));
              }}
              error={errorPin.pin}
              keyboardType="number-pad"
              maxLength={4}
              {...CAMPO_PIN}
            />
            <TextField
              etiqueta="Repite el PIN nuevo"
              esContrasena
              value={pin2}
              onChangeText={(t) => {
                setPin2(t.replace(/\D/g, ''));
                setErrorPin((p) => ({ ...p, pin2: undefined }));
              }}
              error={errorPin.pin2}
              keyboardType="number-pad"
              maxLength={4}
              {...CAMPO_PIN}
            />
            <Boton texto="Guardar y entrar" onPress={guardar} modo="tutor" icono="candado" />
          </>
        )}

        {paso === 'sinCuenta' && (
          <>
            <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
              {esEjemplo
                ? `Estás usando los datos de ejemplo. Puedes volver a empezar con ellos: el PIN vuelve a ser ${PIN_EJEMPLO}.`
                : `Tu familia se creó sin correo ni contraseña, así que no hay cómo comprobar que eres tú. Lo único posible es volver a los datos de ejemplo (el PIN vuelve a ser ${PIN_EJEMPLO}).`}
            </Text>
            <View style={styles.advertencia}>
              <Icono nombre="espera" color={palette.ambarOscuro} tamano={14} />
              <Text style={[textTutor.etiqueta, { color: palette.ambarTexto, flex: 1 }]}>
                Se borra lo guardado en este teléfono: misiones, minutos ganados y perfiles. No se puede deshacer.
              </Text>
            </View>
            <View style={styles.acciones}>
              <Boton texto="Cancelar" onPress={onCerrar} modo="tutor" variante="secundario" style={styles.par} />
              <Pressable
                onPress={volverAEjemplo}
                style={({ pressed }) => [styles.par, styles.peligro, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
                accessibilityLabel="Sí, volver a los datos de ejemplo"
              >
                <Icono nombre="deshacer" color={palette.blanco} tamano={13} />
                <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Volver al ejemplo</Text>
              </Pressable>
            </View>
          </>
        )}
      </View>
    </Ventana>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.md },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs },
  par: { flexGrow: 1, flexBasis: 'auto' },
  peligro: {
    minHeight: touch.min,
    borderRadius: radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    backgroundColor: palette.coralOscuro,
  },
  advertencia: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.sm,
    backgroundColor: palette.ambarClaro,
  },
});
