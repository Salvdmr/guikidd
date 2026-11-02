import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { IndicadorModoNino } from '@/components/nino/IndicadorModoNino';
import { Icono, NombreIcono } from '@/components/ui/Icono';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Ventana } from '@/components/ui/Ventana';
import { Pastilla } from '@/components/nino/Pastilla';
import { avanceMision, useFamilia } from '@/lib/familia';
import { detenerVoz, leerEnVoz } from '@/lib/audioguia';
import { anunciar } from '@/lib/anunciar';
import {EstadoMision, Mision } from '@/lib/datos';
import { colorCategoria, palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';

/** Estado de la misión: ícono + texto corto (no solo color, WCAG 1.4.1). Mismos textos que las tarjetas. */
const ESTADOS: Record<EstadoMision, { icono: NombreIcono; texto: string; fondo: string; color: string }> = {
  disponible: { icono: 'nuevo', texto: 'Por empezar', fondo: palette.lilaClaro, color: palette.lilaOscuro },
  en_curso: { icono: 'play', texto: 'La estás haciendo', fondo: palette.lilaClaro, color: palette.lilaOscuro },
  enviada: { icono: 'espera', texto: 'Esperando a', fondo: palette.ambarClaro, color: palette.ambarOscuro }, // + nombre del tutor
  aprobada: { icono: 'checkCirculo', texto: '¡Cumplida!', fondo: palette.esmeraldaClaro, color: palette.esmeraldaOscuro },
};

/**
 * Pantalla 3 — Detalle de misión: audioguía, pasos, dato explorador y "Marcar como listo".
 * Mismo estilo que el resto del Modo Niño: sin emojis en los textos, estados con ícono + texto,
 * premios con pastillas (XP ámbar, minutos verde) y botones borde/relleno.
 * El niño puede DESHACER el envío mientras el tutor no lo haya revisado.
 */
export function DetalleMision({ mision: m, enPestana = false }: { mision: Mision; /** Dentro de la pestaña "En curso" (la barra ya cuida el borde de abajo). */ enPestana?: boolean }) {
  const router = useRouter();
  const { tutor, enviar } = useFamilia();
  const [enviadaVisible, setEnviadaVisible] = useState(false);
  const avance = avanceMision(m);
  const enviada = m.estado === 'enviada';
  const aprobada = m.estado === 'aprobada';
  const bloqueada = enviada || aprobada;
  const indiceActual = m.pasos.findIndex((p) => !p.hecho);
  const e = m.estado === 'enviada' ? { ...ESTADOS.enviada, texto: `Esperando a ${tutor.nombre}` } : ESTADOS[m.estado];

  // Si el niño sale de la misión, la voz se calla.
  useEffect(() => () => detenerVoz(), [m.id]);

  const marcarListo = () => {
    enviar({ tipo: 'enviarMision', misionId: m.id });
    setEnviadaVisible(true);
    // Mensaje de estado para VoiceOver (WCAG 4.1.3).
    anunciar(`¡Listo! Tu misión se envió a ${tutor.nombre}. Cuando la apruebe, ganas ${m.xp} XP y ${m.minutos} minutos.`);
  };

  const deshacer = () => {
    enviar({ tipo: 'deshacerEnvio', misionId: m.id });
    setEnviadaVisible(false);
    anunciar('Envío deshecho. Puedes seguir con tu misión.');
  };

  return (
    <Screen scroll conPestanas={enPestana} contenidoStyle={styles.contenido}>
      <IndicadorModoNino />

      {/* Barra superior: volver a la izquierda y estado a la derecha */}
      <View style={styles.barra}>
        <Pressable
          onPress={() => router.navigate('/nino')}
          style={styles.volver}
          accessibilityRole="button"
          accessibilityLabel="Volver a misiones"
          hitSlop={8}
        >
          <Icono nombre="atras" color={palette.lilaOscuro} tamano={13} />
          <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Misiones</Text>
        </Pressable>
        <View style={[styles.estado, { backgroundColor: e.fondo }]} accessible accessibilityLabel={`Estado: ${e.texto}`}>
          <Icono nombre={e.icono} color={e.color} tamano={14} />
          <Text style={[textNino.mini, { color: e.color }]}>{e.texto}</Text>
        </View>
      </View>

      {/* Tarjeta principal */}
      <LinearGradient colors={[colorCategoria[m.categoria].fondo, palette.blanco]} style={styles.hero}>
        <View style={[styles.iconoGrande, { borderColor: colorCategoria[m.categoria].borde }]} accessible={false}>
          <Text style={{ fontSize: 40 }}>{m.icono}</Text>
        </View>
        <Text style={[textNino.h1, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
          {m.titulo}
        </Text>
        <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>{m.subtitulo}</Text>
        <View
          style={styles.premios}
          accessible
          accessibilityLabel={`Ganas ${m.xp} XP y ${m.minutos} minutos de pantalla`}
        >
          <Pastilla tipo="xp" texto={`+${m.xp} XP`} />
          <Pastilla tipo="minutos" texto={`+${m.minutos} min`} />
        </View>
        <Pressable
          onPress={() => leerEnVoz(m.audio)}
          style={({ pressed }) => [styles.boton, styles.botonBorde, styles.botonAncho, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel="Escuchar las instrucciones por voz"
        >
          <Icono nombre="parlante" color={palette.lilaOscuro} tamano={16} />
          <Text style={[textNino.boton, { color: palette.lilaOscuro }]}>Escuchar instrucciones</Text>
        </Pressable>
      </LinearGradient>

      {/* Pasos con el mismo código visual que la tarjeta "En curso": ✓ hecho · número actual · número pendiente */}
      <View style={styles.seccion}>
        <View>
          <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
            Pasos
          </Text>
          <Text style={[textNino.cuerpo, { color: palette.gris }]}>
            {bloqueada ? 'Ya no puedes cambiar los pasos.' : 'Toca un paso cuando lo termines.'}
          </Text>
        </View>

        <View style={styles.progreso}>
          <View style={styles.filaEntre}>
            <Text style={[textNino.etiqueta, { color: palette.tintaSuave }]}>{avance.texto}</Text>
            <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>{avance.porcentaje}%</Text>
          </View>
          <ProgressBar progreso={avance.progreso} alto={10} etiquetaAccesible="Progreso de la misión" />
        </View>

        {m.pasos.map((p, i) => {
          const actual = !bloqueada && i === indiceActual;
          return (
            <Pressable
              key={p.id}
              onPress={() => enviar({ tipo: 'alternarPaso', misionId: m.id, pasoId: p.id })}
              disabled={bloqueada}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: p.hecho, disabled: bloqueada }}
              accessibilityLabel={`Paso ${i + 1}: ${p.texto}`}
              style={[styles.paso, p.hecho ? styles.pasoHecho : actual ? styles.pasoActual : styles.pasoPendiente]}
            >
              <View style={[styles.circulo, p.hecho ? styles.circuloHecho : actual ? styles.circuloActual : styles.circuloPendiente]}>
                {p.hecho ? (
                  <Icono nombre="check" color={palette.blanco} tamano={14} />
                ) : (
                  <Text style={[textNino.etiqueta, { color: actual ? palette.ambarProfundo : palette.lilaOscuro }]}>{i + 1}</Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[textNino.cuerpoBold, { color: p.hecho ? palette.tintaSuave : palette.tinta }]}>{p.texto}</Text>
                <Text
                  style={[
                    textNino.mini,
                    { color: p.hecho ? palette.esmeraldaOscuro : actual ? palette.lilaOscuro : palette.gris },
                  ]}
                >
                  {p.hecho ? 'Hecho' : actual ? 'Ahora' : 'Después'}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Dato explorador */}
      <View style={styles.dato}>
        <View style={styles.datoIcono}>
          <Icono nombre="nuevo" color={palette.ambarOscuro} tamano={16} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[textNino.cuerpoBold, { color: palette.ambarProfundo }]}>Dato explorador</Text>
          <Text style={[textNino.cuerpo, { color: palette.ambarProfundo }]}>{m.dato}</Text>
        </View>
      </View>

      {/* Acción final según el estado */}
      {enviada ? (
        <View style={[styles.aviso, { backgroundColor: palette.ambarFondo, borderColor: palette.ambarSuave }]}>
          <View style={styles.avisoCabecera}>
            <Icono nombre="espera" color={palette.ambarOscuro} tamano={18} />
            <Text style={[textNino.h3, { color: palette.ambarProfundo }]}>Esperando a {tutor.nombre}</Text>
          </View>
          <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>Cuando {tutor.nombre} la apruebe, ganas:</Text>
          <View style={styles.premiosIzquierda}>
            <Pastilla tipo="xp" texto={`+${m.xp} XP`} />
            <Pastilla tipo="minutos" texto={`+${m.minutos} min`} />
          </View>
          {/* Deshacer: solo mientras el tutor no la haya revisado */}
          <Pressable
            onPress={deshacer}
            style={({ pressed }) => [styles.boton, styles.botonBorde, styles.botonAncho, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel="Deshacer envío"
            accessibilityHint={`La misión vuelve a tu lista para que sigas. Solo antes de que ${tutor.nombre} la revise.`}
          >
            <Icono nombre="deshacer" color={palette.lilaOscuro} tamano={16} />
            <Text style={[textNino.boton, { color: palette.lilaOscuro }]}>Deshacer envío</Text>
          </Pressable>
        </View>
      ) : aprobada ? (
        <View style={[styles.aviso, { backgroundColor: palette.esmeraldaFondo, borderColor: palette.esmeraldaBorde }]}>
          <View style={styles.avisoCabecera}>
            <Icono nombre="checkCirculo" color={palette.esmeraldaOscuro} tamano={18} />
            <Text style={[textNino.h3, { color: palette.esmeraldaOscuro }]}>¡Misión cumplida!</Text>
          </View>
          <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>{tutor.nombre} la aprobó. Ya sumaste:</Text>
          <View style={styles.premiosIzquierda}>
            <Pastilla tipo="xp" texto={`+${m.xp} XP`} />
            <Pastilla tipo="minutos" texto={`+${m.minutos} min`} />
          </View>
        </View>
      ) : (
        <Pressable
          onPress={marcarListo}
          style={({ pressed }) => [styles.boton, styles.botonRelleno, styles.botonAncho, styles.botonGrande, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel="Marcar como listo"
          accessibilityHint={`Envía la misión a ${tutor.nombre} para que la revise`}
        >
          <Icono nombre="checkCirculo" color={palette.blanco} tamano={18} />
          <Text style={[textNino.boton, { color: palette.blanco }]}>Marcar como listo</Text>
        </Pressable>
      )}

      <VentanaEnviada
        visible={enviadaVisible}
        mision={m}
        onCerrar={() => setEnviadaVisible(false)}
        onVerPremio={() => {
          setEnviadaVisible(false);
          router.replace({ pathname: '/celebracion', params: { id: String(m.id) } });
        }}
        onVolver={() => {
          setEnviadaVisible(false);
          router.navigate('/nino');
        }}
        onDeshacer={deshacer}
      />
    </Screen>
  );
}

/** Pantalla 4 — "¡Listo! Se la enviaste a Ana". */
function VentanaEnviada({
  visible,
  mision: m,
  onCerrar,
  onVerPremio,
  onVolver,
  onDeshacer,
}: {
  visible: boolean;
  mision: Mision;
  onCerrar: () => void;
  onVerPremio: () => void;
  onVolver: () => void;
  onDeshacer: () => void;
}) {
  const { tutor } = useFamilia();
  return (
    <Ventana visible={visible} onCerrar={onCerrar}>
      <View style={styles.ventana}>
        <View style={styles.checkGrande}>
          <Icono nombre="check" color={palette.blanco} tamano={28} />
        </View>
        <Text style={[textNino.h1, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
          ¡Listo! Se la enviaste a {tutor.nombre}
        </Text>
        <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
          {tutor.nombre} va a revisar <Text style={{ fontFamily: textNino.cuerpoBold.fontFamily }}>"{m.titulo}"</Text>.
          Mientras tanto, puedes elegir otra aventura.
        </Text>

        <View
          style={styles.recompensa}
          accessible
          accessibilityLabel={`Cuando ${tutor.nombre} la apruebe, ganas ${m.xp} XP y ${m.minutos} minutos`}
        >
          <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>Cuando {tutor.nombre} la apruebe, ganas:</Text>
          <View style={styles.premios}>
            <Pastilla tipo="xp" texto={`+${m.xp} XP`} />
            <Pastilla tipo="minutos" texto={`+${m.minutos} min`} />
          </View>
        </View>

        {/* Mismo par de botones que en toda la app: secundario con borde, principal relleno */}
        <View style={styles.acciones}>
          <Pressable
            onPress={onVolver}
            style={({ pressed }) => [styles.boton, styles.botonBorde, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
          >
            <Icono nombre="misiones" color={palette.lilaOscuro} tamano={15} />
            <Text style={[textNino.boton, { color: palette.lilaOscuro }]}>Misiones</Text>
          </Pressable>
          <Pressable
            onPress={onVerPremio}
            style={({ pressed }) => [styles.boton, styles.botonRelleno, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel="Ver mi premio"
          >
            <Icono nombre="trofeo" color={palette.blanco} tamano={15} />
            <Text style={[textNino.boton, { color: palette.blanco }]}>Ver premio</Text>
          </Pressable>
        </View>

        {/* Por si el niño se equivocó al enviar */}
        <Pressable onPress={onDeshacer} style={styles.enlace} accessibilityRole="button" accessibilityLabel="Me equivoqué, deshacer envío">
          <Icono nombre="deshacer" color={palette.lilaOscuro} tamano={13} />
          <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Me equivoqué, deshacer</Text>
        </Pressable>
      </View>
    </Ventana>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  centro: { textAlign: 'center' },
  filaEntre: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  barra: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  volver: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, minHeight: touch.min },
  estado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    paddingHorizontal: space.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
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
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
    ...sombra,
    shadowOpacity: 0.12,
  },
  premios: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.xs + 2 },
  premiosIzquierda: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2 },
  seccion: { gap: space.md },
  progreso: {
    backgroundColor: palette.blanco,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.md + 2,
    gap: space.sm,
  },
  paso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    minHeight: touch.min + 16,
  },
  pasoHecho: { backgroundColor: palette.esmeraldaFondo, borderColor: palette.esmeraldaBorde },
  // El paso actual se distingue con borde grueso morado, además del número en amarillo.
  pasoActual: { backgroundColor: palette.blanco, borderColor: palette.lilaOscuro, borderWidth: 2 },
  pasoPendiente: { backgroundColor: palette.blanco, borderColor: palette.borde },
  circulo: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  circuloHecho: { backgroundColor: palette.esmeraldaOscuro, borderColor: palette.esmeraldaOscuro },
  circuloActual: { backgroundColor: palette.ambarBorde, borderColor: palette.ambarBorde },
  circuloPendiente: { backgroundColor: palette.blanco, borderColor: palette.lilaOscuro },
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
  datoIcono: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.ambarClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aviso: { borderWidth: 2, borderRadius: radius.md, padding: space.lg, gap: space.sm },
  avisoCabecera: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  // Botones de la app: mismo alto, borde de 2 px; miden lo que pide su texto y se apilan si no caben.
  boton: {
    flexGrow: 1,
    flexBasis: 'auto',
    minHeight: touch.min,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderWidth: 2,
    borderColor: palette.lilaOscuro,
  },
  botonAncho: { alignSelf: 'stretch', flexGrow: 0, marginTop: space.xs },
  botonGrande: { minHeight: touch.min + 12 },
  botonBorde: { backgroundColor: palette.blanco },
  botonRelleno: { backgroundColor: palette.lilaOscuro },
  ventana: { alignItems: 'center', gap: space.md },
  checkGrande: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: palette.lilaOscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recompensa: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: palette.lilaClaro,
    borderRadius: radius.md,
    padding: space.md,
  },
  acciones: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  enlace: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, minHeight: touch.min },
});
