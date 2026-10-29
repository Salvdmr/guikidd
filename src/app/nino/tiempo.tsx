import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { IndicadorModoNino } from '@/components/nino/IndicadorModoNino';
import { EncabezadoNino } from '@/components/nino/EncabezadoNino';
import { Icono } from '@/components/ui/Icono';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useAviso } from '@/components/ui/Aviso';
import { useFamilia } from '@/lib/familia';
import { anunciar } from '@/lib/anunciar';
import { AVISO_MS, enPalabras, formatoReloj, restanteMs, TiempoLibre, useAhora } from '@/lib/tiempoLibre';
import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';

/** Minutos que se suman con "+5 min de mi banco". */
const EXTRA = 5;

/**
 * Pantalla "Tu tiempo libre": el reloj del tiempo canjeado.
 * WCAG 2.2.1 (límite de tiempo ajustable): avisa a los 2 minutos, se puede pausar y se puede
 * sumar más tiempo del banco. El reloj no parpadea (2.3.1) y no se anuncia cada segundo
 * (sería ruido para VoiceOver): se anuncia al pausar, seguir y sumar.
 * Sin rojo ni castigo: al terminar se celebra.
 */
export default function Tiempo() {
  const router = useRouter();
  const aviso = useAviso();
  const { ninoActivo: nino, tiempos, enviar } = useFamilia();
  const t = tiempos[nino.id];
  const ahora = useAhora(!!t?.terminaEn);
  // Recuerda qué estaba usando para mostrar el cierre cuando el vigilante termina la sesión.
  const ultimo = useRef<TiempoLibre | null>(null);
  if (t) ultimo.current = t;

  if (!t) {
    return (
      <Screen scroll conPestanas contenidoStyle={styles.contenido}>
        <IndicadorModoNino />
        <EncabezadoNino titulo="Tu tiempo libre" bajada="Aquí verás cuánto te queda." />
        <View style={[styles.tarjeta, { alignItems: 'center' }]}>
          {ultimo.current ? (
            <>
              <Text style={styles.emojiGrande} accessible={false}>
                🌟
              </Text>
              <Text style={[textNino.h2, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
                ¡Se terminó tu tiempo de {ultimo.current.app.nombre}!
              </Text>
              <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
                Lo cuidaste muy bien. Ahora puedes seguir con tus misiones.
              </Text>
            </>
          ) : (
            <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
              No tienes tiempo libre corriendo. Puedes usarlo desde Mis premios.
            </Text>
          )}
          <Pressable
            onPress={() => router.navigate(ultimo.current ? '/nino' : '/nino/premios')}
            style={({ pressed }) => [styles.boton, styles.botonRelleno, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
          >
            <Icono nombre={ultimo.current ? 'misiones' : 'trofeo'} color={palette.blanco} tamano={18} />
            <Text style={[textNino.boton, { color: palette.blanco }]}>
              {ultimo.current ? 'Ir a mis misiones' : 'Ir a mis premios'}
            </Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  const queda = restanteMs(t, ahora);
  const enPausa = !t.terminaEn;
  const casiTermina = queda <= AVISO_MS;
  const puedeSumar = nino.minutos >= EXTRA;

  const alternarPausa = () => {
    enviar({ tipo: enPausa ? 'seguirTiempo' : 'pausarTiempo', ninoId: nino.id });
    anunciar(enPausa ? `Sigue tu tiempo. Quedan ${enPalabras(queda)}.` : `Tiempo en pausa. Quedan ${enPalabras(queda)}.`);
  };

  const sumarTiempo = () => {
    if (!puedeSumar) return;
    enviar({ tipo: 'canjearMinutos', ninoId: nino.id, minutos: EXTRA, app: t.app });
    aviso('➕', `Sumaste ${EXTRA} minutos. Te quedan ${nino.minutos - EXTRA} min en tu banco.`);
  };

  const terminarAntes = () => {
    const devueltos = Math.floor(queda / 60_000);
    enviar({ tipo: 'terminarTiempo', ninoId: nino.id, devolver: true });
    aviso('💾', devueltos > 0 ? `Guardamos ${devueltos} min en tu banco para otro momento.` : '¡Listo! Terminaste tu tiempo.');
  };

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoNino />
      <EncabezadoNino titulo="Tu tiempo libre" bajada="Disfrútalo. Te avisamos antes de que termine." />

      {/* Reloj */}
      <LinearGradient
        colors={casiTermina ? [palette.ambarFondo, palette.ambarClaro] : [palette.lilaClaro, palette.lilaSuave]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.reloj, { borderColor: casiTermina ? palette.ambarBorde : palette.lilaSuave }]}
      >
        <View style={styles.app}>
          <View style={styles.appIcono} accessible={false}>
            <Text style={{ fontSize: 22 }}>{t.app.icono}</Text>
          </View>
          <Text style={[textNino.cuerpoBold, { color: palette.tinta, flexShrink: 1 }]}>{t.app.nombre}</Text>
        </View>

        <View accessible accessibilityLabel={`Quedan ${enPalabras(queda)}${enPausa ? ', en pausa' : ''}`}>
          <Text style={styles.numero}>{formatoReloj(queda)}</Text>
          <Text style={[textNino.etiqueta, styles.centro, { color: palette.tintaSuave }]}>
            {enPausa ? 'En pausa' : 'quedan'}
          </Text>
        </View>

        <View style={{ alignSelf: 'stretch' }}>
          <ProgressBar
            progreso={queda / (t.minutos * 60_000)}
            color={casiTermina ? palette.ambarMedio : palette.lilaOscuro}
            fondo={palette.blancoVelado}
            etiquetaAccesible="Tiempo que queda"
          />
        </View>

        {/* Aviso suave: ámbar, con ícono y texto (nunca rojo) */}
        {casiTermina && (
          <View style={styles.avisoSuave}>
            <Icono nombre="espera" color={palette.ambarOscuro} tamano={16} />
            <Text style={[textNino.etiqueta, { color: palette.ambarTexto, flex: 1 }]}>
              Queda poquito. Ve cerrando con calma.
            </Text>
          </View>
        )}
      </LinearGradient>

      {/* Acciones: pausar o seguir (principal) y sumar tiempo (secundaria) */}
      <View style={styles.acciones}>
        <Pressable
          onPress={alternarPausa}
          style={({ pressed }) => [styles.boton, styles.botonRelleno, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel={enPausa ? 'Seguir mi tiempo' : 'Pausar mi tiempo'}
        >
          <Icono nombre={enPausa ? 'play' : 'pausa'} color={palette.blanco} tamano={18} />
          <Text style={[textNino.boton, { color: palette.blanco }]}>{enPausa ? 'Seguir' : 'Pausar'}</Text>
        </Pressable>
        <Pressable
          onPress={sumarTiempo}
          disabled={!puedeSumar}
          style={({ pressed }) => [styles.boton, styles.botonBorde, !puedeSumar && styles.apagado, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityState={{ disabled: !puedeSumar }}
          accessibilityLabel={`Sumar ${EXTRA} minutos de mi banco`}
          accessibilityHint={`Tienes ${nino.minutos} minutos en tu banco`}
        >
          <Icono nombre="mas" color={puedeSumar ? palette.lilaOscuro : palette.gris} tamano={16} />
          <Text style={[textNino.boton, { color: puedeSumar ? palette.lilaOscuro : palette.gris }]}>{EXTRA} min más</Text>
        </Pressable>
      </View>
      <Text style={[textNino.cuerpo, styles.centro, { color: palette.gris }]}>
        {puedeSumar ? `Tu banco tiene ${nino.minutos} min.` : `Tu banco tiene ${nino.minutos} min. Completa una misión para sumar más.`}
      </Text>

      {/* Terminar antes: lo que no usó vuelve al banco (nada se pierde) */}
      <Pressable
        onPress={terminarAntes}
        style={styles.enlace}
        accessibilityRole="button"
        accessibilityLabel="Terminé antes. Guardar lo que me queda en mi banco"
      >
        <Icono nombre="checkCirculo" color={palette.lilaOscuro} tamano={16} />
        <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Terminé antes · guardar lo que queda</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  centro: { textAlign: 'center' },
  tarjeta: {
    backgroundColor: palette.blanco,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.lg,
    gap: space.md,
    ...sombra,
  },
  emojiGrande: { fontSize: 44 },
  reloj: {
    borderRadius: 30,
    borderWidth: 2,
    padding: space.lg + 4,
    alignItems: 'center',
    gap: space.md,
    ...sombra,
  },
  app: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: palette.blancoVelado,
    borderRadius: radius.pill,
    paddingVertical: space.xs,
    paddingLeft: space.xs,
    paddingRight: space.md,
  },
  appIcono: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numero: {
    fontFamily: textNino.display.fontFamily,
    fontSize: 64,
    lineHeight: 72,
    color: palette.tinta,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  avisoSuave: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: palette.blancoVelado,
    borderRadius: radius.sm,
    padding: space.md,
  },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  boton: {
    flexGrow: 1,
    flexBasis: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min + 8,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    borderWidth: 2,
    borderColor: palette.lilaOscuro,
  },
  botonRelleno: { backgroundColor: palette.lilaOscuro, alignSelf: 'stretch' },
  botonBorde: { backgroundColor: palette.blanco },
  apagado: { borderColor: palette.bordeControl },
  enlace: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min,
  },
});
