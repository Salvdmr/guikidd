import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icono } from '@/components/ui/Icono';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useAccionesTutor } from '@/components/tutor/useAccionesTutor';
import { avanceMision } from '@/lib/familia';
import { tiempoRelativo } from '@/lib/tiempo';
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
  const { aprobar, reprogramar } = useAccionesTutor();
  const avance = avanceMision(m);

  return (
    <View style={styles.tarjeta}>
      <View style={styles.filaEntre}>
        <View style={[styles.fila, { flexShrink: 1 }]}>
          <View style={styles.icono} accessible={false}>
            <Text style={styles.emoji}>{m.icono}</Text>
          </View>
          <View style={{ flexShrink: 1 }}>
            <Text style={[textTutor.h3, { color: palette.tinta }]}>{m.titulo}</Text>
            {mostrarNino && (
              <Text style={[textTutor.mini, { color: palette.gris }]}>
                {nino.avatar} {nino.nombre} · {tiempoRelativo(m.actualizadaEn)}
              </Text>
            )}
          </View>
        </View>
        <Text style={styles.minutos}>+{m.minutos} min</Text>
      </View>

      {m.estado === 'enviada' ? (
        <View style={styles.revisar}>
          <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>
            {mostrarNino ? 'Requiere tu visto bueno' : `Requiere tu visto bueno · ${tiempoRelativo(m.actualizadaEn)}`}
          </Text>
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
          <Text style={[textTutor.etiqueta, { color: palette.esmeraldaOscuro }]}>✓ Aprobada</Text>
          <Text style={[textTutor.etiqueta, { color: palette.esmeraldaOscuro }]}>+{m.xp} XP entregados</Text>
        </View>
      ) : (
        <View style={{ gap: space.xs }}>
          <View style={styles.filaEntre}>
            <Text style={[textTutor.mini, { color: palette.gris, flexShrink: 1 }]}>
              {m.estado === 'en_curso' ? 'En progreso' : 'Por empezar'} · {m.validacion}
            </Text>
            <Text style={[textTutor.mini, { color: palette.gris }]}>{avance.porcentaje}%</Text>
          </View>
          <ProgressBar
            progreso={avance.progreso}
            color={palette.verdeOscuro}
            alto={8}
            etiquetaAccesible={`Progreso de ${m.titulo}`}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: palette.blanco,
    borderRadius: radius.md,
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
