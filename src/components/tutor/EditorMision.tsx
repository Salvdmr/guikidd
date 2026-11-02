import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icono } from '@/components/ui/Icono';
import { useAviso } from '@/components/ui/Aviso';
import { ContadorCompacto, ElegirDiasTutor, EtiquetaTutor, SegmentosTutor } from '@/components/tutor/Comunes';
import { Borrador, useFamilia } from '@/lib/familia';
import { anunciar } from '@/lib/anunciar';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { Frecuencia, Mision } from '@/lib/datos';
import { colors, palette, radius, sombra, space, textTutor, touch } from '@/theme/tokens';

const FRECUENCIAS: Frecuencia[] = ['Una vez', 'Diaria', 'Fin de semana'];
/** XP según la recompensa (misma regla que al asignar). */
const xpPorRecompensa = (minutos: number) => minutos * 2 + 10;
const limitar = (n: number) => Math.max(5, Math.min(90, n));

/** El formulario parte con los datos actuales de la misión (sigue siendo del mismo niño). */
function borradorDe(m: Mision, conPasos: boolean): Borrador {
  return {
    titulo: m.titulo,
    subtitulo: m.subtitulo,
    categoria: m.categoria,
    icono: m.icono,
    asignadaA: m.ninoId,
    duracion: m.duracion,
    recompensa: m.minutos,
    xp: m.xp,
    frecuencia: m.frecuencia,
    dias: m.frecuencia === 'Diaria' && m.dias.length > 0 ? m.dias : ['L', 'M', 'Mi', 'J', 'V'],
    // Solo si se editan los pasos (pantalla de detalle); si no, la misión los conserva tal cual.
    ...(conPasos ? { pasos: m.pasos.map((p) => p.texto) } : {}),
  };
}

const MAX_PASOS = 6;

/**
 * Panel de edición que se despliega DENTRO de la tarjeta de la misión.
 * Pensado para padres con poco tiempo: solo nombre, duración y recompensa (en una fila) y frecuencia.
 * No pregunta "¿A quién?": ya estás dentro del desplegable de ese niño.
 * Con conPasos (pantalla de detalle) también se editan los pasos; los que no cambian conservan
 * si el niño ya los había hecho.
 *
 * Animación: entra bajando y aparece con un leve rebote; al cerrar se desvanece hacia arriba y
 * recién entonces avisa con onSalida (la tarjeta lo desmonta). Con "Reducir movimiento" no se anima.
 */
export function EditorMision({
  mision,
  abierto,
  onCerrar,
  onSalida,
  conPasos = false,
}: {
  mision: Mision;
  /** Mostrar también los pasos para editarlos. */
  conPasos?: boolean;
  /** false = el panel debe salir (corre la animación de salida). */
  abierto: boolean;
  /** Cancelar o Guardar: le pide a la tarjeta que lo cierre. */
  onCerrar: () => void;
  /** Terminó la animación de salida: ya se puede desmontar. */
  onSalida: () => void;
}) {
  const { enviar } = useFamilia();
  const aviso = useAviso();
  const reducido = useReducedMotion();
  const [b, setB] = useState<Borrador>(() => borradorDe(mision, conPasos));
  const pasos = b.pasos ?? [];
  const cambiarPasos = (nuevos: string[]) => cambiar({ pasos: nuevos });
  const [error, setError] = useState<string | null>(null);
  const cambiar = (cambio: Partial<Borrador>) => {
    setB((prev) => ({ ...prev, ...cambio }));
    setError(null);
  };
  const idNombre = `editar-nombre-${mision.id}`;

  // 0 = oculto, 1 = visible. Opacidad, desplazamiento y escala salen de este único valor.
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
    // onSalida cambia en cada render de la tarjeta; solo importa el cambio de "abierto".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, reducido, visible]);

  const animado = {
    opacity: visible,
    transform: [
      { translateY: visible.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) },
      { scale: visible.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) },
    ],
  };

  const cambiarRecompensa = (delta: number) => {
    const recompensa = limitar(b.recompensa + delta);
    cambiar({ recompensa, xp: xpPorRecompensa(recompensa) });
  };

  const guardar = () => {
    let problema: string | null = null;
    if (b.titulo.trim().length < 3) problema = 'Escribe un nombre de al menos 3 letras.';
    else if (b.frecuencia === 'Diaria' && b.dias.length === 0) problema = 'Elige al menos un día de la semana.';
    else if (conPasos && !pasos.some((p) => p.trim())) problema = 'Escribe al menos un paso.';
    if (problema) {
      setError(problema);
      anunciar(problema);
      return;
    }
    enviar({ tipo: 'editarMision', misionId: mision.id, borrador: { ...b, titulo: b.titulo.trim() } });
    aviso('✅', `Guardaste los cambios de "${b.titulo.trim()}".`);
    onCerrar();
  };

  return (
    <Animated.View style={[styles.panel, animado]}>
      <LinearGradient
        colors={[palette.verdeClaro, palette.blanco]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.35 }}
        style={styles.degradado}
      >
        {/* Encabezado: ícono en círculo + título */}
        <View style={styles.encabezado}>
          <View style={styles.insignia} accessible={false}>
            <Icono nombre="lapiz" color={palette.blanco} tamano={14} />
          </View>
          <Text style={[textTutor.h3, { color: palette.tinta, flexShrink: 1 }]} accessibilityRole="header">
            Editar misión
          </Text>
        </View>

        {/* Nombre: crece a dos o más líneas en vez de salirse de la caja */}
        <View style={styles.grupo}>
          <Text style={styles.etiqueta} nativeID={idNombre}>
            Nombre
          </Text>
          <TextInput
            value={b.titulo}
            onChangeText={(titulo) => cambiar({ titulo: titulo.replace(/\n/g, ' ') })}
            placeholder="Ej.: Leer 20 minutos"
            placeholderTextColor={palette.gris}
            style={[styles.campo, error?.includes('nombre') && { borderColor: colors.error, borderWidth: 2 }]}
            accessibilityLabel="Nombre de la misión"
            accessibilityLabelledBy={idNombre}
            multiline
            scrollEnabled={false}
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
            maxLength={40}
          />
        </View>

        {/* Duración y recompensa lado a lado (bajan una debajo de otra si no caben) */}
        <View style={styles.grupo}>
          <View style={styles.contadores}>
            <ContadorCompacto
              etiqueta="Dura"
              valor={`${b.duracion} min`}
              que="la duración"
              onMenos={() => cambiar({ duracion: limitar(b.duracion - 5) })}
              onMas={() => cambiar({ duracion: limitar(b.duracion + 5) })}
            />
            <ContadorCompacto
              etiqueta="Gana"
              valor={`${b.recompensa} min`}
              que="la recompensa"
              onMenos={() => cambiarRecompensa(-5)}
              onMas={() => cambiarRecompensa(5)}
            />
          </View>
          <View style={styles.premios} accessible accessibilityLabel={`Al aprobarla gana ${b.xp} XP y ${b.recompensa} minutos`}>
            <EtiquetaTutor texto={`+${b.xp} XP`} fondo={palette.ambarClaro} color={palette.ambarOscuro} />
            <EtiquetaTutor texto={`+${b.recompensa} min`} fondo={palette.esmeraldaClaro} color={palette.esmeraldaOscuro} />
          </View>
        </View>

        {/* Frecuencia */}
        <View style={styles.grupo}>
          <Text style={styles.etiqueta}>¿Cada cuánto?</Text>
          <SegmentosTutor<Frecuencia>
            opciones={FRECUENCIAS.map((f) => ({ id: f, texto: f }))}
            valor={b.frecuencia}
            onCambiar={(frecuencia) => cambiar({ frecuencia })}
          />
          {b.frecuencia === 'Diaria' && <ElegirDiasTutor dias={b.dias} onCambiar={(dias) => cambiar({ dias })} />}
        </View>

        {/* Pasos (solo en la pantalla de detalle) */}
        {conPasos && (
          <View style={styles.grupo}>
            <Text style={styles.etiqueta}>Pasos a seguir</Text>
            {pasos.map((paso, i) => (
              <View key={i} style={styles.paso}>
                <View style={styles.pasoNumero} accessible={false}>
                  <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>{i + 1}</Text>
                </View>
                <TextInput
                  value={paso}
                  onChangeText={(t) => cambiarPasos(pasos.map((p, j) => (j === i ? t.replace(/\n/g, ' ') : p)))}
                  placeholder="Escribe el paso"
                  placeholderTextColor={palette.gris}
                  style={[styles.campo, { flex: 1 }]}
                  accessibilityLabel={`Paso ${i + 1}`}
                  multiline
                  scrollEnabled={false}
                  submitBehavior="blurAndSubmit"
                  returnKeyType="done"
                  maxLength={60}
                />
                <Pressable
                  onPress={() => cambiarPasos(pasos.filter((_, j) => j !== i))}
                  disabled={pasos.length === 1}
                  style={({ pressed }) => [styles.quitar, pasos.length === 1 && { opacity: 0.4 }, pressed && { opacity: 0.7 }]}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: pasos.length === 1 }}
                  accessibilityLabel={`Quitar el paso ${i + 1}`}
                >
                  <Icono nombre="basura" color={palette.coralOscuro} tamano={16} />
                </Pressable>
              </View>
            ))}
            {pasos.length < MAX_PASOS && (
              <Pressable
                onPress={() => cambiarPasos([...pasos, ''])}
                style={({ pressed }) => [styles.agregarPaso, pressed && { backgroundColor: palette.verdeSuave }]}
                accessibilityRole="button"
                accessibilityLabel="Agregar un paso"
              >
                <Icono nombre="mas" color={palette.verdeOscuro} tamano={14} />
                <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Agregar paso</Text>
              </Pressable>
            )}
          </View>
        )}

        {error && (
          <Text style={[textTutor.etiqueta, { color: colors.error }]} accessibilityRole="alert">
            {error}
          </Text>
        )}

        {/* Mismo par de botones de la app: Cancelar (borde) y Guardar (relleno) */}
        <View style={styles.acciones}>
          <Pressable
            onPress={onCerrar}
            style={({ pressed }) => [styles.boton, styles.botonBorde, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel="Cancelar la edición"
          >
            <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Cancelar</Text>
          </Pressable>
          <Pressable
            onPress={guardar}
            style={({ pressed }) => [styles.boton, styles.botonRelleno, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel="Guardar los cambios"
          >
            <Icono nombre="check" color={palette.blanco} tamano={13} />
            <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Guardar</Text>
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
    gap: space.md,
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
  grupo: { gap: space.xs + 2 },
  etiqueta: { ...textTutor.etiqueta, color: palette.tinta },
  campo: {
    ...textTutor.cuerpo,
    minHeight: touch.min,
    color: colors.texto,
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    // Relleno vertical explícito: con multiline iOS no centra el texto solo.
    paddingTop: 12,
    paddingBottom: 12,
    textAlignVertical: 'top',
  },
  paso: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  pasoNumero: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: palette.verdeClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quitar: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
  agregarPaso: {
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
  },
  contadores: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  premios: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2 },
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
