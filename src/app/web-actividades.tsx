import { ComponentType, Ref, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import type { WebViewMessageEvent, WebViewProps } from 'react-native-webview';
import type { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Icono } from '@/components/ui/Icono';
import { useAviso } from '@/components/ui/Aviso';
import { useFamilia } from '@/lib/familia';
import { useSesionTutor } from '@/lib/sesionTutor';
import {
  actividadDesdeDatosWeb,
  dejarPendiente,
  esDeLaWeb,
  scriptPerfil,
  SCRIPT_ESCUCHAR,
  URL_WEB_GUIKIDD,
  urlBancoWeb,
} from '@/lib/enlaceWeb';
import type { Actividad } from '@/lib/actividades';
import { palette, radius, space, textNino, textTutor, touch } from '@/theme/tokens';
import { Esqueleto } from '@/components/ui/Animados';

// Los tipos de WebView 14 no calzan con React Native 0.88 (sus props quedan como "never"),
// aunque en ejecución funciona igual. Se tipa con sus propias WebViewProps, que sí están bien.
const VistaWeb = WebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebView> }>;

/**
 * Banco de actividades de la web de Guikidd, abierto DENTRO de la app (sube desde abajo).
 * Cuando el tutor toca "Añadir a la app" en una actividad, la web avisa y la actividad llega a
 * "Nueva misión" (ver enlaceWeb.ts). Con "Listo" se vuelve y la última añadida queda cargada.
 *
 * ?nino=id usa su edad y gustos; ?origen=biblioteca hace que "Listo" abra Nueva misión
 * si se añadió algo (desde la Biblioteca no había una Nueva misión detrás).
 *
 * ?modo=nino: la abre el niño desde "Proponer una misión". No pide PIN, se ve con los colores
 * del Modo Niño y lo que añade llega al tutor como propuesta (el tutor decide). Solo navega
 * dentro de la web de Guikidd: los enlaces a otros sitios no se abren (nada de internet libre).
 */
export default function WebActividades() {
  const router = useRouter();
  const aviso = useAviso();
  const params = useLocalSearchParams<{ nino?: string; origen?: string; modo?: string }>();
  const esNino = params.modo === 'nino';
  const { tutor, ninos, ninoActivoId, enviar } = useFamilia();
  const { desbloqueado } = useSesionTutor();
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const [anadidas, setAnadidas] = useState<Actividad[]>([]);
  const web = useRef<WebView>(null);
  // Dirección y perfil se calculan UNA vez: si cambiaran en cada render, la web se recargaría
  // cada vez que llega un mensaje (el mensaje actualiza el estado y vuelve a pintar).
  const [inicio] = useState(() => {
    const n = (params.nino && ninos[params.nino]) || ninos[ninoActivoId];
    return { source: { uri: urlBancoWeb(n) }, perfil: scriptPerfil(tutor.nombre, Object.values(ninos)) };
  });

  if (!desbloqueado && !esNino) return <Redirect href="/pin" />;

  const nino = (params.nino && ninos[params.nino]) || ninos[ninoActivoId];

  // Mensajes de la web: solo se aceptan de la web de Guikidd y con el formato esperado.
  const alRecibir = (e: WebViewMessageEvent) => {
    if (!e.nativeEvent.url.startsWith(URL_WEB_GUIKIDD)) return;
    let mensaje: { tipo?: unknown; nueva?: unknown; actividades?: unknown };
    try {
      mensaje = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (mensaje.tipo !== 'misiones' || !Array.isArray(mensaje.actividades)) return;
    const actividades = mensaje.actividades
      .slice(0, 30)
      .map(actividadDesdeDatosWeb)
      .filter((a): a is Actividad => a !== null);
    enviar({ tipo: 'recibirActividadesWeb', actividades });

    // Recién tocada "Añadir a la app": queda lista para cargarse en Nueva misión.
    const nueva = typeof mensaje.nueva === 'string' ? actividades.find((a) => a.id === `web-${mensaje.nueva}`) : undefined;
    if (nueva && esNino && nino) {
      // El niño no asigna misiones: su elección le llega al tutor como propuesta.
      enviar({ tipo: 'proponerMision', ninoId: nino.id, titulo: nueva.titulo, categoria: nueva.categoria, icono: nueva.icono, actividadId: nueva.id });
      setAnadidas((prev) => [nueva, ...prev.filter((a) => a.id !== nueva.id)]);
      aviso('💡', `¡Le mandamos "${nueva.titulo}" a ${tutor.nombre}!`);
      return;
    }
    if (nueva) {
      dejarPendiente(nueva);
      setAnadidas((prev) => [nueva, ...prev.filter((a) => a.id !== nueva.id)]);
      aviso('📱', `"${nueva.titulo}" llegó a Nueva misión.`);
    }
  };

  const listo = () => {
    if (esNino) {
      if (router.canGoBack()) router.back();
      else router.replace('/nino');
      return;
    }
    if (params.origen === 'biblioteca' && anadidas.length > 0) {
      router.replace({ pathname: '/nueva-mision', params: nino ? { nino: nino.id } : {} });
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/tutor');
    }
  };

  return (
    // Como hoja (modal) iOS ya deja el espacio de arriba: no se suma el del notch.
    <View style={styles.pantalla}>
      {/* Barra: qué es, qué hacer y "Listo" */}
      <View style={styles.barra}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[esNino ? textNino.h3 : textTutor.h3, { color: palette.tinta }]} accessibilityRole="header">
            {esNino ? 'Ideas de Guikidd' : 'Banco de actividades'}
          </Text>
          <Text style={[esNino ? textNino.etiqueta : textTutor.mini, { color: palette.gris }]}>
            {esNino
              ? anadidas.length > 0
                ? `${anadidas.length === 1 ? '1 idea enviada' : `${anadidas.length} ideas enviadas`} a ${tutor.nombre}`
                : `Toca "Añadir a la app" en la que te guste: se la mandamos a ${tutor.nombre}.`
              : anadidas.length > 0
                ? `${anadidas.length === 1 ? '1 actividad añadida' : `${anadidas.length} actividades añadidas`} a Nueva misión`
                : 'Toca "Añadir a la app" en una actividad.'}
          </Text>
        </View>
        <Pressable
          onPress={listo}
          style={({ pressed }) => [styles.listo, esNino && { backgroundColor: palette.lilaOscuro }, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel={esNino ? 'Listo, volver' : anadidas.length > 0 ? 'Listo, volver a Nueva misión' : 'Cerrar el banco de actividades'}
        >
          <Icono nombre="check" color={palette.blanco} tamano={14} />
          <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Listo</Text>
        </Pressable>
      </View>

      {error ? (
        <View style={styles.error}>
          <Text style={[textTutor.h3, { color: palette.tinta, textAlign: 'center' }]}>No pudimos abrir la web</Text>
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave, textAlign: 'center' }]}>
            Revisa tu conexión a internet e intenta otra vez.
          </Text>
          <Pressable
            onPress={() => {
              setError(false);
              setCargando(true);
              web.current?.reload();
            }}
            style={({ pressed }) => [styles.listo, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
          >
            <Icono nombre="cambiar" color={palette.blanco} tamano={14} />
            <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Reintentar</Text>
          </Pressable>
        </View>
      ) : null}

      <VistaWeb
        ref={web}
        style={[styles.web, error && { display: 'none' }]}
        source={inicio.source}
        injectedJavaScriptBeforeContentLoaded={inicio.perfil}
        injectedJavaScript={SCRIPT_ESCUCHAR}
        onMessage={alRecibir}
        // Solo se navega dentro de la web de Guikidd; otros enlaces se abren en Safari.
        onShouldStartLoadWithRequest={(req: ShouldStartLoadRequest) => {
          if (esDeLaWeb(req.url)) return true;
          // El niño no sale a otros sitios; el tutor sí puede abrirlos en Safari.
          if (!esNino) Linking.openURL(req.url).catch(() => {});
          return false;
        }}
        // El aviso de carga se quita cuando la página ya se ve (no espera todas las imágenes).
        onLoadProgress={({ nativeEvent }) => nativeEvent.progress > 0.5 && setCargando(false)}
        onLoadEnd={() => setCargando(false)}
        onError={() => {
          setCargando(false);
          setError(true);
        }}
        allowsBackForwardNavigationGestures
      />

      {cargando && !error && (
        <View style={styles.cargando} pointerEvents="none">
          <Text style={[textTutor.etiqueta, { color: palette.tintaSuave }]} accessibilityRole="progressbar">
            Abriendo el banco de actividades…
          </Text>
          <Esqueleto tarjetas={4} fondo={palette.blanco} relleno={palette.verdeClaro} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: palette.fondo },
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm + 2,
    backgroundColor: palette.blanco,
    borderBottomWidth: 1,
    borderBottomColor: palette.borde,
  },
  listo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs + 2,
    minHeight: touch.min,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: palette.verdeOscuro,
  },
  web: { flex: 1, backgroundColor: palette.fondo },
  // Mientras carga: el esqueleto ocupa el lugar de la web con la forma de sus tarjetas.
  cargando: {
    ...StyleSheet.absoluteFill,
    top: 120,
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    backgroundColor: palette.fondo,
  },
  error: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xl },
});
