import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Boton } from '@/components/ui/Boton';
import { Icono } from '@/components/ui/Icono';
import { IconoCategoria } from '@/components/ui/IconoCategoria';
import { useAviso } from '@/components/ui/Aviso';
import { useFamilia } from '@/lib/familia';
import { useSesionTutor } from '@/lib/sesionTutor';
import { dejarPendiente, urlBancoWeb } from '@/lib/enlaceWeb';
import { ACTIVIDADES_CODIGO } from '@/lib/codigoWeb';
import type { ActividadCodigo } from '@/lib/codigoWeb';
import type { Actividad } from '@/lib/actividades';
import { palette, radius, space, textTutor, touch } from '@/theme/tokens';

/**
 * App web: banco de actividades de la web de Guikidd. En el teléfono la web se abre DENTRO de la
 * app (web-actividades.tsx); un navegador no permite escuchar otra página, así que aquí se muestran
 * las mismas actividades como lista, con el mismo botón "Añadir a la app". La guía completa se abre
 * en otra pestaña.
 */
const aActividad = (c: ActividadCodigo): Actividad => ({
  id: `web-${c.id}`,
  titulo: c.titulo,
  descripcion: c.descripcion,
  categoria: c.categoria,
  icono: c.icono,
  duracion: c.duracion,
  minutos: c.duracion,
  pasos: c.pasos,
  edades: c.edades,
  gustos: [],
});

export default function WebActividades() {
  const router = useRouter();
  const aviso = useAviso();
  const params = useLocalSearchParams<{ nino?: string; origen?: string }>();
  const { ninos, ninoActivoId, actividadesWeb, enviar } = useFamilia();
  const { desbloqueado } = useSesionTutor();
  const [anadidas, setAnadidas] = useState<string[]>([]);

  if (!desbloqueado) return <Redirect href="/pin" />;

  const nino = (params.nino && ninos[params.nino]) || ninos[ninoActivoId];
  const sirve = (c: ActividadCodigo) => !nino || (nino.edad >= c.edades[0] && nino.edad <= c.edades[1]);
  // Primero las que sirven para la edad del niño.
  const lista = [...ACTIVIDADES_CODIGO].sort((a, b) => Number(sirve(b)) - Number(sirve(a)));
  const yaEsta = (id: string) => actividadesWeb.some((a) => a.id === id);

  const anadir = (a: Actividad) => {
    enviar({ tipo: 'recibirActividadesWeb', actividades: [a] });
    dejarPendiente(a);
    setAnadidas((prev) => [a.id, ...prev.filter((x) => x !== a.id)]);
    aviso('📱', `"${a.titulo}" llegó a Nueva misión.`);
  };

  const listo = () => {
    if (params.origen === 'biblioteca' && anadidas.length > 0) {
      router.replace({ pathname: '/nueva-mision', params: nino ? { nino: nino.id } : {} });
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/tutor');
    }
  };

  return (
    <Screen scroll contenidoStyle={styles.contenido}>
      <View style={styles.barra}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[textTutor.h2, { color: palette.tinta }]} accessibilityRole="header">
            Banco de actividades
          </Text>
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
            {anadidas.length > 0
              ? `${anadidas.length === 1 ? '1 actividad añadida' : `${anadidas.length} actividades añadidas`} a Nueva misión`
              : 'Toca "Añadir a la app" en una actividad.'}
          </Text>
        </View>
        <Boton texto="Listo" onPress={listo} modo="tutor" icono="check" />
      </View>

      {lista.map((c) => {
        const a = aActividad(c);
        const esta = yaEsta(a.id);
        return (
          <View key={c.id} style={styles.tarjeta}>
            <View style={styles.fila}>
              <IconoCategoria icono={c.icono} categoria={c.categoria} tamano={48} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[textTutor.h3, { color: palette.tinta }]}>{c.titulo}</Text>
                <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
                  {c.edades[0]}–{c.edades[1]} años · {c.duracion} min
                </Text>
              </View>
            </View>
            <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>{c.descripcion}</Text>
            <Boton
              texto={esta ? 'Añadida a la app' : 'Añadir a la app'}
              onPress={() => anadir(a)}
              modo="tutor"
              variante={esta ? 'secundario' : 'primario'}
              icono={esta ? 'check' : 'mas'}
              ancho
              accessibilityLabel={`${esta ? 'Añadida. Volver a cargar' : 'Añadir a la app'}: ${c.titulo}`}
            />
          </View>
        );
      })}

      <Pressable
        onPress={() => Linking.openURL(urlBancoWeb(nino)).catch(() => {})}
        style={({ pressed }) => [styles.enlace, pressed && { opacity: 0.7 }]}
        accessibilityRole="link"
        accessibilityHint="Se abre en otra pestaña"
      >
        <Icono nombre="nuevo" color={palette.verdeOscuro} tamano={14} />
        <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Ver las guías completas en la web</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.md, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  barra: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingBottom: space.xs },
  tarjeta: { gap: space.md, backgroundColor: palette.blanco, borderRadius: radius.lg, padding: space.lg },
  fila: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  enlace: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, minHeight: touch.min },
});
