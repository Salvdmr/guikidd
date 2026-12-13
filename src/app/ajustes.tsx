import { ReactNode, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Icono, NombreIcono } from '@/components/ui/Icono';
import { TextField } from '@/components/ui/TextField';
import { Ventana } from '@/components/ui/Ventana';
import { Boton } from '@/components/ui/Boton';
import { useAviso } from '@/components/ui/Aviso';
import { ContadorCompacto, EncabezadoTutor, IndicadorModoTutor } from '@/components/tutor/Comunes';
import { PREMIO_POR_DEFECTO, useFamilia } from '@/lib/familia';
import { esPinValido, guardarPin, PIN_EJEMPLO, usePinDeEjemplo, verificarPin } from '@/lib/pin';
import { useRestablecerEjemplo } from '@/lib/restablecer';
import { useSesionTutor } from '@/lib/sesionTutor';
import { anunciar } from '@/lib/anunciar';
import { palette, radius, space, textTutor, touch } from '@/theme/tokens';
import { VozAudioguia } from '@/components/tutor/VozAudioguia';

/**
 * Campos del PIN: 4 números, sin autocompletar. "oneTimeCode" evita que iOS ofrezca crear o
 * guardar una contraseña (el PIN no es una contraseña de una cuenta en línea).
 */
const CAMPO_PIN = { textContentType: 'oneTimeCode', autoComplete: 'off', autoCorrect: false } as const;

const limitarPremio = (n: number) => Math.max(5, Math.min(90, n));

type ErroresPin = Partial<Record<'actual' | 'nuevo' | 'repetir', string>>;

/**
 * Ajustes del tutor (se abre desde el engranaje de su Inicio):
 *  - Tu nombre (el que ven los niños: "Pedir ayuda a Ana").
 *  - Cambiar el PIN: pide el actual, el nuevo y repetirlo.
 *  - Premio con que parten las misiones nuevas (cada misión se puede ajustar al crearla).
 *  - Restablecer los datos de ejemplo (con confirmación, no se puede deshacer).
 *  - Salir del Modo Tutor: vuelve al Inicio y bloquea; para volver se pide el PIN.
 * Etiquetas arriba de cada campo y errores junto al campo, anunciados (WCAG 1.3.1, 3.3.1).
 */
export default function Ajustes() {
  const router = useRouter();
  const aviso = useAviso();
  const { tutor, enviar } = useFamilia();
  const restablecerEjemplo = useRestablecerEjemplo();
  const pinDeEjemplo = usePinDeEjemplo();
  const { desbloqueado, bloquear } = useSesionTutor();

  const [nombre, setNombre] = useState(tutor.nombre);
  const [errorNombre, setErrorNombre] = useState<string>();

  const [pinActual, setPinActual] = useState('');
  const [pinNuevo, setPinNuevo] = useState('');
  const [pinRepetir, setPinRepetir] = useState('');
  const [erroresPin, setErroresPin] = useState<ErroresPin>({});
  const [guardandoPin, setGuardandoPin] = useState(false);

  const [confirmarRestablecer, setConfirmarRestablecer] = useState(false);

  if (!desbloqueado) return <Redirect href="/pin" />;

  const premio = tutor.premioPorDefecto ?? PREMIO_POR_DEFECTO;
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/tutor'));

  const guardarNombre = () => {
    if (nombre.trim().length < 2) {
      setErrorNombre('Escribe tu nombre.');
      anunciar('Escribe tu nombre.');
      return;
    }
    enviar({ tipo: 'cambiarNombreTutor', nombre });
    aviso('✅', `Listo: tus hijos te verán como ${nombre.trim()}.`);
  };

  const cambiarPin = async () => {
    const e: ErroresPin = {};
    if (!esPinValido(pinActual)) e.actual = 'Escribe tu PIN actual (4 números).';
    if (!esPinValido(pinNuevo)) e.nuevo = 'El PIN nuevo debe tener 4 números.';
    else if (pinNuevo === pinActual) e.nuevo = 'Elige un PIN distinto al actual.';
    if (!e.nuevo && pinRepetir !== pinNuevo) e.repetir = 'No coincide con el PIN nuevo.';
    if (!e.actual) {
      setGuardandoPin(true);
      const ok = await verificarPin(pinActual);
      setGuardandoPin(false);
      if (!ok) e.actual = 'Ese no es tu PIN actual.';
    }
    setErroresPin(e);
    const cantidad = Object.keys(e).length;
    if (cantidad > 0) {
      anunciar(cantidad === 1 ? Object.values(e)[0]! : `Revisa ${cantidad} campos marcados.`);
      return;
    }
    await guardarPin(pinNuevo);
    setPinActual('');
    setPinNuevo('');
    setPinRepetir('');
    aviso('🔒', 'Listo: tu PIN cambió. Úsalo la próxima vez que entres.');
  };

  const restablecer = () => {
    restablecerEjemplo();
    setConfirmarRestablecer(false);
    setNombre('Ana');
    aviso('↩️', 'Listo: volviste a los datos de ejemplo.');
  };

  const salir = () => {
    bloquear();
    anunciar('Saliste del Modo Tutor.');
    router.replace('/');
  };

  return (
    <Screen scroll contenidoStyle={styles.contenido}>
      <IndicadorModoTutor />

      <EncabezadoTutor
        titulo="Ajustes"
        bajada="Tu cuenta, tu PIN y cómo parten las misiones nuevas."
        volver={{ texto: 'Inicio', onPress: volver }}
        mostrarModoNino={false}
      />

      <Seccion icono="perfil" titulo="Tu nombre" bajada="Así te ven tus hijos, por ejemplo en «Pedir ayuda».">
        <TextField
          etiqueta="Nombre"
          obligatorio
          value={nombre}
          onChangeText={(t) => {
            setNombre(t);
            setErrorNombre(undefined);
          }}
          error={errorNombre}
          maxLength={20}
          returnKeyType="done"
          onSubmitEditing={guardarNombre}
        />
        <Boton
          texto="Guardar nombre"
          onPress={guardarNombre}
          modo="tutor"
          variante="secundario"
          icono="check"
          disabled={nombre.trim() === tutor.nombre}
        />
      </Seccion>

      <Seccion icono="candado" titulo="Cambiar PIN" bajada="El PIN protege el Modo Tutor. Son 4 números.">
        {pinDeEjemplo && (
          <Text style={[textTutor.mini, { color: palette.gris }]}>Todavía usas el PIN de ejemplo: {PIN_EJEMPLO}.</Text>
        )}
        <TextField
          etiqueta="PIN actual"
          obligatorio
          esContrasena
          value={pinActual}
          onChangeText={(t) => {
            setPinActual(t.replace(/\D/g, ''));
            setErroresPin((p) => ({ ...p, actual: undefined }));
          }}
          error={erroresPin.actual}
          keyboardType="number-pad"
          maxLength={4}
          {...CAMPO_PIN}
        />
        <TextField
          etiqueta="PIN nuevo"
          obligatorio
          esContrasena
          value={pinNuevo}
          onChangeText={(t) => {
            setPinNuevo(t.replace(/\D/g, ''));
            setErroresPin((p) => ({ ...p, nuevo: undefined }));
          }}
          error={erroresPin.nuevo}
          keyboardType="number-pad"
          maxLength={4}
          {...CAMPO_PIN}
        />
        <TextField
          etiqueta="Repite el PIN nuevo"
          obligatorio
          esContrasena
          value={pinRepetir}
          onChangeText={(t) => {
            setPinRepetir(t.replace(/\D/g, ''));
            setErroresPin((p) => ({ ...p, repetir: undefined }));
          }}
          error={erroresPin.repetir}
          keyboardType="number-pad"
          maxLength={4}
          {...CAMPO_PIN}
        />
        <Boton texto="Cambiar PIN" onPress={cambiarPin} modo="tutor" icono="candado" cargando={guardandoPin} />
      </Seccion>

      <Seccion
        icono="misiones"
        titulo="Misiones nuevas"
        bajada="Minutos de pantalla con que parte cada misión nueva. Al crearla puedes ajustarlos."
      >
        {/* En fila: así la caja mide lo que ocupa (en columna, la web le daba alto de más) */}
        <View style={{ flexDirection: 'row' }}>
          <ContadorCompacto
            etiqueta="Gana"
            valor={`${premio} min`}
            que="el premio por defecto"
            onMenos={() => enviar({ tipo: 'cambiarPremioPorDefecto', minutos: limitarPremio(premio - 5) })}
            onMas={() => enviar({ tipo: 'cambiarPremioPorDefecto', minutos: limitarPremio(premio + 5) })}
          />
        </View>
      </Seccion>

      <Seccion
        icono="juego"
        titulo="Apps por ganar"
        bajada="Las apps que más usan tus hijos se abren con los minutos que ganan."
      >
        <Boton texto="Elegir apps y ver cómo bloquearlas" onPress={() => router.push('/apps-por-ganar')} modo="tutor" variante="secundario" icono="juego" />
      </Seccion>

      <Seccion
        icono="audifonos"
        titulo="Voz de la audioguía"
        bajada="La voz que lee las misiones a tus hijos. Toca una para escucharla."
      >
        <VozAudioguia />
      </Seccion>

      <Seccion
        icono="parlante"
        titulo="Sonidos"
        bajada="Un ding corto cuando tus hijos completan un paso. No suena si el teléfono está en silencio."
      >
        <View style={styles.interruptor}>
          <Text style={[textTutor.etiqueta, { color: palette.tinta, flex: 1 }]} nativeID="etiqueta-sonidos">
            {tutor.sonidos !== false ? 'Sonidos encendidos' : 'Sonidos apagados'}
          </Text>
          <Switch
            value={tutor.sonidos !== false}
            onValueChange={(activos) => {
              enviar({ tipo: 'cambiarSonidos', activos });
              anunciar(activos ? 'Sonidos encendidos' : 'Sonidos apagados');
            }}
            trackColor={{ true: palette.verdeOscuro, false: palette.bordeControl }}
            thumbColor={palette.blanco}
            accessibilityLabel="Sonidos de logro"
          />
        </View>
      </Seccion>

      <Seccion icono="deshacer" titulo="Datos de ejemplo" bajada="Útil antes de una presentación. Borra el progreso guardado.">
        <Boton
          texto="Restablecer datos de ejemplo"
          onPress={() => setConfirmarRestablecer(true)}
          modo="tutor"
          variante="secundario"
          icono="deshacer"
          accessibilityHint="Pide confirmación antes de borrar el progreso guardado"
        />
      </Seccion>

      <Boton
        texto="Salir del Modo Tutor"
        onPress={salir}
        modo="tutor"
        variante="secundario"
        icono="flechaAtras"
        accessibilityHint="Vuelve a la pantalla de inicio. Para entrar de nuevo se pide el PIN."
      />
      <Text style={[textTutor.mini, styles.centro, { color: palette.gris }]}>Para volver a entrar se pedirá tu PIN.</Text>

      <Ventana visible={confirmarRestablecer} onCerrar={() => setConfirmarRestablecer(false)}>
        <View style={styles.confirmar}>
          <Text style={[textTutor.h2, { color: palette.tinta }]} accessibilityRole="header">
            ¿Volver a los datos de ejemplo?
          </Text>
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
            Se borrará el progreso guardado en este teléfono: misiones enviadas y aprobadas, minutos ganados,
            misiones asignadas, tus hijos y tu PIN (vuelve a ser {PIN_EJEMPLO}). No se puede deshacer.
          </Text>
          <View style={styles.confirmarAcciones}>
            <Boton
              texto="Cancelar"
              onPress={() => setConfirmarRestablecer(false)}
              modo="tutor"
              variante="secundario"
              style={styles.botonPar}
            />
            <Pressable
              onPress={restablecer}
              style={({ pressed }) => [styles.botonPar, styles.botonPeligro, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              accessibilityLabel="Sí, restablecer los datos de ejemplo"
            >
              <Icono nombre="deshacer" color={palette.blanco} tamano={13} />
              <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Restablecer</Text>
            </Pressable>
          </View>
        </View>
      </Ventana>
    </Screen>
  );
}

/** Tarjeta blanca con ícono, título y bajada. */
function Seccion({ icono, titulo, bajada, children }: { icono: NombreIcono; titulo: string; bajada: string; children: ReactNode }) {
  return (
    <View style={styles.seccion}>
      <View style={styles.seccionCabecera}>
        <View style={styles.seccionIcono} accessible={false}>
          <Icono nombre={icono} color={palette.verdeOscuro} tamano={15} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[textTutor.h3, { color: palette.tinta }]} accessibilityRole="header">
            {titulo}
          </Text>
          <Text style={[textTutor.mini, { color: palette.gris }]}>{bajada}</Text>
        </View>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  interruptor: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min },
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xxl, maxWidth: 560 },
  centro: { textAlign: 'center' },
  seccion: {
    gap: space.md,
    padding: space.md + 2,
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.borde,
    borderRadius: radius.lg,
  },
  seccionCabecera: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2 },
  seccionIcono: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.verdeClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmar: { gap: space.md },
  confirmarAcciones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs },
  // Mismo par de botones de la app; el que borra usa coral (alerta), no verde.
  // Solo el reparto del ancho: el botón "Cancelar" (Boton) trae su propio borde.
  botonPar: { flexGrow: 1, flexBasis: 'auto' },
  botonPeligro: {
    minHeight: touch.min,
    borderRadius: radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    backgroundColor: palette.coralOscuro,
  },
});
