import { ReactNode, useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Icono } from '@/components/ui/Icono';
import { Ventana } from '@/components/ui/Ventana';
import { useAviso } from '@/components/ui/Aviso';
import { EncabezadoTutor, EtiquetaTutor, IndicadorModoTutor, SegmentosTutor } from '@/components/tutor/Comunes';
import { Borrador, useFamilia } from '@/lib/familia';
import { PLANTILLAS, TUTOR } from '@/lib/datos';
import { colors, palette, radius, space, textTutor, touch } from '@/theme/tokens';

const DIAS = ['L', 'M', 'Mi', 'J', 'V', 'S', 'D'];
const FRECUENCIAS: Borrador['frecuencia'][] = ['Una vez', 'Diaria', 'Fin de semana'];

/** XP que da una misión según su recompensa (misma regla del prototipo). */
const xpPorRecompensa = (minutos: number) => minutos * 2 + 10;

function crearBorrador(plantilla: string | undefined, ninoId: string): Borrador {
  const p = plantilla !== undefined ? PLANTILLAS[Number(plantilla)] : undefined;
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
  const { plantilla } = useLocalSearchParams<{ plantilla?: string }>();
  const { ninos, ninoActivoId, enviar } = useFamilia();
  const [b, setB] = useState<Borrador>(() => crearBorrador(plantilla, ninoActivoId));
  const [asignada, setAsignada] = useState<Borrador | null>(null);

  // Cada vez que se llega desde la Biblioteca, el formulario parte de la plantilla elegida.
  useFocusEffect(
    useCallback(() => {
      setB(crearBorrador(plantilla, ninoActivoId));
    }, [plantilla, ninoActivoId]),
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
      aviso('✏️', 'Escribe un nombre para la misión antes de asignarla.');
      return;
    }
    enviar({ tipo: 'asignarMision', borrador: b });
    setAsignada(b);
  };

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoTutor nombre={TUTOR.nombre} />

      <EncabezadoTutor
        titulo="Asignar misión"
        bajada="Ajústala y elige a quién se la das."
        volver={{ texto: 'Biblioteca', onPress: () => router.navigate('/tutor/biblioteca') }}
      />

      {/* 1. Nombre (la pregunta de la sección es la etiqueta visible del campo) */}
      <Seccion numero={1} titulo="Nombre de la misión" bajada={`Categoría: ${b.categoria}`} idTitulo="etiquetaNombreMision">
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
      </Seccion>

      {/* 2. A quién */}
      <Seccion numero={2} titulo="¿A quién se la asignas?">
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
      </Seccion>

      {/* 3. Duración */}
      <Seccion numero={3} titulo="¿Cuánto dura?" bajada="Tiempo de la actividad real.">
        <Contador
          valor={`${b.duracion} min`}
          etiqueta="la duración"
          onMenos={() => cambiar({ duracion: limitar(b.duracion - 5) })}
          onMas={() => cambiar({ duracion: limitar(b.duracion + 5) })}
        />
      </Seccion>

      {/* 4. Recompensa */}
      <Seccion numero={4} titulo="¿Cuánto gana?" bajada="Minutos de pantalla que se suman al aprobarla.">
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
      </Seccion>

      {/* 5. Frecuencia: mismo control en una fila que en Validar y Progreso */}
      <Seccion numero={5} titulo="¿Cada cuánto?">
        <SegmentosTutor<Borrador['frecuencia']>
          opciones={FRECUENCIAS.map((f) => ({ id: f, texto: f }))}
          valor={b.frecuencia}
          onCambiar={(frecuencia) => cambiar({ frecuencia })}
        />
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
      </Seccion>

      <Pressable
        onPress={asignar}
        style={({ pressed }) => [styles.asignar, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
        accessibilityLabel={`Asignar la misión a ${nino.nombre}`}
      >
        <Icono nombre="check" color={palette.blanco} tamano={16} />
        <Text style={[textTutor.boton, { color: palette.blanco }]}>Asignar a {nino.nombre}</Text>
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

/** Sección del formulario: tarjeta blanca con número, pregunta corta, bajada opcional y su control. */
function Seccion({
  numero,
  titulo,
  bajada,
  idTitulo,
  children,
}: {
  numero: number;
  titulo: string;
  bajada?: string;
  /** Para que el título sea la etiqueta visible de un campo (accessibilityLabelledBy). */
  idTitulo?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.seccion}>
      <View style={styles.seccionCabecera}>
        <View style={styles.numero} accessible={false}>
          <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>{numero}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[textTutor.h3, { color: palette.tinta }]} accessibilityRole="header" nativeID={idTitulo}>
            {titulo}
          </Text>
          {bajada && <Text style={[textTutor.mini, { color: palette.gris }]}>{bajada}</Text>}
        </View>
      </View>
      {children}
    </View>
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
  seccion: {
    backgroundColor: palette.blanco,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.lg,
    gap: space.md,
  },
  seccionCabecera: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm + 2 },
  numero: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: palette.verdeClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
