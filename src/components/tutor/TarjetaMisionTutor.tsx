import { useMemo, useRef, useState } from 'react';
import { Animated, Easing, LayoutAnimation, LayoutChangeEvent, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { vibrarExito } from '@/lib/hapticos';
import { useRouter } from 'expo-router';
import { Icono } from '@/components/ui/Icono';
import { IconoCategoria } from '@/components/ui/IconoCategoria';
import { TextoConCheck } from '@/components/ui/TextoConCheck';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Ventana } from '@/components/ui/Ventana';
import { EditorMision } from '@/components/tutor/EditorMision';
import { EvidenciaTutor } from '@/components/tutor/EvidenciaTutor';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useAviso } from '@/components/ui/Aviso';
import { useAccionesTutor } from '@/components/tutor/useAccionesTutor';
import { avanceMision, useFamilia } from '@/lib/familia';
import { tocaEn } from '@/lib/recurrencia';
import { desdeDia, tiempoRelativo } from '@/lib/tiempo';
import { Mision, Nino } from '@/lib/datos';
import { palette, radius, space, textTutor, touch } from '@/theme/tokens';

/**
 * Una misión dentro del desplegable de un niño (Inicio del tutor).
 * Muestra su estado con texto e ícono, no solo con color (WCAG 1.4.1):
 * - Enviada: botones "Conversar / Reprogramar" y "Aprobar" (un toque).
 * - Aprobada: "✓ Aprobada" y la XP entregada.
 * - En curso o disponible: barra de progreso con su porcentaje.
 */
export function TarjetaMisionTutor({
  mision: m,
  nino,
  mostrarNino = false,
}: {
  mision: Mision;
  nino: Nino;
  /** En listas con varios niños (Validar) se muestra "Mateo · Hace 15 min" bajo el título. */
  mostrarNino?: boolean;
}) {
  const router = useRouter();
  // Tocar la misión (su cabecera o "Ver detalle") abre la pantalla de detalle.
  const verDetalle = () => router.push({ pathname: '/detalle-mision', params: { id: String(m.id) } });
  const { aprobar, reprogramar } = useAccionesTutor();
  const { enviar } = useFamilia();
  const reducido = useReducedMotion();
  // "editando" = el panel debe verse; "montado" = sigue en pantalla (incluye su animación de salida).
  const [editando, setEditando] = useState(false);
  const [montado, setMontado] = useState(false);
  // La tarjeta crece o se encoge suave al abrir y al terminar de cerrar (nada si se reduce el movimiento).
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
  // Primero sale el panel (su propia animación); al terminar, onSalida lo desmonta.
  const cerrarEditor = () => setEditando(false);
  const alternarEditor = () => (editando ? cerrarEditor() : abrirEditor());
  const aviso = useAviso();
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);
  const avance = avanceMision(m);
  const hoyNoToca = m.estado !== 'enviada' && !m.pendienteDesde && !tocaEn(m, new Date());
  // "Diaria · L M Mi J V", "Fin de semana" o "Una vez"
  const frecuencia = m.frecuencia === 'Diaria' ? `Diaria · ${m.dias.join(' ')}` : m.frecuencia;

  // Deslizar a la derecha para aprobar (solo las enviadas). El botón "Aprobar" sigue ahí (WCAG 2.5.7).
  const deslizar = useDeslizarParaAprobar(m.estado === 'enviada', () => aprobar(m));

  return (
    <View>
      {deslizar.activo && (
        <Animated.View style={[styles.fondoAprobar, { opacity: deslizar.fondo }]} accessible={false} importantForAccessibility="no-hide-descendants">
          <Animated.View style={{ transform: [{ scale: deslizar.check }] }}>
            <Icono nombre="checkCirculo" color={palette.blanco} tamano={26} />
          </Animated.View>
          <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Aprobar</Text>
        </Animated.View>
      )}
      <Animated.View
        style={[styles.tarjeta, { transform: [{ translateX: deslizar.x }] }]}
        onLayout={deslizar.onLayout}
        {...deslizar.manejadores}
      >
      <Pressable
        onPress={verDetalle}
        style={({ pressed }) => [styles.filaEntre, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
        accessibilityLabel={`${m.titulo}. ${frecuencia}. Gana ${m.minutos} minutos`}
        accessibilityHint="Abre el detalle de la misión"
      >
        <View style={[styles.fila, { flexShrink: 1 }]}>
          <IconoCategoria icono={m.icono} categoria={m.categoria} tamano={40} />
          <View style={{ flexShrink: 1 }}>
            <Text style={[textTutor.h3, { color: palette.tinta }]}>{m.titulo}</Text>
            {mostrarNino && (
              <Text style={[textTutor.mini, { color: palette.gris }]}>
                {nino.foto ? '' : `${nino.avatar} `}{nino.nombre} · {tiempoRelativo(m.actualizadaEn)}
              </Text>
            )}
            <View style={styles.frecuencia}>
              <Icono nombre="calendario" color={palette.gris} tamano={11} />
              <Text style={[textTutor.mini, { color: palette.gris }]}>{frecuencia}</Text>
            </View>
          </View>
        </View>
        <Text style={styles.minutos}>+{m.minutos} min</Text>
      </Pressable>

      {m.estado === 'enviada' ? (
        <View style={styles.revisar}>
          <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>
            {mostrarNino ? 'Requiere tu visto bueno' : `Requiere tu visto bueno · ${tiempoRelativo(m.actualizadaEn)}`}
          </Text>
          {/* Lo que el niño entregó (foto o "en persona"), para revisarlo antes de aprobar */}
          <EvidenciaTutor mision={m} nombreNino={nino.nombre} />
          {/*
            Dos botones del mismo tamaño con etiquetas cortas y paralelas, en una sola línea.
            Los minutos ya están en la pastilla de arriba; VoiceOver igual los dice en la etiqueta.
          */}
          <View style={styles.acciones}>
            <Pressable
              onPress={() => reprogramar(m)}
              style={({ pressed }) => [styles.accion, styles.accionSecundaria, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              accessibilityLabel={`Reprogramar ${m.titulo} de ${nino.nombre}`}
              accessibilityHint="Vuelve a quedar disponible, sin perder puntos. Ideal para conversarlo."
            >
              <Icono nombre="cambiar" color={palette.verdeOscuro} tamano={13} />
              <Text style={[textTutor.etiqueta, styles.textoAccion, { color: palette.verdeOscuro }]}>Reprogramar</Text>
            </Pressable>
            <Pressable
              onPress={() => aprobar(m)}
              style={({ pressed }) => [styles.accion, styles.aprobar, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              accessibilityLabel={`Aprobar ${m.titulo} de ${nino.nombre}. Suma ${m.minutos} minutos y ${m.xp} XP`}
            >
              <Icono nombre="check" color={palette.blanco} tamano={13} />
              <Text style={[textTutor.etiqueta, styles.textoAccion, { color: palette.blanco }]}>Aprobar</Text>
            </Pressable>
          </View>
        </View>
      ) : m.estado === 'aprobada' ? (
        <View style={styles.aprobada}>
          <TextoConCheck color={palette.esmeraldaOscuro} style={textTutor.etiqueta}>
            Aprobada
          </TextoConCheck>
          <Text style={[textTutor.etiqueta, { color: palette.esmeraldaOscuro }]}>+{m.xp} XP entregados</Text>
        </View>
      ) : hoyNoToca ? (
        // Repetible que hoy no corresponde (el niño no la ve hoy)
        <View style={styles.nota}>
          <Text style={[textTutor.etiqueta, { color: palette.tintaSuave }]}>Hoy no toca</Text>
        </View>
      ) : (
        <View style={{ gap: space.xs }}>
          {m.pendienteDesde && (
            <View style={[styles.nota, { backgroundColor: palette.coralClaro }]}>
              <Icono nombre="acuerdo" color={palette.coralOscuro} tamano={12} />
              <Text style={[textTutor.etiqueta, { color: palette.coralOscuro }]}>
                Pendiente · {desdeDia(m.pendienteDesde).toLowerCase()}
              </Text>
            </View>
          )}
          <View style={styles.filaEntre}>
            <Text style={[textTutor.mini, { color: palette.gris, flexShrink: 1 }]}>
              {m.estado === 'en_curso' ? 'En progreso' : 'Por empezar'}
            </Text>
            <Text style={[textTutor.mini, { color: palette.gris }]}>{avance.porcentaje}%</Text>
          </View>
          <ProgressBar resorte={false}
            progreso={avance.progreso}
            color={palette.verdeOscuro}
            alto={8}
            etiquetaAccesible={`Progreso de ${m.titulo}`}
          />
        </View>
      )}

      {/* Gestión: editar y eliminar, discretos (enlaces de 48 px) */}
      <View style={styles.gestion}>
        <Pressable
          onPress={verDetalle}
          style={[styles.enlace, { marginRight: 'auto' }]}
          accessibilityRole="button"
          accessibilityLabel={`Ver el detalle de ${m.titulo}`}
        >
          <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Ver detalle</Text>
          <Icono nombre="adelante" color={palette.verdeOscuro} tamano={12} />
        </Pressable>
        {m.estado !== 'aprobada' || m.frecuencia !== 'Una vez' ? (
          <Pressable
            onPress={alternarEditor}
            style={styles.enlace}
            accessibilityRole="button"
            accessibilityState={{ expanded: editando }}
            accessibilityLabel={editando ? `Cerrar la edición de ${m.titulo}` : `Editar ${m.titulo}`}
          >
            <Icono nombre={editando ? 'cerrar' : 'lapiz'} color={palette.verdeOscuro} tamano={13} />
            <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>
              {editando ? 'Cerrar edición' : 'Editar'}
            </Text>
          </Pressable>
        ) : null}
        {!editando && (
          <Pressable
            onPress={() => setConfirmarEliminar(true)}
            style={styles.enlace}
            accessibilityRole="button"
            accessibilityLabel={`Eliminar ${m.titulo}`}
            accessibilityHint="Pide confirmación"
          >
            <Icono nombre="basura" color={palette.coralOscuro} tamano={13} />
            <Text style={[textTutor.etiqueta, { color: palette.coralOscuro }]}>Eliminar</Text>
          </Pressable>
        )}
      </View>

      {/* Panel de edición desplegable, dentro de la misma tarjeta */}
      {montado && (
        <EditorMision
          mision={m}
          abierto={editando}
          onCerrar={cerrarEditor}
          onSalida={() => {
            animarAlto();
            setMontado(false);
          }}
        />
      )}

      {/* Confirmación: eliminar no se puede deshacer (WCAG 3.3.4) */}
      <Ventana visible={confirmarEliminar} onCerrar={() => setConfirmarEliminar(false)}>
        <View style={{ gap: space.md }}>
          <Text style={[textTutor.h2, { color: palette.tinta }]} accessibilityRole="header">
            ¿Eliminar "{m.titulo}"?
          </Text>
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
            {nino.nombre} ya no la verá. Lo que ya hizo se mantiene en su historial: no pierde su racha, sus
            insignias ni sus minutos.
          </Text>
          <View style={styles.acciones}>
            <Pressable
              onPress={() => setConfirmarEliminar(false)}
              style={({ pressed }) => [styles.accion, styles.accionSecundaria, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
            >
              <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Cancelar</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setConfirmarEliminar(false);
                enviar({ tipo: 'eliminarMision', misionId: m.id });
                aviso('🗑️', `"${m.titulo}" se eliminó de la lista de ${nino.nombre}.`);
              }}
              style={({ pressed }) => [styles.accion, styles.eliminar, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              accessibilityLabel={`Sí, eliminar ${m.titulo}`}
            >
              <Icono nombre="basura" color={palette.blanco} tamano={13} />
              <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Eliminar</Text>
            </Pressable>
          </View>
        </View>
      </Ventana>
      </Animated.View>
    </View>
  );
}


/**
 * Gesto para aprobar deslizando la tarjeta a la derecha (estilo bandeja de correo).
 * Detrás aparece el verde con un check que crece. Si pasa del 35 % del ancho, la tarjeta sale y se aprueba
 * (vibra de éxito); si no, vuelve a su lugar con suavidad. Solo reacciona a gestos horizontales,
 * así la lista se sigue desplazando hacia arriba y abajo.
 */
function useDeslizarParaAprobar(activo: boolean, alAprobar: () => void) {
  const reducido = useReducedMotion();
  const x = useRef(new Animated.Value(0)).current;
  const ancho = useRef(320);
  const datos = useRef({ activo, alAprobar, reducido });
  datos.current = { activo, alAprobar, reducido };

  const manejadores = useMemo(() => {
    const volver = () => Animated.timing(x, { toValue: 0, duration: 220, easing: Easing.inOut(Easing.ease), useNativeDriver: true }).start();
    return PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => datos.current.activo && g.dx > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderMove: (_, g) => x.setValue(Math.max(0, g.dx)),
      onPanResponderRelease: (_, g) => {
        if (g.dx < ancho.current * 0.35 && g.vx < 0.8) return volver();
        vibrarExito();
        if (datos.current.reducido) {
          x.setValue(0);
          datos.current.alAprobar();
          return;
        }
        Animated.timing(x, { toValue: ancho.current, duration: 200, easing: Easing.in(Easing.ease), useNativeDriver: true }).start(() => {
          datos.current.alAprobar();
          x.setValue(0);
        });
      },
      onPanResponderTerminate: volver,
    }).panHandlers;
  }, [x]);

  return {
    activo,
    x,
    manejadores: activo ? manejadores : {},
    onLayout: (e: LayoutChangeEvent) => {
      ancho.current = e.nativeEvent.layout.width;
    },
    fondo: x.interpolate({ inputRange: [0, 40], outputRange: [0, 1], extrapolate: 'clamp' }),
    check: x.interpolate({ inputRange: [0, 120], outputRange: [0.5, 1.1], extrapolate: 'clamp' }),
  };
}

const styles = StyleSheet.create({
  frecuencia: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: 2 },
  nota: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.xs + 2,
    backgroundColor: palette.campo,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 4,
  },
  gestion: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: space.lg,
    borderTopWidth: 1,
    borderTopColor: palette.campo,
    marginTop: -space.xs,
  },
  enlace: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, minHeight: touch.min, paddingHorizontal: space.xs },
  eliminar: { backgroundColor: palette.coralOscuro, borderWidth: 2, borderColor: palette.coralOscuro },
  fondoAprobar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingLeft: space.lg,
    borderRadius: radius.md,
    backgroundColor: palette.verdeOscuro,
  },
  tarjeta: {
    backgroundColor: palette.blanco,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.md + 2,
    gap: space.md,
  },
  fila: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2 },
  filaEntre: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  icono: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: palette.verdeClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 18 },
  minutos: {
    ...textTutor.etiqueta,
    color: palette.ambarTexto,
    backgroundColor: palette.ambarClaro,
    paddingHorizontal: space.sm + 2,
    paddingVertical: space.xs,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  revisar: {
    backgroundColor: palette.verdeClaro,
    borderWidth: 1,
    borderColor: palette.verdeSuave,
    borderRadius: radius.sm,
    padding: space.md,
    gap: space.sm,
  },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  accion: {
    // Cada botón mide lo que necesita su texto en UNA línea y luego crece para llenar la fila.
    // Si los dos no caben lado a lado (pantalla angosta o letra grande), el segundo baja
    // y ambos ocupan todo el ancho: la palabra nunca se parte (WCAG 1.4.10).
    flexGrow: 1,
    flexBasis: 'auto',
    minHeight: touch.min,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: space.sm,
    // Aire a los lados para que el texto nunca toque el borde.
    paddingHorizontal: space.lg,
  },
  // Sin flexShrink: el texto no se encoge ni se parte; ícono y texto quedan centrados juntos.
  textoAccion: { textAlign: 'center' },
  // Pareja del mismo color: secundaria con borde verde, principal rellena de verde.
  // Ambas llevan borde de 2 px para que midan exactamente lo mismo.
  accionSecundaria: { backgroundColor: palette.blanco, borderWidth: 2, borderColor: palette.verdeOscuro },
  aprobar: { backgroundColor: palette.verdeOscuro, borderWidth: 2, borderColor: palette.verdeOscuro },
  aprobada: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.xs,
    backgroundColor: palette.esmeraldaFondo,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
});
