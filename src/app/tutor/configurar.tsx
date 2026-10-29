import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Icono } from '@/components/ui/Icono';
import { Ventana } from '@/components/ui/Ventana';
import { useAviso } from '@/components/ui/Aviso';
import { EncabezadoTutor, EtiquetaTutor, IndicadorModoTutor, SeccionTutor, SegmentosTutor } from '@/components/tutor/Comunes';
import { Borrador, useFamilia } from '@/lib/familia';
import { Mision, PLANTILLAS } from '@/lib/datos';
import { colors, palette, radius, space, textTutor, touch } from '@/theme/tokens';

const DIAS = ['L', 'M', 'Mi', 'J', 'V', 'S', 'D'];
const FRECUENCIAS: Borrador['frecuencia'][] = ['Una vez', 'Diaria', 'Fin de semana'];

/** XP que da una misión según su recompensa (misma regla del prototipo). */
const xpPorRecompensa = (minutos: number) => minutos * 2 + 10;

function crearBorrador(plantilla: string | undefined, ninoId: string, mision?: Mision): Borrador {
  // Editar: el formulario parte con los datos de la misión.
  if (mision) {
    return {
      titulo: mision.titulo,
      categoria: mision.categoria,
      icono: mision.icono,
      asignadaA: mision.ninoId,
      duracion: mision.duracion,
      recompensa: mision.minutos,
      xp: mision.xp,
      frecuencia: mision.frecuencia,
      dias: mision.frecuencia === 'Diaria' && mision.dias.length > 0 ? mision.dias : ['L', 'M', 'Mi', 'J', 'V'],
    };
  }
  const p = plantilla ? PLANTILLAS[Number(plantilla)] : undefined;
  return {
    titulo: p?.titulo ?? '',
    categoria: p?.categoria ?? 'Cognitiva',
    icono: p?.icono ?? '⭐',
    asignadaA: ninoId,
    duracion: p?.minutos ?? 20,
    recompensa: p?.minutos ?? 20,
    xp: p?.xp ?? xpPorRecompensa(20),
    frecuencia: 'Diaria',
    dias: ['L', 'M', 'Mi', 'J', 'V'],
  };
}

/**
 * Pantalla 11 — Asignar misión.
 * Cinco secciones con el MISMO formato (tarjeta blanca + número + pregunta corta + control),
 * sin emojis en los textos y con las piezas de toda la app: pastillas de XP y minutos,
 * control en una fila y par de botones borde/relleno.
 */
export default function Configurar() {
  const router = useRouter();
  const aviso = useAviso();
  // "plantilla" viene de la Biblioteca; "editar" (id de misión) viene del botón Editar de una tarjeta.
  const { plantilla, editar } = useLocalSearchParams<{ plantilla?: string; editar?: string }>();
  const { ninos, ninoActivoId, misiones, enviar } = useFamilia();
  const misionEditada = editar ? misiones.find((m) => String(m.id) === editar) : undefined;
  const editando = !!misionEditada;
  const [b, setB] = useState<Borrador>(() => crearBorrador(plantilla, ninoActivoId, misionEditada));
  const [asignada, setAsignada] = useState<Borrador | null>(null);

  // Cada vez que se llega a esta pantalla, el formulario parte de la plantilla o de la misión a editar.
  useFocusEffect(
    useCallback(() => {
      setB(crearBorrador(plantilla, ninoActivoId, misionEditada));
    }, [plantilla, editar, ninoActivoId]), // eslint-disable-line react-hooks/exhaustive-deps
  );

  const cambiar = (cambio: Partial<Borrador>) => setB((prev) => ({ ...prev, ...cambio }));
  const limitar = (n: number) => Math.max(5, Math.min(90, n));
  const cambiarRecompensa = (delta: number) => {
    const recompensa = limitar(b.recompensa + delta);
    cambiar({ recompensa, xp: xpPorRecompensa(recompensa) });
  };
  const nino = ninos[b.asignadaA];

  const asignar = () => {
    if (b.titulo.trim().length < 3) {
      aviso('✏️', 'Escribe un nombre para la misión antes de guardarla.');
      return;
    }
    if (b.frecuencia === 'Diaria' && b.dias.length === 0) {
      aviso('📅', 'Elige al menos un día de la semana.');
      return;
    }
    if (misionEditada) {
      enviar({ tipo: 'editarMision', misionId: misionEditada.id, borrador: b });
      aviso('✅', `Guardaste los cambios de "${b.titulo.trim()}".`);
      router.navigate('/tutor');
      return;
    }
    enviar({ tipo: 'asignarMision', borrador: b });
    setAsignada(b);
  };

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoTutor />

      <EncabezadoTutor
        titulo={editando ? 'Editar misión' : 'Asignar misión'}
        bajada={editando ? 'Los cambios valen desde ahora.' : 'Ajústala y elige a quién se la das.'}
        volver={
          editando
            ? { texto: 'Misiones', onPress: () => router.navigate('/tutor') }
            : { texto: 'Biblioteca', onPress: () => router.navigate('/tutor/biblioteca') }
        }
      />

      {/* 1. Nombre (la pregunta de la sección es la etiqueta visible del campo) */}
      <SeccionTutor numero={1} titulo="Nombre de la misión" bajada={`Categoría: ${b.categoria}`} idTitulo="etiquetaNombreMision">
        <View style={styles.nombreFila}>
          <View style={styles.icono} accessible={false}>
            <Text style={{ fontSize: 24 }}>{b.icono}</Text>
          </View>
          <TextInput
            value={b.titulo}
            onChangeText={(titulo) => cambiar({ titulo })}
            placeholder="Ej.: Leer 20 minutos"
            placeholderTextColor={palette.gris}
            style={styles.campo}
            accessibilityLabel="Nombre de la misión"
            accessibilityLabelledBy="etiquetaNombreMision"
            returnKeyType="done"
            maxLength={40}
          />
        </View>
      </SeccionTutor>

      {/* 2. A quién */}
      <SeccionTutor numero={2} titulo="¿A quién se la asignas?">
        <View style={styles.ninos} accessibilityRole="radiogroup">
          {Object.values(ninos).map((n) => {
            const elegido = b.asignadaA === n.id;
            return (
              <Pressable
                key={n.id}
                onPress={() => cambiar({ asignadaA: n.id })}
                accessibilityRole="radio"
                accessibilityState={{ checked: elegido }}
                accessibilityLabel={`${n.nombre}, ${n.edad} años`}
                style={[styles.nino, elegido ? styles.ninoElegido : styles.ninoNormal]}
              >
                <Text style={{ fontSize: 24 }}>{n.avatar}</Text>
                <Text style={[textTutor.etiqueta, { color: elegido ? palette.verdeOscuro : palette.tintaSuave }]}>
                  {elegido ? `✓ ${n.nombre}` : n.nombre}
                </Text>
                <Text style={[textTutor.mini, { color: palette.gris }]}>{n.edad} años</Text>
              </Pressable>
            );
          })}
        </View>
      </SeccionTutor>

      {/* 3. Duración */}
      <SeccionTutor numero={3} titulo="¿Cuánto dura?" bajada="Tiempo de la actividad real.">
        <Contador
          valor={`${b.duracion} min`}
          etiqueta="la duración"
          onMenos={() => cambiar({ duracion: limitar(b.duracion - 5) })}
          onMas={() => cambiar({ duracion: limitar(b.duracion + 5) })}
        />
      </SeccionTutor>

      {/* 4. Recompensa */}
      <SeccionTutor numero={4} titulo="¿Cuánto gana?" bajada="Minutos de pantalla que se suman al aprobarla.">
        <Contador
          valor={`${b.recompensa} min`}
          etiqueta="la recompensa"
          onMenos={() => cambiarRecompensa(-5)}
          onMas={() => cambiarRecompensa(5)}
        />
        {/* Mismas pastillas que en toda la app: XP ámbar y minutos verde */}
        <View
          style={styles.premios}
          accessible
          accessibilityLabel={`Al aprobarla gana ${b.xp} XP y ${b.recompensa} minutos`}
        >
          <Text style={[textTutor.cuerpoMedio, { color: palette.tintaSuave }]}>Al aprobarla gana</Text>
          <EtiquetaTutor texto={`+${b.xp} XP`} fondo={palette.ambarClaro} color={palette.ambarOscuro} />
          <EtiquetaTutor texto={`+${b.recompensa} min`} fondo={palette.esmeraldaClaro} color={palette.esmeraldaOscuro} />
        </View>
      </SeccionTutor>

      {/* 5. Frecuencia: mismo control en una fila que en Validar y Progreso */}
      <SeccionTutor numero={5} titulo="¿Cada cuánto?">
        <SegmentosTutor<Borrador['frecuencia']>
          opciones={FRECUENCIAS.map((f) => ({ id: f, texto: f }))}
          valor={b.frecuencia}
          onCambiar={(frecuencia) => cambiar({ frecuencia })}
        />
        {/* La frecuencia manda: solo "Diaria" deja elegir días */}
        {b.frecuencia === 'Una vez' && (
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>Aparece hasta que la cumpla.</Text>
        )}
        {b.frecuencia === 'Fin de semana' && (
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>Toca el sábado y el domingo.</Text>
        )}
        {b.frecuencia === 'Diaria' && (
        <View style={styles.dias}>
          {DIAS.map((d) => {
            const activo = b.dias.includes(d);
            return (
              <Pressable
                key={d}
                onPress={() => cambiar({ dias: activo ? b.dias.filter((x) => x !== d) : [...b.dias, d] })}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: activo }}
                accessibilityLabel={`Día ${d}`}
                style={[styles.dia, activo ? styles.diaActivo : styles.diaNormal]}
              >
                {/* Día elegido: fondo oscuro + ✓; sin elegir: borde visible (WCAG 1.4.1 y 1.4.11). */}
                <Text style={[textTutor.etiqueta, { color: activo ? palette.blanco : palette.tintaSuave }]}>
                  {activo ? `✓${d}` : d}
                </Text>
              </Pressable>
            );
          })}
        </View>
        )}
      </SeccionTutor>

      <Pressable
        onPress={asignar}
        style={({ pressed }) => [styles.asignar, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
        accessibilityLabel={editando ? 'Guardar los cambios' : `Asignar la misión a ${nino.nombre}`}
      >
        <Icono nombre="check" color={palette.blanco} tamano={16} />
        <Text style={[textTutor.boton, { color: palette.blanco }]}>
          {editando ? 'Guardar cambios' : `Asignar a ${nino.nombre}`}
        </Text>
      </Pressable>

      {/* Pantalla 12 — Misión asignada */}
      <Ventana visible={asignada !== null} onCerrar={() => setAsignada(null)}>
        {asignada && (
          <View style={styles.ventana}>
            <View style={styles.check}>
              <Icono nombre="check" color={palette.blanco} tamano={28} />
            </View>
            <Text style={[textTutor.h1, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
              ¡Misión asignada!
            </Text>
            <Text style={[textTutor.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
              {ninos[asignada.asignadaA].nombre} ya puede ver{' '}
              <Text style={{ fontFamily: textTutor.etiqueta.fontFamily, color: palette.tinta }}>
                "{asignada.titulo.trim()}"
              </Text>{' '}
              en su lista de hoy.
            </Text>

            <View
              style={styles.premioVentana}
              accessible
              accessibilityLabel={`Cuando la apruebes gana ${asignada.xp} XP y ${asignada.recompensa} minutos`}
            >
              <Text style={[textTutor.cuerpoMedio, { color: palette.tintaSuave }]}>Cuando la apruebes gana</Text>
              <View style={styles.premios}>
                <EtiquetaTutor texto={`+${asignada.xp} XP`} fondo={palette.ambarClaro} color={palette.ambarOscuro} />
                <EtiquetaTutor
                  texto={`+${asignada.recompensa} min`}
                  fondo={palette.esmeraldaClaro}
                  color={palette.esmeraldaOscuro}
                />
              </View>
            </View>

            {/* Mismo par de botones que en el resto de la app: secundario con borde, principal relleno */}
            <View style={styles.acciones}>
              <Pressable
                onPress={() => {
                  setAsignada(null);
                  router.navigate('/tutor');
                }}
                style={({ pressed }) => [styles.boton, styles.botonBorde, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
              >
                <Icono nombre="casa" color={palette.verdeOscuro} tamano={14} />
                <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Ver misiones</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setAsignada(null);
                  router.navigate('/tutor/biblioteca');
                }}
                style={({ pressed }) => [styles.boton, styles.botonRelleno, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
              >
                <Icono nombre="mas" color={palette.blanco} tamano={14} />
                <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Asignar otra</Text>
              </Pressable>
            </View>
          </View>
        )}
      </Ventana>
    </Screen>
  );
}

/** Contador con − y + de 48 px; anuncia el nuevo valor a VoiceOver. */
function Contador(p: { valor: string; etiqueta: string; onMenos: () => void; onMas: () => void }) {
  return (
    <View style={styles.contador}>
      <Pressable
        onPress={p.onMenos}
        style={({ pressed }) => [styles.botonContador, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
        accessibilityLabel={`Bajar ${p.etiqueta} 5 minutos`}
      >
        <Icono nombre="menos" color={palette.verdeOscuro} tamano={16} />
      </Pressable>
      <Text style={[textTutor.h2, styles.contadorValor]} accessibilityLiveRegion="polite">
        {p.valor}
      </Text>
      <Pressable
        onPress={p.onMas}
        style={({ pressed }) => [styles.botonContador, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
        accessibilityLabel={`Subir ${p.etiqueta} 5 minutos`}
      >
        <Icono nombre="mas" color={palette.verdeOscuro} tamano={16} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  centro: { textAlign: 'center' },
  nombreFila: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  icono: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: palette.verdeClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Campo con borde visible (≥ 3:1, WCAG 1.4.11) y alto táctil de 48 px.
  campo: {
    ...textTutor.h3,
    flex: 1,
    minHeight: touch.min,
    color: colors.texto,
    backgroundColor: palette.fondo,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
  },
  ninos: { flexDirection: 'row', gap: space.sm },
  nino: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  ninoElegido: { borderColor: palette.verdeOscuro, backgroundColor: palette.verdeClaro, borderWidth: 2 },
  ninoNormal: { borderColor: palette.bordeControl },
  contador: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    backgroundColor: palette.fondo,
    borderRadius: radius.md,
    padding: space.sm,
  },
  contadorValor: { color: palette.tinta, flex: 1, textAlign: 'center' },
  botonContador: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.sm,
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premios: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.xs + 2 },
  dias: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
  dia: {
    width: touch.min,
    height: touch.min,
    borderRadius: touch.min / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diaActivo: { backgroundColor: palette.verdeOscuro },
  diaNormal: { backgroundColor: palette.blanco, borderWidth: 1, borderColor: palette.bordeControl },
  asignar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min + 8,
    borderRadius: radius.md,
    backgroundColor: palette.verdeOscuro,
    paddingHorizontal: space.lg,
  },
  ventana: { alignItems: 'center', gap: space.md },
  check: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: palette.verdeOscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premioVentana: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: palette.fondo,
    borderRadius: radius.md,
    padding: space.md,
  },
  acciones: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  // Igual que los botones de las tarjetas: miden lo que pide su texto y se apilan si no caben.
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
