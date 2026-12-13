import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Icono } from '@/components/ui/Icono';
import { Boton } from '@/components/ui/Boton';
import { EncabezadoTutor, ElegirNinoTutor, IndicadorModoTutor, SeccionTutor, SegmentosTutor } from '@/components/tutor/Comunes';
import { useFamilia } from '@/lib/familia';
import { useSesionTutor } from '@/lib/sesionTutor';
import { anunciar } from '@/lib/anunciar';
import { APPS_CONOCIDAS, AppOcio, BLOQUE_POR_GANAR } from '@/lib/datos';
import { colors, palette, radius, space, textTutor, touch } from '@/theme/tokens';

type Telefono = 'iphone' | 'android';

/** "YouTube y Roblox", "YouTube, Roblox y TikTok". */
function enLista(nombres: string[]) {
  if (nombres.length <= 1) return nombres[0] ?? 'esas apps';
  return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
}

/**
 * Apps por ganar: el tutor elige las apps que más usa cada niño. En el Modo Niño se ven como
 * "por ganar" y se abren con minutos ganados (bloques de 15 min).
 * Guikidd no puede bloquear otras apps por sí sola: el bloqueo real lo hace el teléfono,
 * con Tiempo en pantalla (iPhone) o Google Family Link (Android). Esta pantalla guía esos pasos.
 */
export default function AppsPorGanar() {
  const router = useRouter();
  const params = useLocalSearchParams<{ nino?: string }>();
  const { desbloqueado } = useSesionTutor();
  const { ninos, ninoActivo, enviar } = useFamilia();
  const [ninoId, setNinoId] = useState(params.nino && ninos[params.nino] ? params.nino : ninoActivo.id);
  const [telefono, setTelefono] = useState<Telefono>(Platform.OS === 'android' ? 'android' : 'iphone');
  const [otra, setOtra] = useState('');

  if (!desbloqueado) return <Redirect href="/pin" />;

  const nino = ninos[ninoId] ?? ninoActivo;
  const elegidas = nino.appsCandado ?? [];
  // Las conocidas y las que el tutor escribió para este niño.
  const propias = elegidas.filter((a) => !APPS_CONOCIDAS.some((c) => c.id === a.id));
  const lista = [...APPS_CONOCIDAS, ...propias];
  const nombres = elegidas.map((a) => a.nombre);
  // Si no se pregunta "¿Para quién?" (un solo hijo o desde un niño), las secciones parten en 1.
  // Si se abrió desde un niño (Inicio › su desplegable), la pantalla es solo de él: no se pregunta "¿Para quién?".
  const desdeNino = !!params.nino && !!ninos[params.nino];
  const varios = !desdeNino && Object.keys(ninos).length > 1;
  const n0 = varios ? 1 : 0;

  const guardar = (apps: AppOcio[]) => enviar({ tipo: 'cambiarAppsCandado', ninoId: nino.id, apps });

  const alternar = (app: AppOcio) => {
    const tiene = elegidas.some((a) => a.id === app.id);
    guardar(tiene ? elegidas.filter((a) => a.id !== app.id) : [...elegidas, app]);
    anunciar(tiene ? `${app.nombre} queda libre` : `${app.nombre} queda por ganar`);
  };

  const agregarOtra = () => {
    const nombre = otra.trim();
    if (!nombre) return;
    const id = `propia-${nombre.toLowerCase().replace(/\s+/g, '-')}`;
    if (!elegidas.some((a) => a.id === id)) {
      guardar([...elegidas, { id, nombre, icono: '📱', categoria: 'Otra app', costo: BLOQUE_POR_GANAR }]);
    }
    setOtra('');
    anunciar(`${nombre} queda por ganar`);
  };

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/tutor'));

  const pasos: { titulo: string; texto: string }[] =
    telefono === 'iphone'
      ? [
          {
            titulo: 'Abre Tiempo en pantalla',
            texto: `En el iPhone de ${nino.nombre} (o en el tuyo, si usan "En familia"), ve a Ajustes › Tiempo en pantalla. Activa "Usar código de Tiempo en pantalla" para que solo tú puedas cambiarlo.`,
          },
          {
            titulo: 'Pon el límite',
            texto: `Toca Límites de apps › Añadir límite y elige ${enLista(nombres)}. Pon 1 minuto (es lo mínimo) y activa "Bloquear al finalizar el límite".`,
          },
          {
            titulo: 'Cuando canjee, dale el tiempo',
            texto: `Cuando ${nino.nombre} canjee minutos en Guikidd, en la app bloqueada tocará "Pedir más tiempo". Apruébalo por 15 minutos por cada bloque. Si están juntos, ingresa tu código y elige "15 minutos más".`,
          },
        ]
      : [
          {
            titulo: 'Abre Google Family Link',
            texto: `Instala Family Link en tu teléfono y vincula la cuenta de Google de ${nino.nombre}.`,
          },
          {
            titulo: 'Pon el límite',
            texto: `En su perfil, entra a Controles › Límites de apps, busca ${enLista(nombres)} y elige "Bloquear" o un límite de tiempo.`,
          },
          {
            titulo: 'Cuando canjee, dale el tiempo',
            texto: `Cuando ${nino.nombre} canjee minutos en Guikidd, vuelve a Límites de apps y súbele el tiempo de esa app por los minutos que canjeó.`,
          },
        ];

  return (
    <Screen scroll contenidoStyle={styles.contenido}>
      <IndicadorModoTutor />
      <EncabezadoTutor
        titulo={desdeNino ? `Apps por ganar de ${nino.nombre}` : 'Apps por ganar'}
        bajada="Las apps que más usa se abren con los minutos que gana en sus misiones."
        volver={{ texto: 'Volver', onPress: volver }}
        mostrarModoNino={false}
      />

      {varios && (
        <SeccionTutor numero={1} titulo="¿Para quién?">
          <ElegirNinoTutor ninos={Object.values(ninos)} valor={nino.id} onCambiar={setNinoId} />
        </SeccionTutor>
      )}

      <SeccionTutor
        numero={n0 + 1}
        titulo="¿Qué apps usa más?"
        bajada={`Puedes verlo en Tiempo en pantalla o Family Link. Cada app se abre con ${BLOQUE_POR_GANAR} min ganados.`}
        completa={elegidas.length > 0}
      >
        <View style={{ gap: space.xs }}>
          {lista.map((app) => {
            const con = elegidas.some((a) => a.id === app.id);
            return (
              <Pressable
                key={app.id}
                onPress={() => alternar(app)}
                style={({ pressed }) => [styles.app, con && styles.appCon, pressed && { opacity: 0.8 }]}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: con }}
                accessibilityLabel={`${app.nombre}, ${app.categoria}`}
              >
                <View style={styles.appIcono} accessible={false}>
                  <Text style={{ fontSize: 20 }}>{app.icono}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[textTutor.etiqueta, { color: palette.tinta }]}>{app.nombre}</Text>
                  <Text style={[textTutor.mini, { color: palette.gris }]}>{app.categoria}</Text>
                </View>
                <View style={[styles.estado, con && styles.estadoCon]}>
                  <Icono nombre={con ? 'trofeo' : 'mas'} color={con ? palette.blanco : palette.verdeOscuro} tamano={12} />
                  <Text style={[textTutor.mini, { color: con ? palette.blanco : palette.verdeOscuro }]}>{con ? 'Por ganar' : 'Libre'}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.otra}>
          <TextInput
            value={otra}
            onChangeText={setOtra}
            placeholder="Otra app"
            placeholderTextColor={palette.gris}
            style={[styles.campo, { flex: 1 }]}
            accessibilityLabel="Otra app por ganar"
            maxLength={24}
            returnKeyType="done"
            onSubmitEditing={agregarOtra}
          />
          <Boton texto="Agregar" onPress={agregarOtra} modo="tutor" variante="secundario" icono="mas" disabled={!otra.trim()} />
        </View>
      </SeccionTutor>

      <SeccionTutor numero={n0 + 2} titulo="Ponles un límite en su teléfono" bajada="Guikidd no puede bloquear otras apps por sí sola: el teléfono lo hace con estos pasos.">
        <SegmentosTutor<Telefono>
          opciones={[
            { id: 'iphone', texto: 'iPhone' },
            { id: 'android', texto: 'Android' },
          ]}
          valor={telefono}
          onCambiar={setTelefono}
        />
        {elegidas.length === 0 ? (
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>Elige primero las apps de arriba.</Text>
        ) : (
          <View style={{ gap: space.md }}>
            {pasos.map((p, i) => (
              <View key={p.titulo} style={styles.paso}>
                <View style={styles.pasoNumero} accessible={false}>
                  <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>{i + 1}</Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[textTutor.etiqueta, { color: palette.tinta }]}>{p.titulo}</Text>
                  <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>{p.texto}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </SeccionTutor>
    </Screen>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xxl, maxWidth: 560 },
  app: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: touch.min + 8,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borde,
    backgroundColor: palette.blanco,
  },
  appCon: { borderColor: palette.verdeSuave, backgroundColor: palette.verdeClaro },
  appIcono: { width: 36, height: 36, borderRadius: 10, backgroundColor: palette.campo, alignItems: 'center', justifyContent: 'center' },
  estado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: space.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.verdeSuave,
  },
  estadoCon: { backgroundColor: palette.verdeOscuro, borderColor: palette.verdeOscuro },
  otra: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  campo: {
    ...textTutor.cuerpo,
    minHeight: touch.min,
    color: colors.texto,
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
  },
  paso: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  pasoNumero: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: palette.verdeClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
