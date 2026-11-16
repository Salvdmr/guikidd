import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Boton } from '@/components/ui/Boton';
import { Icono } from '@/components/ui/Icono';
import { IconoCategoria } from '@/components/ui/IconoCategoria';
import { FondoMotivos } from '@/components/nino/FondoMotivos';
import { useFamilia } from '@/lib/familia';
import { detenerVoz, leerEnVoz } from '@/lib/audioguia';
import { anunciar } from '@/lib/anunciar';
import { ACTIVIDADES, Actividad } from '@/lib/actividades';
import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';

/** Ideas que se muestran a la vez: pocas, para no abrumar a los más chicos. */
const POR_VEZ = 4;

/**
 * Ideas para el niño: una galería pensada para 6 a 10 años, en vez de la web de Guikidd
 * (que está escrita para adultos). Cada idea tiene ícono grande, título corto, botón para
 * escucharla y un solo botón para pedirla: "¡Quiero esta!". La idea llega al tutor como
 * propuesta; él decide si la acepta.
 * Las ideas salen del banco de la app y de las actividades que el tutor ya trajo de la web,
 * filtradas por la edad del niño y ordenadas por sus gustos. Funciona sin internet.
 */
export default function IdeasNino() {
  const router = useRouter();
  const { ninoActivo: nino, tutor, enviar, actividadesWeb, misionesDe, propuestas } = useFamilia();
  const [pagina, setPagina] = useState(0);
  const [pedida, setPedida] = useState<Actividad | null>(null);
  const refScroll = useRef<ScrollViewInstance>(null);

  useEffect(() => detenerVoz, []);

  // Ideas para su edad que todavía no tiene ni pidió; primero las que combinan con sus gustos.
  const ideas = useMemo(() => {
    const tiene = new Set(misionesDe(nino.id).map((m) => m.titulo.toLowerCase()));
    const pedidas = new Set(
      propuestas.filter((p) => p.ninoId === nino.id && p.estado === 'esperando').map((p) => p.actividadId ?? p.titulo),
    );
    const vistos = new Set<string>();
    const aptas = [...ACTIVIDADES, ...actividadesWeb]
      .filter((a) => {
        const clave = a.titulo.toLowerCase();
        if (vistos.has(clave)) return false;
        vistos.add(clave);
        return (
          nino.edad >= a.edades[0] &&
          nino.edad <= a.edades[1] &&
          !tiene.has(clave) &&
          !pedidas.has(a.id) &&
          !pedidas.has(a.titulo)
        );
      })
      .sort((a, b) => puntaje(b, nino.gustos) - puntaje(a, nino.gustos));
    return mezclarTipos(aptas);
    // Se calcula al entrar: si cambiara al pedir una, la lista saltaría bajo el dedo del niño.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nino.id]);

  const paginas = Math.max(1, Math.ceil(ideas.length / POR_VEZ));
  const visibles = ideas.slice(pagina * POR_VEZ, pagina * POR_VEZ + POR_VEZ);
  const titulo = 'Ideas para ti';
  const ayuda = `Toca «¡Quiero esta!» y se la pedimos a ${tutor.nombre}.`;

  const cerrar = () => (router.canGoBack() ? router.back() : router.replace('/nino'));
  // Vuelve a la pantalla desde donde pidió la misión (salta también "¿Qué quieres hacer?").
  const terminar = () => (router.canDismiss() ? router.dismiss(2) : router.replace('/nino'));

  const pedir = (a: Actividad) => {
    detenerVoz();
    enviar({ tipo: 'proponerMision', ninoId: nino.id, titulo: a.titulo, categoria: a.categoria, icono: a.icono, actividadId: a.id });
    setPedida(a);
    anunciar(`¡Listo! Le pedimos "${a.titulo}" a ${tutor.nombre}.`);
  };

  if (pedida) {
    return (
      <Screen scroll decoracion={<FondoMotivos />} contenidoStyle={styles.contenido}>
        <View style={styles.listo}>
          <IconoCategoria icono={pedida.icono} categoria={pedida.categoria} tamano={112} />
          <Text style={[textNino.display, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
            ¡Buena elección!
          </Text>
          <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
            Le pedimos <Text style={{ fontFamily: textNino.cuerpoBold.fontFamily, color: palette.tinta }}>"{pedida.titulo}"</Text> a{' '}
            {tutor.nombre}. Cuando te responda, lo verás en tu perfil.
          </Text>
          <Boton texto="Listo" icono="check" ancho onPress={terminar} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll scrollRef={refScroll} decoracion={<FondoMotivos />} contenidoStyle={styles.contenido}>
      <Pressable onPress={cerrar} style={styles.volver} accessibilityRole="button" accessibilityLabel="Volver" hitSlop={8}>
        <Icono nombre="atras" color={palette.lilaOscuro} tamano={13} />
        <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Volver</Text>
      </Pressable>

      <View style={{ gap: space.xs }}>
        <View style={styles.tituloFila}>
          <Text style={[textNino.h1, { color: palette.tinta, flex: 1 }]} accessibilityRole="header">
            {titulo}
          </Text>
          <Pressable
            onPress={() => leerEnVoz(`${titulo}. ${ayuda}`)}
            style={styles.escuchar}
            accessibilityRole="button"
            accessibilityLabel="Escuchar qué hacer aquí"
          >
            <Icono nombre="parlante" color={palette.lilaOscuro} tamano={18} />
          </Pressable>
        </View>
        <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>{ayuda}</Text>
      </View>

      {visibles.length === 0 ? (
        <View style={styles.tarjeta}>
          <Text style={[textNino.h3, styles.centro, { color: palette.tinta }]}>¡Ya pediste todas las ideas!</Text>
          <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
            Vuelve atrás y cuéntanos tu propia idea.
          </Text>
        </View>
      ) : (
        visibles.map((a) => (
          <View key={a.id} style={styles.tarjeta}>
            <View style={styles.cabeza}>
              <IconoCategoria icono={a.icono} categoria={a.categoria} tamano={64} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[textNino.h3, { color: palette.tinta }]}>{a.titulo}</Text>
                <View style={styles.dato} accessible accessibilityLabel={`Dura ${a.duracion} minutos`}>
                  <Icono nombre="espera" color={palette.tintaSuave} tamano={14} />
                  <Text style={[textNino.etiqueta, { color: palette.tintaSuave }]}>{a.duracion} min</Text>
                </View>
              </View>
              <Pressable
                onPress={() => leerEnVoz(`${a.titulo}. ${a.descripcion}`)}
                style={styles.escuchar}
                accessibilityRole="button"
                accessibilityLabel={`Escuchar ${a.titulo}`}
              >
                <Icono nombre="parlante" color={palette.lilaOscuro} tamano={18} />
              </Pressable>
            </View>
            {!!a.descripcion && <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>{a.descripcion}</Text>}
            <Boton
              texto="¡Quiero esta!"
              icono="acuerdo"
              ancho
              vibracion="exito"
              onPress={() => pedir(a)}
              accessibilityLabel={`Quiero ${a.titulo}`}
              accessibilityHint={`Se la pedimos a ${tutor.nombre}`}
            />
          </View>
        ))
      )}

      {paginas > 1 && (
        <Boton
          texto="Ver otras ideas"
          variante="secundario"
          icono="cambiar"
          ancho
          onPress={() => {
            detenerVoz();
            setPagina((p) => (p + 1) % paginas);
            refScroll.current?.scrollTo({ y: 0, animated: false });
            anunciar('Te mostramos otras ideas');
          }}
        />
      )}
    </Screen>
  );
}

/** Cuántos gustos del niño calzan con la idea (las de la web no traen gustos: quedan después). */
const puntaje = (a: Actividad, gustos: string[] = []) => a.gustos.filter((g) => gustos.includes(g)).length;

/**
 * Intercala los tipos (moverse, crear, aprender...) para que cada tanda de ideas sea variada,
 * sin perder el orden por gustos: va tomando la mejor idea que queda de cada tipo, por turnos.
 */
function mezclarTipos(lista: Actividad[]): Actividad[] {
  const grupos = new Map<string, Actividad[]>();
  for (const a of lista) grupos.set(a.categoria, [...(grupos.get(a.categoria) ?? []), a]);
  const colas = [...grupos.values()];
  const salida: Actividad[] = [];
  while (colas.some((c) => c.length)) for (const c of colas) if (c.length) salida.push(c.shift()!);
  return salida;
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  centro: { textAlign: 'center' },
  volver: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, minHeight: touch.min, alignSelf: 'flex-start' },
  tituloFila: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  escuchar: {
    width: touch.min,
    height: touch.min,
    borderRadius: touch.min / 2,
    backgroundColor: palette.lilaClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tarjeta: { gap: space.md, backgroundColor: palette.blanco, borderRadius: radius.lg, padding: space.lg, ...sombra },
  cabeza: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  dato: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  listo: { alignItems: 'center', gap: space.lg, paddingTop: space.xl * 2 },
});
