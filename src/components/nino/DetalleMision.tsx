import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { IndicadorModoNino } from '@/components/nino/IndicadorModoNino';
import { Icono } from '@/components/ui/Icono';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Ventana } from '@/components/ui/Ventana';
import { Pastilla } from '@/components/nino/Pastilla';
import { avanceMision, useFamilia } from '@/lib/familia';
import { detenerVoz, leerEnVoz } from '@/lib/audioguia';
import { anunciar } from '@/lib/anunciar';
import { Mision, TUTOR } from '@/lib/datos';
import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';

/** Pantalla 3 — Detalle de misión: audioguía, pasos, dato explorador y "Marcar como listo". */
export function DetalleMision({ mision: m }: { mision: Mision }) {
  const router = useRouter();
  const { enviar } = useFamilia();
  const [enviadaVisible, setEnviadaVisible] = useState(false);
  const avance = avanceMision(m);
  const enviada = m.estado === 'enviada';
  const aprobada = m.estado === 'aprobada';

  // Si el niño sale de la misión, la voz se calla.
  useEffect(() => () => detenerVoz(), [m.id]);

  const marcarListo = () => {
    enviar({ tipo: 'enviarMision', misionId: m.id });
    setEnviadaVisible(true);
    // Mensaje de estado para VoiceOver (WCAG 4.1.3).
    anunciar(`¡Listo! Tu misión se envió a ${TUTOR.nombre}. Cuando la apruebe, ganas ${m.xp} XP y ${m.minutos} minutos.`);
  };

  const estado = aprobada
    ? { texto: '✅ Misión aprobada', tipo: 'esmeralda' as const }
    : enviada
      ? { texto: '⏳ Enviada a tutor', tipo: 'ambar' as const }
      : { texto: '● Misión en curso', tipo: 'lila' as const };

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoNino />

      <View style={styles.barra}>
        <Pressable
          onPress={() => router.navigate('/nino')}
          style={styles.volver}
          accessibilityRole="button"
          accessibilityLabel="Volver a misiones"
        >
          <Icono nombre="atras" color={palette.lilaOscuro} tamano={12} />
          <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Misiones</Text>
        </Pressable>
        <Pastilla tipo={estado.tipo} texto={estado.texto} />
      </View>

      {/* Tarjeta principal con audioguía */}
      <LinearGradient colors={[palette.lilaClaro, palette.blanco]} style={styles.hero}>
        <View style={styles.iconoGrande}>
          <Text style={{ fontSize: 40 }}>{m.icono}</Text>
          <Pressable
            onPress={() => leerEnVoz(m.audio)}
            style={styles.parlante}
            accessibilityRole="button"
            accessibilityLabel="Escuchar audioguía"
            hitSlop={6}
          >
            <Icono nombre="parlante" color={palette.blanco} tamano={14} />
          </Pressable>
        </View>

        <View style={styles.etiquetas}>
          <Pastilla tipo="xp" texto={`⚡ +${m.xp} XP`} />
          <Pastilla tipo="minutos" texto={`⏱️ +${m.minutos} min de pantalla`} />
        </View>

        <Text style={[textNino.h1, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
          {m.titulo}
        </Text>
        <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>{m.subtitulo}</Text>

        <Pressable
          onPress={() => leerEnVoz(m.audio)}
          style={styles.botonVoz}
          accessibilityRole="button"
          accessibilityLabel="Escuchar instrucciones por voz"
        >
          <Icono nombre="audifonos" color={palette.lila} tamano={15} />
          <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Escuchar instrucciones por voz</Text>
        </Pressable>

        <View style={styles.cajaProgreso}>
          <View style={styles.filaEntre}>
            <Text style={[textNino.etiqueta, { color: palette.tintaSuave }]}>🎯 {avance.texto}</Text>
            <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>{avance.porcentaje}% completado</Text>
          </View>
          <ProgressBar progreso={avance.progreso} alto={12} etiquetaAccesible="Progreso de la misión" />
        </View>
      </LinearGradient>

      {/* Pasos */}
      <View style={{ gap: space.sm + 2 }}>
        <View style={styles.filaEntre}>
          <Text style={[textNino.h3, { color: palette.tinta }]} accessibilityRole="header">
            Pasos para completar
          </Text>
          <Text style={[textNino.mini, { color: palette.gris }]}>Toca un paso para marcarlo</Text>
        </View>
        {m.pasos.map((p, i) => (
          <Pressable
            key={p.id}
            onPress={() => enviar({ tipo: 'alternarPaso', misionId: m.id, pasoId: p.id })}
            disabled={enviada || aprobada}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: p.hecho, disabled: enviada || aprobada }}
            accessibilityLabel={`Paso ${i + 1}: ${p.texto}`}
            style={[styles.paso, p.hecho ? styles.pasoHecho : styles.pasoPendiente]}
          >
            <View style={[styles.circulo, { backgroundColor: p.hecho ? palette.esmeraldaOscuro : palette.lilaClaro }]}>
              {p.hecho ? (
                <Icono nombre="check" color={palette.blanco} tamano={13} />
              ) : (
                <Text style={[textNino.cuerpoBold, { color: palette.lilaOscuro }]}>•</Text>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  textNino.cuerpoBold,
                  { fontSize: 16, color: p.hecho ? palette.gris : palette.tinta },
                  p.hecho && styles.tachado,
                ]}
              >
                {i + 1}. {p.texto}
              </Text>
              <Text style={[textNino.mini, { color: p.hecho ? palette.esmeraldaOscuro : palette.lilaOscuro }]}>
                {p.hecho ? 'Completado con éxito' : 'Toca cuando lo termines'}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>

      {/* Dato explorador */}
      <View style={styles.dato}>
        <Text style={{ fontSize: 24 }}>💡</Text>
        <Text style={[textNino.etiqueta, { flex: 1, color: palette.ambarProfundo }]}>
          <Text style={{ fontFamily: textNino.h3.fontFamily }}>Dato explorador: </Text>
          {m.dato}
        </Text>
      </View>

      {/* Acción final: el botón desaparece cuando ya se envió */}
      {enviada ? (
        <View style={[styles.aviso, { backgroundColor: palette.lilaClaro, borderColor: palette.lilaSuave }]}>
          <Text style={[textNino.cuerpoBold, { color: palette.lilaOscuro }]}>⏳ ¡Enviado a tu tutor {TUTOR.nombre}!</Text>
          <Text style={[textNino.etiqueta, styles.centro, { color: palette.tintaSuave }]}>
            En cuanto {TUTOR.nombre} lo apruebe con un toque, recibirás tus +{m.minutos} min y +{m.xp} XP.
          </Text>
          <Pressable
            onPress={() => router.replace('/tutor/validar')}
            style={styles.irTutor}
            accessibilityRole="button"
          >
            <Text style={[textNino.etiqueta, { color: palette.blanco }]}>Ir al Modo Tutor para aprobar ahora →</Text>
          </Pressable>
        </View>
      ) : aprobada ? (
        <View style={[styles.aviso, { backgroundColor: palette.esmeraldaFondo, borderColor: palette.esmeraldaBorde }]}>
          <Text style={[textNino.h3, { color: palette.esmeraldaOscuro }]}>🎉 ¡Misión aprobada por {TUTOR.nombre}!</Text>
          <Text style={[textNino.etiqueta, { color: palette.esmeraldaOscuro }]}>
            Ya sumaste +{m.minutos} min y +{m.xp} XP a tu banco.
          </Text>
        </View>
      ) : (
        <Pressable
          onPress={marcarListo}
          style={({ pressed }) => [styles.listo, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel="Marcar como listo"
          accessibilityHint={`Envía la misión a ${TUTOR.nombre} para que la revise`}
        >
          <Icono nombre="checkCirculo" color={palette.blanco} tamano={18} />
          <Text style={[textNino.boton, { color: palette.blanco }]}>Marcar como listo ✓</Text>
        </Pressable>
      )}

      <VentanaEnviada
        visible={enviadaVisible}
        mision={m}
        onCerrar={() => setEnviadaVisible(false)}
        onVerRecompensa={() => {
          setEnviadaVisible(false);
          router.push({ pathname: '/nino/celebracion', params: { id: String(m.id) } });
        }}
        onVolver={() => {
          setEnviadaVisible(false);
          router.navigate('/nino');
        }}
      />
    </Screen>
  );
}

/** Pantalla 4 — "¡Listo! Enviado a tutor". */
function VentanaEnviada({
  visible,
  mision: m,
  onCerrar,
  onVerRecompensa,
  onVolver,
}: {
  visible: boolean;
  mision: Mision;
  onCerrar: () => void;
  onVerRecompensa: () => void;
  onVolver: () => void;
}) {
  return (
    <Ventana visible={visible} onCerrar={onCerrar}>
      <View style={{ alignItems: 'center' }}>
        <View style={styles.checkGrande}>
          <Icono nombre="check" color={palette.blanco} tamano={28} />
        </View>
        <Text style={[textNino.h1, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
          ¡Listo! Enviado a tutor 🎉
        </Text>
        <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave, marginTop: space.sm }]}>
          Le avisamos a <Text style={{ color: palette.tinta, fontFamily: textNino.h3.fontFamily }}>{TUTOR.nombre}</Text>{' '}
          para que revise tu misión de{' '}
          <Text style={{ color: palette.lilaOscuro, fontFamily: textNino.h3.fontFamily }}>"{m.titulo}"</Text>. ¡Mientras
          tanto, puedes relajarte o elegir otra aventura!
        </Text>
      </View>

      <View style={styles.recompensa}>
        <View style={styles.filaEntre}>
          <Text style={[textNino.mini, { color: palette.gris }]}>RECOMPENSA EN CAMINO</Text>
          <Pastilla tipo="ambar" texto="⏳ Pendiente" />
        </View>
        <View style={styles.premios}>
          <View style={styles.premio}>
            <Text style={{ fontSize: 20 }}>⚡</Text>
            <View>
              <Text style={[textNino.cuerpoBold, { color: palette.ambarMedio }]}>+{m.xp} XP</Text>
              <Text style={[textNino.mini, { color: palette.gris }]}>Nivel explorador</Text>
            </View>
          </View>
          <View style={styles.premio}>
            <Text style={{ fontSize: 20 }}>⏱️</Text>
            <View>
              <Text style={[textNino.cuerpoBold, { color: palette.esmeraldaOscuro }]}>+{m.minutos} min</Text>
              <Text style={[textNino.mini, { color: palette.gris }]}>Tiempo libre</Text>
            </View>
          </View>
        </View>
      </View>

      <Pressable onPress={onVerRecompensa} style={styles.listo} accessibilityRole="button">
        <Text style={[textNino.boton, { color: palette.blanco }]}>⭐ Ver vista previa de recompensa</Text>
      </Pressable>
      <Pressable onPress={onVolver} style={styles.secundario} accessibilityRole="button">
        <Text style={[textNino.cuerpoBold, { color: palette.gris }]}>Volver a misiones</Text>
      </Pressable>
    </Ventana>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  barra: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  volver: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    backgroundColor: palette.lilaClaro,
    paddingHorizontal: space.md,
    minHeight: touch.min,
    borderRadius: radius.sm,
  },
  hero: {
    borderRadius: 30,
    padding: space.lg + 4,
    alignItems: 'center',
    gap: space.sm,
    borderWidth: 1,
    borderColor: palette.lilaSuave,
  },
  iconoGrande: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
    ...sombra,
    shadowOpacity: 0.12,
  },
  parlante: {
    position: 'absolute',
    right: -8,
    bottom: -8,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.lila,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra,
    shadowOpacity: 0.2,
  },
  etiquetas: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap', justifyContent: 'center' },
  centro: { textAlign: 'center' },
  botonVoz: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: touch.min,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.lilaSuave,
    marginTop: space.xs,
  },
  cajaProgreso: {
    alignSelf: 'stretch',
    backgroundColor: palette.blanco,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.campo,
    padding: space.md + 2,
    gap: space.sm,
    marginTop: space.sm,
  },
  filaEntre: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  paso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md + 2,
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    minHeight: touch.min + 16,
  },
  pasoHecho: { backgroundColor: palette.esmeraldaFondo, borderColor: palette.esmeraldaBorde },
  pasoPendiente: { backgroundColor: palette.blanco, borderColor: palette.borde },
  circulo: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tachado: { textDecorationLine: 'line-through' },
  dato: {
    flexDirection: 'row',
    gap: space.md,
    alignItems: 'flex-start',
    backgroundColor: palette.ambarFondo,
    borderWidth: 1,
    borderColor: palette.ambarSuave,
    borderRadius: radius.md,
    padding: space.lg,
  },
  aviso: { borderWidth: 2, borderRadius: radius.md, padding: space.lg, alignItems: 'center', gap: space.xs },
  irTutor: {
    marginTop: space.sm,
    backgroundColor: palette.verdeOscuro,
    borderRadius: radius.sm,
    paddingHorizontal: space.lg,
    minHeight: touch.min,
    justifyContent: 'center',
  },
  listo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min + 12,
    borderRadius: radius.md,
    backgroundColor: palette.lilaOscuro,
    paddingHorizontal: space.lg,
    ...sombra,
    shadowOpacity: 0.18,
  },
  secundario: { minHeight: touch.min, alignItems: 'center', justifyContent: 'center', marginTop: space.xs },
  checkGrande: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: palette.lila,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.lg,
  },
  recompensa: {
    backgroundColor: palette.lilaClaro,
    borderWidth: 1,
    borderColor: palette.lilaSuave,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.sm,
    marginVertical: space.lg,
  },
  premios: { flexDirection: 'row', gap: space.sm },
  premio: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: palette.blanco,
    borderRadius: radius.sm,
    padding: space.sm + 2,
  },
});
