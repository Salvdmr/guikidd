import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Icono } from '@/components/ui/Icono';
import { EncabezadoTutor } from '@/components/tutor/Comunes';
import { useFamilia } from '@/lib/familia';
import { PIN_EJEMPLO, usePinDeEjemplo, verificarPin } from '@/lib/pin';
import { useSesionTutor } from '@/lib/sesionTutor';
import { RecuperarPin } from '@/components/tutor/RecuperarPin';
import { anunciar } from '@/lib/anunciar';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { palette, radius, space, textTutor, touch } from '@/theme/tokens';

const LARGO = 4;
const MAX_INTENTOS = 5;
const ESPERA_S = 30;
const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'borrar'] as const;

/**
 * Candado del Modo Tutor: 4 números en un teclado grande en pantalla.
 * - Al completar los 4 números se revisa solo (no hay botón "Entrar").
 * - Error: mensaje en texto, la fila de puntos tiembla (sin movimiento si se pide reducirlo) y se anuncia.
 * - Tras 5 intentos fallidos el teclado espera 30 s, con cuenta regresiva visible y anunciada
 *   (espera de seguridad, excepción de WCAG 2.2.1).
 * - Con los datos de ejemplo se muestra la pista "PIN de ejemplo: 1234".
 */
export default function PantallaPin() {
  const router = useRouter();
  const { tutor, esEjemplo } = useFamilia();
  const pinDeEjemplo = usePinDeEjemplo();
  const { desbloquear } = useSesionTutor();
  const reducido = useReducedMotion();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [intentos, setIntentos] = useState(0);
  const [espera, setEspera] = useState(0);
  const [revisando, setRevisando] = useState(false);
  const [recuperando, setRecuperando] = useState(false);
  const temblor = useRef(new Animated.Value(0)).current;

  // Cuenta regresiva del bloqueo por intentos.
  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    if (espera === 1) anunciar('Ya puedes intentarlo de nuevo.');
    return () => clearTimeout(t);
  }, [espera]);

  const temblar = () => {
    if (reducido) return;
    temblor.setValue(0);
    Animated.sequence(
      [10, -10, 6, -6, 0].map((v) => Animated.timing(temblor, { toValue: v, duration: 60, useNativeDriver: true })),
    ).start();
  };

  const revisar = async (completo: string) => {
    setRevisando(true);
    const ok = await verificarPin(completo);
    setRevisando(false);
    if (ok) {
      desbloquear();
      anunciar('Modo Tutor desbloqueado.');
      router.replace('/tutor');
      return;
    }
    const total = intentos + 1;
    setIntentos(total);
    setPin('');
    temblar();
    if (total >= MAX_INTENTOS) {
      setIntentos(0);
      setEspera(ESPERA_S);
      setError(`Demasiados intentos. Espera ${ESPERA_S} segundos.`);
      anunciar(`PIN incorrecto. Demasiados intentos, espera ${ESPERA_S} segundos.`);
    } else {
      const quedan = MAX_INTENTOS - total;
      const mensaje = `PIN incorrecto. Te ${quedan === 1 ? 'queda 1 intento' : `quedan ${quedan} intentos`}.`;
      setError(mensaje);
      anunciar(mensaje);
    }
  };

  const tocar = (tecla: (typeof TECLAS)[number]) => {
    if (espera > 0 || revisando) return;
    if (tecla === 'borrar') {
      setPin((p) => p.slice(0, -1));
      return;
    }
    if (!tecla || pin.length >= LARGO) return;
    const nuevo = pin + tecla;
    setPin(nuevo);
    setError(null);
    if (nuevo.length === LARGO) revisar(nuevo);
  };

  const bloqueado = espera > 0;

  return (
    <Screen scroll contenidoStyle={styles.contenido}>
      <EncabezadoTutor
        titulo="Modo Tutor"
        bajada={`Hola, ${tutor.nombre}. Escribe tu PIN de 4 números.`}
        volver={{ texto: 'Inicio', onPress: () => router.replace('/') }}
        mostrarModoNino={false}
      />

      {/* Puntos: cuántos números van escritos (forma, no solo color) */}
      <Animated.View
        style={[styles.puntos, { transform: [{ translateX: temblor }] }]}
        accessible
        accessibilityLabel={`${pin.length} de ${LARGO} números escritos`}
      >
        {Array.from({ length: LARGO }).map((_, i) => (
          <View key={i} style={[styles.punto, i < pin.length ? styles.puntoLleno : styles.puntoVacio]} />
        ))}
      </Animated.View>

      <View style={styles.mensajes}>
        {error && (
          <Text style={[textTutor.etiqueta, styles.error]} accessibilityLiveRegion="polite">
            {bloqueado ? `Demasiados intentos. Espera ${espera} s.` : error}
          </Text>
        )}
        {esEjemplo && pinDeEjemplo && (
          <View style={styles.pista}>
            <Icono nombre="nuevo" color={palette.ambarOscuro} tamano={13} />
            <Text style={[textTutor.etiqueta, { color: palette.ambarTexto }]}>Datos de ejemplo: el PIN es {PIN_EJEMPLO}</Text>
          </View>
        )}
      </View>

      {/* Teclado grande: teclas de 72 px */}
      <View style={styles.teclado}>
        {TECLAS.map((t, i) =>
          t === '' ? (
            <View key={i} style={styles.tecla} />
          ) : (
            <Pressable
              key={i}
              onPress={() => tocar(t)}
              disabled={bloqueado || revisando}
              style={({ pressed }) => [
                styles.tecla,
                t === 'borrar' ? styles.teclaBorrar : styles.teclaNumero,
                (bloqueado || revisando) && { opacity: 0.4 },
                pressed && { backgroundColor: palette.verdeClaro },
              ]}
              accessibilityRole="button"
              accessibilityLabel={t === 'borrar' ? 'Borrar' : t}
              accessibilityState={{ disabled: bloqueado || revisando }}
            >
              {t === 'borrar' ? (
                <Icono nombre="deshacer" color={palette.tintaSuave} tamano={20} />
              ) : (
                <Text style={[textTutor.h1, { color: palette.tinta }]}>{t}</Text>
              )}
            </Pressable>
          ),
        )}
      </View>

      <Pressable
        onPress={() => setRecuperando(true)}
        style={({ pressed }) => [styles.olvide, pressed && { opacity: 0.6 }]}
        accessibilityRole="button"
        accessibilityHint="Recupéralo con el correo y la contraseña de tu registro"
      >
        <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>¿Olvidaste tu PIN?</Text>
      </Pressable>

      <RecuperarPin
        visible={recuperando}
        onCerrar={() => {
          setRecuperando(false);
          setError(null);
          setIntentos(0);
          setEspera(0);
        }}
        onRecuperado={() => {
          setRecuperando(false);
          desbloquear();
          router.replace('/tutor');
        }}
      />
    </Screen>
  );
}

const TECLA = touch.min + 24;

const styles = StyleSheet.create({
  contenido: { gap: space.xl, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 420 },
  puntos: { flexDirection: 'row', justifyContent: 'center', gap: space.lg, marginTop: space.md },
  punto: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: palette.verdeOscuro },
  puntoLleno: { backgroundColor: palette.verdeOscuro },
  puntoVacio: { backgroundColor: 'transparent' },
  mensajes: { minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: space.sm },
  error: { color: palette.coralOscuro, textAlign: 'center' },
  pista: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    backgroundColor: palette.ambarClaro,
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
    borderRadius: radius.pill,
  },
  teclado: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: space.xl,
    rowGap: space.md,
    alignSelf: 'center',
    width: TECLA * 3 + space.xl * 2,
  },
  tecla: { width: TECLA, height: TECLA, borderRadius: TECLA / 2, alignItems: 'center', justifyContent: 'center' },
  teclaNumero: { backgroundColor: palette.blanco, borderWidth: 1, borderColor: palette.bordeControl },
  teclaBorrar: { backgroundColor: 'transparent' },
  olvide: { alignSelf: 'center', minHeight: touch.min, justifyContent: 'center', paddingHorizontal: space.md },
});
