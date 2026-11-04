import { useState } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { Icono, NombreIcono } from '@/components/ui/Icono';
import { IconoCategoria } from '@/components/ui/IconoCategoria';
import { AvatarNino } from '@/components/ui/AvatarNino';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Ventana } from '@/components/ui/Ventana';
import { useAviso } from '@/components/ui/Aviso';
import { EncabezadoTutor, EtiquetaTutor, IndicadorModoTutor } from '@/components/tutor/Comunes';
import { EditorMision } from '@/components/tutor/EditorMision';
import { ConversacionTutor } from '@/components/tutor/AyudaTutor';
import { useAccionesTutor } from '@/components/tutor/useAccionesTutor';
import { avanceMision, useFamilia } from '@/lib/familia';
import { useSesionTutor } from '@/lib/sesionTutor';
import { anunciar } from '@/lib/anunciar';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { tocaEn } from '@/lib/recurrencia';
import { desdeDia, tiempoRelativo } from '@/lib/tiempo';
import { Evento, Mision, TipoEvento } from '@/lib/datos';
import { colorCategoria, palette, radius, sombra, space, textTutor, touch } from '@/theme/tokens';

/** Cómo se cuenta cada evento en "Lo que ha pasado". Ícono + texto, no solo color (WCAG 1.4.1). */
const EVENTO: Partial<Record<TipoEvento, { icono: NombreIcono; texto: (e: Evento) => string; color: string }>> = {
  asignada: { icono: 'nuevo', texto: () => 'La asignaste', color: palette.tintaSuave },
  enviada: { icono: 'espera', texto: () => 'La envió para revisar', color: palette.ambarOscuro },
  aprobada: { icono: 'checkCirculo', texto: (e) => `La aprobaste · +${e.minutos} min y +${e.xp} XP`, color: palette.esmeraldaOscuro },
  reprogramada: { icono: 'cambiar', texto: () => 'La reprogramaste', color: palette.tintaSuave },
  devuelta: { icono: 'acuerdo', texto: () => 'Le dijiste que le faltaba un poco', color: palette.lilaOscuro },
};

/** Estado de la misión en palabras (mismo criterio que la tarjeta). */
function estadoDe(m: Mision): { texto: string; icono: NombreIcono; fondo: string; color: string } {
  if (m.estado === 'enviada') return { texto: 'Esperando tu visto bueno', icono: 'espera', fondo: palette.ambarClaro, color: palette.ambarTexto };
  if (m.estado === 'aprobada') return { texto: 'Aprobada', icono: 'checkCirculo', fondo: palette.esmeraldaClaro, color: palette.esmeraldaOscuro };
  if (m.pendienteDesde)
    return { texto: `Pendiente · ${desdeDia(m.pendienteDesde).toLowerCase()}`, icono: 'acuerdo', fondo: palette.coralClaro, color: palette.coralOscuro };
  if (!tocaEn(m, new Date())) return { texto: 'Hoy no toca', icono: 'calendario', fondo: palette.campo, color: palette.tintaSuave };
  if (m.leFalta) return { texto: 'Le falta un poco', icono: 'acuerdo', fondo: palette.lilaClaro, color: palette.lilaOscuro };
  if (m.estado === 'en_curso') return { texto: 'En progreso', icono: 'play', fondo: palette.lilaClaro, color: palette.lilaOscuro };
  return { texto: 'Por empezar', icono: 'nuevo', fondo: palette.lilaClaro, color: palette.lilaOscuro };
}

/**
 * Detalle de una misión (Modo Tutor). Se llega tocando cualquier tarjeta de misión (Inicio y Validar).
 * Muestra todo en un lugar: qué es, de quién, su estado, sus pasos (cuáles ya hizo), premios y
 * lo que ha pasado con ella. Desde aquí se aprueba o reprograma, se edita (incluidos los pasos)
 * y se elimina. ?id=123
 */
export default function DetalleMision() {
  const router = useRouter();
  const aviso = useAviso();
  const reducido = useReducedMotion();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { misiones, ninos, eventos, enviar } = useFamilia();
  const { desbloqueado } = useSesionTutor();
  const { aprobar, reprogramar } = useAccionesTutor();
  // "editando" = el editor debe verse; "montado" = sigue en pantalla mientras hace su animación de salida.
  const [editando, setEditando] = useState(false);
  const [montado, setMontado] = useState(false);
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);
  // Ventana "¿Qué le falta?": ids de los pasos que el tutor deja marcados como hechos.
  const [faltaAbierta, setFaltaAbierta] = useState(false);
  const [marcados, setMarcados] = useState<string[]>([]);

  if (!desbloqueado) return <Redirect href="/pin" />;

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/tutor'));
  const m = misiones.find((x) => String(x.id) === id);
  const nino = m ? ninos[m.ninoId] : undefined;

  if (!m || !nino) {
    return (
      <Screen contenidoStyle={styles.contenido}>
        <EncabezadoTutor titulo="Misión" bajada="" volver={{ texto: 'Volver', onPress: volver }} mostrarModoNino={false} />
        <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>Esta misión ya no existe. Puede que la hayas eliminado.</Text>
      </Screen>
    );
  }

  const t = colorCategoria[m.categoria];
  const estado = estadoDe(m);
  const avance = avanceMision(m);
  const frecuencia = m.frecuencia === 'Diaria' ? `Diaria · ${m.dias.join(' ')}` : m.frecuencia;
  const historia = eventos
    .filter((e) => e.misionId === m.id && EVENTO[e.tipo])
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, 5);

  const abrirFalta = () => {
    // Parte con lo que ya está hecho; si la envió, todo viene marcado y el tutor desmarca lo que falta.
    setMarcados(m.pasos.filter((p) => p.hecho).map((p) => p.id));
    setFaltaAbierta(true);
  };
  const faltan = m.pasos.length - marcados.length;
  const devolver = () => {
    if (faltan === 0) {
      anunciar('Desmarca al menos un paso que le falte.');
      return;
    }
    enviar({ tipo: 'pedirCompletar', misionId: m.id, pasosHechos: marcados });
    setFaltaAbierta(false);
    aviso('🤝', `Listo: ${nino.nombre} verá que le ${faltan === 1 ? 'falta 1 paso' : `faltan ${faltan} pasos`}, sin perder nada.`);
  };

  const animarAlto = () => {
    if (!reducido) {
      LayoutAnimation.configureNext(
        LayoutAnimation.create(240, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity),
      );
    }
  };
  const abrirEditor = () => {
    animarAlto();
    setMontado(true);
    setEditando(true);
  };

  return (
    <Screen scroll contenidoStyle={styles.contenido}>
      <IndicadorModoTutor />
      <EncabezadoTutor
        titulo="Detalle de la misión"
        bajada={`De ${nino.nombre}`}
        volver={{ texto: 'Volver', onPress: volver }}
        mostrarModoNino={false}
      />

      {/* Qué es: teñida con el color de su tipo */}
      <LinearGradient colors={[t.fondo, palette.blanco]} style={[styles.hero, { borderColor: t.borde }]}>
        <View style={styles.heroFila}>
          <IconoCategoria icono={m.icono} categoria={m.categoria} tamano={64} fondoBlanco />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[textTutor.mini, { color: t.texto }]}>{m.categoria}</Text>
            <Text style={[textTutor.h2, { color: palette.tinta }]} accessibilityRole="header">
              {m.titulo}
            </Text>
            <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>{m.subtitulo}</Text>
          </View>
        </View>

        <View style={styles.chips}>
          <View style={[styles.estado, { backgroundColor: estado.fondo }]}>
            <Icono nombre={estado.icono} color={estado.color} tamano={13} />
            <Text style={[textTutor.etiqueta, { color: estado.color }]}>{estado.texto}</Text>
          </View>
          <View style={[styles.estado, { backgroundColor: palette.blancoVelado }]}>
            <Icono nombre="calendario" color={palette.tintaSuave} tamano={13} />
            <Text style={[textTutor.etiqueta, { color: palette.tintaSuave }]}>{frecuencia}</Text>
          </View>
          <View style={[styles.estado, { backgroundColor: palette.blancoVelado }]}>
            <AvatarNino nino={nino} tamano={20} />
            <Text style={[textTutor.etiqueta, { color: palette.tintaSuave }]}>{nino.nombre}</Text>
          </View>
        </View>

        {/* Premio y duración */}
        <View
          style={styles.premios}
          accessible
          accessibilityLabel={`Dura ${m.duracion} minutos. Al aprobarla gana ${m.xp} XP y ${m.minutos} minutos.`}
        >
          <EtiquetaTutor texto={`Dura ${m.duracion} min`} fondo={palette.campo} color={palette.tintaSuave} />
          <EtiquetaTutor texto={`+${m.xp} XP`} fondo={palette.ambarClaro} color={palette.ambarOscuro} />
          <EtiquetaTutor texto={`+${m.minutos} min`} fondo={palette.esmeraldaClaro} color={palette.esmeraldaOscuro} />
        </View>
      </LinearGradient>

      {/* Si el niño pidió ayuda: la conversación y las respuestas rápidas */}
      <ConversacionTutor mision={m} />

      {/* ¿Cómo le fue? Aprobar o "Le falta" (sin castigo). Si ya está aprobada, no se muestra. */}
      {m.estado !== 'aprobada' && (
        <View style={styles.revisar}>
          <Text style={[textTutor.h3, { color: palette.tinta }]} accessibilityRole="header">
            {m.estado === 'enviada' ? `${nino.nombre} la terminó` : '¿Ya la hizo?'}
          </Text>
          <Text style={[textTutor.mini, { color: palette.tintaSuave }]}>
            {m.estado === 'enviada'
              ? `La envió ${tiempoRelativo(m.actualizadaEn).toLowerCase()}. Si le falta algo, devuélvesela sin perder nada.`
              : 'Puedes aprobarla aunque no la haya enviado, por ejemplo si la viste hacerla.'}
          </Text>
          <View style={styles.acciones}>
            <Pressable
              onPress={abrirFalta}
              style={({ pressed }) => [styles.boton, styles.botonBorde, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              accessibilityLabel={`Le falta para completar ${m.titulo}`}
              accessibilityHint="Eliges qué pasos le faltan y vuelve a su lista"
            >
              <Icono nombre="acuerdo" color={palette.verdeOscuro} tamano={13} />
              <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Le falta</Text>
            </Pressable>
            <Pressable
              onPress={() => aprobar(m)}
              style={({ pressed }) => [styles.boton, styles.botonRelleno, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              accessibilityLabel={`Aprobar ${m.titulo}. Suma ${m.minutos} minutos y ${m.xp} XP`}
            >
              <Icono nombre="check" color={palette.blanco} tamano={13} />
              <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Aprobar</Text>
            </Pressable>
          </View>
          {m.estado === 'enviada' && (
            <Pressable
              onPress={() => reprogramar(m)}
              style={styles.enlace}
              accessibilityRole="button"
              accessibilityLabel={`Reprogramar ${m.titulo} para otro momento`}
              accessibilityHint="Vuelve a quedar disponible, sin perder puntos"
            >
              <Icono nombre="cambiar" color={palette.verdeOscuro} tamano={12} />
              <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Mejor otro día: reprogramar</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Pasos: cuáles ya hizo (forma + texto, no solo color) */}
      <View style={styles.tarjeta}>
        <View style={styles.filaEntre}>
          <Text style={[textTutor.h3, { color: palette.tinta }]} accessibilityRole="header">
            Pasos
          </Text>
          <Text style={[textTutor.mini, { color: palette.gris }]}>{avance.texto}</Text>
        </View>
        <ProgressBar progreso={avance.progreso} color={palette.verdeOscuro} alto={6} etiquetaAccesible={`Avance: ${avance.texto}`} />
        {m.pasos.map((p, i) => (
          <View
            key={p.id}
            style={styles.paso}
            accessible
            accessibilityLabel={`Paso ${i + 1}: ${p.texto}. ${p.hecho ? 'Hecho' : 'Falta'}`}
          >
            <View style={[styles.pasoMarca, p.hecho && styles.pasoHecho]}>
              {p.hecho ? (
                <Icono nombre="check" color={palette.blanco} tamano={12} />
              ) : (
                <Text style={[textTutor.mini, { color: palette.tintaSuave }]}>{i + 1}</Text>
              )}
            </View>
            <Text style={[textTutor.cuerpo, { color: p.hecho ? palette.tintaSuave : palette.tinta, flex: 1 }]}>{p.texto}</Text>
            {p.hecho && <Text style={[textTutor.mini, { color: palette.esmeraldaOscuro }]}>Hecho</Text>}
          </View>
        ))}
      </View>

      {/* Editar: el mismo panel de la tarjeta, aquí también con los pasos */}
      {montado ? (
        <EditorMision
          mision={m}
          conPasos
          abierto={editando}
          onCerrar={() => setEditando(false)}
          onSalida={() => {
            animarAlto();
            setMontado(false);
          }}
        />
      ) : (
        <View style={styles.acciones}>
          <Pressable
            onPress={() => setConfirmarEliminar(true)}
            style={({ pressed }) => [styles.boton, styles.botonEliminar, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel={`Eliminar ${m.titulo}`}
            accessibilityHint="Pide confirmación"
          >
            <Icono nombre="basura" color={palette.coralOscuro} tamano={14} />
            <Text style={[textTutor.etiqueta, { color: palette.coralOscuro }]}>Eliminar</Text>
          </Pressable>
          <Pressable
            onPress={abrirEditor}
            style={({ pressed }) => [styles.boton, styles.botonRelleno, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel={`Editar ${m.titulo}`}
          >
            <Icono nombre="lapiz" color={palette.blanco} tamano={14} />
            <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Editar misión</Text>
          </Pressable>
        </View>
      )}

      {/* Lo que ha pasado con esta misión */}
      <View style={styles.tarjeta}>
        <Text style={[textTutor.h3, { color: palette.tinta }]} accessibilityRole="header">
          Lo que ha pasado
        </Text>
        {historia.length === 0 ? (
          <Text style={[textTutor.cuerpo, { color: palette.gris }]}>Todavía no hay movimientos con esta misión.</Text>
        ) : (
          historia.map((e) => {
            const info = EVENTO[e.tipo]!;
            return (
              <View key={e.id} style={styles.evento} accessible accessibilityLabel={`${info.texto(e)}, ${tiempoRelativo(e.fecha)}`}>
                <Icono nombre={info.icono} color={info.color} tamano={15} />
                <Text style={[textTutor.cuerpo, { color: palette.tinta, flex: 1 }]}>{info.texto(e)}</Text>
                <Text style={[textTutor.mini, { color: palette.gris }]}>{tiempoRelativo(e.fecha)}</Text>
              </View>
            );
          })
        )}
      </View>

      {/* "Le falta": el tutor marca lo que ya hizo; lo demás vuelve a su lista */}
      <Ventana visible={faltaAbierta} onCerrar={() => setFaltaAbierta(false)}>
        <View style={{ gap: space.md }}>
          <Text style={[textTutor.h2, { color: palette.tinta }]} accessibilityRole="header">
            ¿Qué le falta a {nino.nombre}?
          </Text>
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
            Deja marcado lo que ya hizo. Los pasos sin marcar vuelven a su lista; no pierde puntos.
          </Text>
          <View style={{ gap: space.xs }}>
            {m.pasos.map((p, i) => {
              const hecho = marcados.includes(p.id);
              return (
                <Pressable
                  key={p.id}
                  onPress={() => setMarcados((prev) => (hecho ? prev.filter((x) => x !== p.id) : [...prev, p.id]))}
                  style={({ pressed }) => [styles.opcionPaso, pressed && { opacity: 0.85 }]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: hecho }}
                  accessibilityLabel={`Paso ${i + 1}: ${p.texto}. ${hecho ? 'Ya lo hizo' : 'Le falta'}`}
                >
                  <View style={[styles.pasoMarca, hecho && styles.pasoHecho]}>
                    {hecho && <Icono nombre="check" color={palette.blanco} tamano={12} />}
                  </View>
                  <Text style={[textTutor.cuerpo, { color: palette.tinta, flex: 1 }]}>{p.texto}</Text>
                  <Text style={[textTutor.mini, { color: hecho ? palette.esmeraldaOscuro : palette.lilaOscuro }]}>
                    {hecho ? 'Hecho' : 'Le falta'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.acciones}>
            <Pressable
              onPress={() => setFaltaAbierta(false)}
              style={({ pressed }) => [styles.boton, styles.botonBorde, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
            >
              <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Cancelar</Text>
            </Pressable>
            <Pressable
              onPress={devolver}
              style={({ pressed }) => [styles.boton, styles.botonRelleno, faltan === 0 && { opacity: 0.5 }, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              accessibilityState={{ disabled: faltan === 0 }}
              accessibilityLabel={`Devolver a ${nino.nombre} con ${faltan} pasos por hacer`}
            >
              <Icono nombre="acuerdo" color={palette.blanco} tamano={13} />
              <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Devolver a {nino.nombre}</Text>
            </Pressable>
          </View>
        </View>
      </Ventana>

      {/* Confirmación: eliminar no se puede deshacer (WCAG 3.3.4) */}
      <Ventana visible={confirmarEliminar} onCerrar={() => setConfirmarEliminar(false)}>
        <View style={{ gap: space.md }}>
          <Text style={[textTutor.h2, { color: palette.tinta }]} accessibilityRole="header">
            ¿Eliminar "{m.titulo}"?
          </Text>
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
            {nino.nombre} ya no la verá. Lo que ya hizo se mantiene en su historial: no pierde su racha, sus insignias ni
            sus minutos.
          </Text>
          <View style={styles.acciones}>
            <Pressable
              onPress={() => setConfirmarEliminar(false)}
              style={({ pressed }) => [styles.boton, styles.botonBorde, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
            >
              <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Cancelar</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setConfirmarEliminar(false);
                enviar({ tipo: 'eliminarMision', misionId: m.id });
                aviso('🗑️', `"${m.titulo}" se eliminó de la lista de ${nino.nombre}.`);
                volver();
              }}
              style={({ pressed }) => [styles.boton, { backgroundColor: palette.coralOscuro, borderColor: palette.coralOscuro }, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              accessibilityLabel={`Sí, eliminar ${m.titulo}`}
            >
              <Icono nombre="basura" color={palette.blanco} tamano={13} />
              <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Eliminar</Text>
            </Pressable>
          </View>
        </View>
      </Ventana>
    </Screen>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  hero: { gap: space.md, borderRadius: 24, borderWidth: 1, padding: space.lg, ...sombra },
  heroFila: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  estado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 4,
  },
  premios: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2 },
  revisar: {
    backgroundColor: palette.verdeClaro,
    borderWidth: 1,
    borderColor: palette.verdeSuave,
    borderRadius: radius.md,
    padding: space.md,
    gap: space.sm,
  },
  tarjeta: {
    backgroundColor: palette.blanco,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.lg,
    gap: space.md,
  },
  filaEntre: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  paso: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2 },
  pasoMarca: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: palette.bordeControl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pasoHecho: { backgroundColor: palette.verdeOscuro, borderColor: palette.verdeOscuro },
  evento: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  opcionPaso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    minHeight: touch.min,
    paddingHorizontal: space.sm,
    borderRadius: radius.sm,
    backgroundColor: palette.fondo,
  },
  enlace: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs + 2, minHeight: touch.min },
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
  botonEliminar: { backgroundColor: palette.blanco, borderColor: palette.coralOscuro },
});
