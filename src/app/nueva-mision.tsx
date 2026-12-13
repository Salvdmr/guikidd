import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ScrollViewInstance, TextInputInstance } from 'react-native';
import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Icono } from '@/components/ui/Icono';
import { Ventana } from '@/components/ui/Ventana';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useAviso } from '@/components/ui/Aviso';
import { ExitoAnimado } from '@/components/tutor/ExitoAnimado';
import { TextoConCheck } from '@/components/ui/TextoConCheck';
import { anunciar } from '@/lib/anunciar';
import {
  ContadorCompacto,
  ElegirDiasTutor,
  ElegirNinoTutor,
  EncabezadoTutor,
  EtiquetaTutor,
  IndicadorModoTutor,
  SeccionTutor,
  SegmentosTutor,
} from '@/components/tutor/Comunes';
import { Borrador, PASO_AVISAR, pasosSugeridos, PREMIO_POR_DEFECTO, useFamilia } from '@/lib/familia';
import { useSesionTutor } from '@/lib/sesionTutor';
import { Actividad, recomendadasPara } from '@/lib/actividades';
import { actividadDesdeWeb, tomarPendiente, webDisponible } from '@/lib/enlaceWeb';
import { Categoria, Frecuencia, PLANTILLAS } from '@/lib/datos';
import { colorCategoria, colors, fonts, palette, radius, sombra, space, textTutor, touch } from '@/theme/tokens';
import { Boton } from '@/components/ui/Boton';
import { CampoPreparar } from '@/components/tutor/CampoPreparar';
import { prepararDeTitulo } from '@/lib/guias';

const FRECUENCIAS: Frecuencia[] = ['Una vez', 'Diaria', 'Fin de semana'];
/** Ícono de la misión según su categoría (si no viene de una plantilla). */
const ICONO_CATEGORIA: Record<Categoria, string> = {
  Cognitiva: '🧠',
  Física: '⚽',
  Hogar: '🏠',
  Creativa: '🎨',
  Social: '🤝',
};
const CATEGORIAS = Object.keys(ICONO_CATEGORIA) as Categoria[];
const MAX_PASOS = 6;
/** XP según la recompensa (misma regla en toda la app). */
const xpPorRecompensa = (minutos: number) => minutos * 2 + 10;
const limitar = (n: number) => Math.max(5, Math.min(90, n));

type Errores = Partial<Record<'titulo' | 'pasos' | 'dias' | 'quien', string>>;

/**
 * Color que cambia suave (280 ms) cuando cambia el tipo de misión. Con "Reducir movimiento" cambia de golpe.
 * Anima el color de fondo (no lo hace el hilo nativo), por eso useNativeDriver: false.
 */
function useColorAnimado(color: string): Animated.AnimatedInterpolation<string> | string {
  const reducido = useReducedMotion();
  const avance = useRef(new Animated.Value(1)).current;
  const par = useRef({ de: color, a: color });
  const [, repintar] = useState(0);
  useEffect(() => {
    if (color === par.current.a) return;
    par.current = { de: par.current.a, a: color };
    repintar((n) => n + 1);
    if (reducido) {
      avance.setValue(1);
      return;
    }
    avance.setValue(0);
    const a = Animated.timing(avance, { toValue: 1, duration: 280, easing: Easing.out(Easing.quad), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [color, reducido, avance]);
  if (reducido) return color;
  return avance.interpolate({ inputRange: [0, 1], outputRange: [par.current.de, par.current.a] });
}

/** premio: minutos con que parte una misión en blanco (Ajustes del tutor). Las plantillas traen los suyos. */
function borradorInicial(plantilla: number | null, ninoId: string, premio = PREMIO_POR_DEFECTO): Borrador {
  const p = plantilla !== null ? PLANTILLAS[plantilla] : undefined;
  const minutos = p?.minutos ?? 20;
  const recompensa = p?.minutos ?? premio;
  return {
    titulo: p?.titulo ?? '',
    subtitulo: p?.subtitulo ?? '',
    categoria: p?.categoria ?? 'Cognitiva',
    icono: p?.icono ?? ICONO_CATEGORIA[p?.categoria ?? 'Cognitiva'],
    asignadaA: ninoId,
    duracion: minutos,
    recompensa,
    xp: p?.xp ?? xpPorRecompensa(recompensa),
    frecuencia: 'Diaria',
    dias: ['L', 'M', 'Mi', 'J', 'V'],
    pasos: pasosSugeridos(p?.titulo ?? '', minutos),
  };
}

/**
 * Nueva misión: pantalla propia (se abre sobre el Modo Tutor) para crear una misión y asignarla.
 * Se llega desde "Nueva misión" (Inicio), desde una plantilla de la Biblioteca (?plantilla=2)
 * y desde "Asignar misión" en el desplegable de cada niño (?nino=mateo, ya elegido).
 * También desde la web de Guikidd: al elegir una actividad allá, vuelve aquí con ?titulo=...&pasos=...
 *
 * Arriba, "Ideas para {niño}": actividades ya escritas que combinan con su edad y sus gustos.
 * Un toque carga la actividad completa (nombre, pasos, duración y premio) y se puede ajustar.
 *
 * Detalla la misión completa: qué es, los pasos que seguirá el niño, a quién, cuánto dura y gana,
 * y cada cuánto. Abajo, una vista previa de cómo la verá el niño.
 * Etiquetas visibles arriba, errores junto al campo y anunciados (WCAG 1.3.1, 3.3.1).
 */
export default function NuevaMision() {
  const router = useRouter();
  const params = useLocalSearchParams<{ plantilla?: string; nino?: string; titulo?: string; pasos?: string; propuesta?: string }>();
  const aviso = useAviso();
  const { tutor, ninos, actividadesWeb, enviar } = useFamilia();
  const { desbloqueado } = useSesionTutor();

  const plantilla = params.plantilla !== undefined && PLANTILLAS[Number(params.plantilla)] ? Number(params.plantilla) : null;
  // Si se abre desde un niño (o hay uno solo), ya viene elegido; si no, el tutor elige a quién
  // (antes se elegía solo el último niño usado y las ideas eran para él sin que el tutor lo notara).
  const idsNinos = Object.keys(ninos);
  const ninoInicial = params.nino && ninos[params.nino] ? params.nino : idsNinos.length === 1 ? idsNinos[0] : '';

  const [b, setB] = useState<Borrador>(() => borradorInicial(plantilla, ninoInicial, tutor.premioPorDefecto));
  // Mientras el tutor no toque los pasos, se ajustan solos al nombre y la duración.
  const [pasosPropios, setPasosPropios] = useState(false);
  const [errores, setErrores] = useState<Errores>({});
  const [asignada, setAsignada] = useState<Borrador | null>(null);
  // id de la misión recién asignada: permite "Deshacer" desde el aviso.
  const [asignadaId, setAsignadaId] = useState<number | null>(null);
  // Paso recién agregado: recibe el foco para escribirlo de inmediato.
  const [pasoNuevo, setPasoNuevo] = useState<number | null>(null);
  const camposPaso = useRef<(TextInputInstance | null)[]>([]);
  const refScroll = useRef<ScrollViewInstance>(null);
  // Dónde empieza cada sección: al asignar con errores, la pantalla baja al primero (WCAG 3.3.1).
  const posiciones = useRef<Record<number, number>>({});
  const irAlPrimerError = (e: Errores) => {
    const orden: [keyof Errores, number][] = [['titulo', 1], ['pasos', 2], ['quien', 3], ['dias', 5]];
    const primero = orden.find(([campo]) => e[campo]);
    if (!primero) return;
    refScroll.current?.scrollTo({ y: Math.max(0, (posiciones.current[primero[1]] ?? 0) - space.xxl), animated: true });
  };
  // Actividad recomendada (o de la web) que se cargó en el formulario.
  const [elegida, setElegida] = useState<string | null>(null);
  // Al cargar otra actividad, el campo "Antes de empezar" se vuelve a armar con su lista.
  const [versionPreparar, setVersionPreparar] = useState(0);

  // Carga una actividad completa; los pasos terminan siempre con "Avísale a tu tutor".
  const aplicarActividad = (a: Actividad) => {
    const propios = a.pasos.filter((p) => p !== PASO_AVISAR);
    setB((prev) => ({
      ...prev,
      titulo: a.titulo,
      subtitulo: a.descripcion,
      categoria: a.categoria,
      icono: a.icono,
      duracion: a.duracion,
      recompensa: a.minutos,
      xp: xpPorRecompensa(a.minutos),
      pasos: propios.length ? [...propios, PASO_AVISAR] : pasosSugeridos(a.titulo, a.duracion),
      preparar: prepararDeTitulo(a.titulo),
    }));
    setVersionPreparar((v) => v + 1);
    setPasosPropios(true);
    setElegida(a.id);
    setErrores({});
  };

  // Vuelta desde la web: trae la actividad elegida allá en los parámetros del enlace.
  useEffect(() => {
    const desdeWeb = actividadDesdeWeb(params);
    if (!desdeWeb) return;
    aplicarActividad(desdeWeb);
    aviso(
      params.propuesta ? '💡' : '🌐',
      params.propuesta
        ? `Es la idea de ${ninos[ninoInicial]?.nombre}. Ajústala y asígnala.`
        : `Trajimos "${desdeWeb.titulo}" desde la web. Revísala y asígnala.`,
    );
    // Solo cuando llega una actividad nueva por el enlace.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.titulo, params.pasos]);

  // Al volver del banco de la web: la última actividad añadida con "Añadir a la app" queda cargada.
  useFocusEffect(
    useCallback(() => {
      const nueva = tomarPendiente();
      if (!nueva) return;
      aplicarActividad(nueva);
      anunciar(`Cargaste ${nueva.titulo}, desde la web. Puedes ajustarla antes de asignarla.`);
      // aplicarActividad solo usa setters estables.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  useEffect(() => {
    if (pasoNuevo === null) return;
    camposPaso.current[pasoNuevo]?.focus();
    setPasoNuevo(null);
  }, [pasoNuevo]);

  // Color del tipo de misión elegido: tiñe el ícono y la vista previa con una transición suave.
  const tono = colorCategoria[b.categoria];
  const fondoTipo = useColorAnimado(tono.fondo);

  // Candado: esta pantalla está fuera de las pestañas del tutor, así que pide el PIN por su cuenta.
  if (!desbloqueado) return <Redirect href="/pin" />;

  const pasos = b.pasos ?? [];
  const nino = ninos[b.asignadaA];
  const ideas = recomendadasPara(nino);

  // Qué secciones están listas: los números se vuelven check y la barra de arriba avanza.
  const listas = {
    nombre: b.titulo.trim().length >= 3,
    pasos: pasos.some((p) => p.trim()),
    quien: !!nino,
    premio: b.duracion > 0 && b.recompensa > 0,
    frecuencia: b.frecuencia !== 'Diaria' || b.dias.length > 0,
  };
  const FALTA: Record<keyof typeof listas, string> = {
    nombre: 'el nombre',
    pasos: 'los pasos',
    quien: 'a quién',
    premio: 'el premio',
    frecuencia: 'los días',
  };
  const pendientes = (Object.keys(listas) as (keyof typeof listas)[]).filter((k) => !listas[k]);
  const cuantasListas = 5 - pendientes.length;

  const elegirIdea = (a: Actividad) => {
    aplicarActividad(a);
    anunciar(`Cargaste ${a.titulo}. Puedes ajustarla antes de asignarla.`);
  };
  // Banco de la web dentro de la app: lo que se añada allá aparece aquí, primero en Ideas.
  const abrirWeb = () => {
    if (!webDisponible()) {
      aviso('🌐', 'La web de Guikidd todavía no está conectada. Pronto podrás traer más ideas desde ahí.');
      return;
    }
    router.push({ pathname: '/web-actividades', params: { nino: b.asignadaA } });
  };

  const cambiar = (cambio: Partial<Borrador>) => {
    setB((prev) => {
      const nuevo = { ...prev, ...cambio };
      if (!pasosPropios && ('titulo' in cambio || 'duracion' in cambio)) {
        nuevo.pasos = pasosSugeridos(nuevo.titulo, nuevo.duracion);
      }
      return nuevo;
    });
  };
  const limpiar = (campo: keyof Errores) => errores[campo] && setErrores((prev) => ({ ...prev, [campo]: undefined }));

  const cambiarPasos = (nuevos: string[]) => {
    setPasosPropios(true);
    setB((prev) => ({ ...prev, pasos: nuevos }));
    limpiar('pasos');
  };
  // El paso nuevo va antes de "Avísale a tu tutor" (si sigue al final), que siempre es lo último.
  const agregarPaso = () => {
    const alFinal = pasos[pasos.length - 1] === PASO_AVISAR;
    const indice = alFinal ? pasos.length - 1 : pasos.length;
    cambiarPasos([...pasos.slice(0, indice), '', ...pasos.slice(indice)]);
    setPasoNuevo(indice);
  };
  const cambiarRecompensa = (delta: number) => {
    const recompensa = limitar(b.recompensa + delta);
    cambiar({ recompensa, xp: xpPorRecompensa(recompensa) });
  };

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/tutor'));
  // "Ver misiones": cierra esta pantalla y deja al tutor en la pestaña Misiones (venga de donde venga).
  const verMisiones = () => {
    if (router.canGoBack()) router.back();
    router.navigate('/tutor');
  };

  const asignar = () => {
    const e: Errores = {};
    if (b.titulo.trim().length < 3) e.titulo = 'Escribe un nombre de al menos 3 letras.';
    if (pasos.filter((p) => p.trim()).length === 0) e.pasos = 'Escribe al menos un paso.';
    if (b.frecuencia === 'Diaria' && b.dias.length === 0) e.dias = 'Elige al menos un día de la semana.';
    if (!ninos[b.asignadaA]) e.quien = 'Elige a quién se la das.';
    setErrores(e);
    const cantidad = Object.keys(e).length;
    if (cantidad > 0) {
      anunciar(cantidad === 1 ? 'Revisa 1 campo marcado.' : `Revisa ${cantidad} campos marcados.`);
      irAlPrimerError(e);
      return;
    }
    const id = Date.now();
    enviar({ tipo: 'asignarMision', borrador: b, id });
    setAsignadaId(id);
    // Si venía de una idea del niño, queda aceptada (él lo ve en su perfil).
    if (params.propuesta) enviar({ tipo: 'responderPropuesta', propuestaId: params.propuesta, estado: 'aceptada' });
    setAsignada(b);
  };

  // Deshacer: la misión se quita y el formulario queda como estaba, para corregirlo.
  const deshacer = () => {
    if (asignadaId !== null) enviar({ tipo: 'deshacerAsignacion', misionId: asignadaId, propuestaId: params.propuesta });
    setAsignada(null);
    setAsignadaId(null);
    anunciar('Se deshizo la asignación. Puedes corregir la misión.');
  };

  const otra = () => {
    setAsignada(null);
    setB(borradorInicial(null, b.asignadaA, tutor.premioPorDefecto));
    setPasosPropios(false);
    setElegida(null);
    setErrores({});
  };

  return (
    <Screen scroll scrollRef={refScroll} contenidoStyle={styles.contenido}>
      <IndicadorModoTutor />

      <EncabezadoTutor
        titulo="Nueva misión"
        bajada="Descríbela, define sus pasos y elige a quién se la das."
        volver={{ texto: 'Volver', onPress: volver }}
        mostrarModoNino={false}
      />

      {/* Avance del formulario: cuánto falta y qué falta (texto, no solo la barra) */}
      <View style={styles.avance}>
        <View style={styles.avanceFila}>
          <Text style={[textTutor.etiqueta, { color: pendientes.length ? palette.tinta : palette.verdeOscuro }]}>
            {pendientes.length ? `Te falta: ${pendientes.map((k) => FALTA[k]).join(' y ')}` : 'Todo listo para asignar'}
          </Text>
        </View>
        <ProgressBar resorte={false}
          progreso={cuantasListas / 5}
          color={palette.verdeOscuro}
          alto={6}
          etiquetaAccesible={`Avance de la misión: ${cuantasListas} de 5 secciones listas`}
        />
      </View>

      {/* Ideas recomendadas: actividades ya escritas según su edad y sus gustos */}
      <View style={styles.ideas}>
        <View style={{ gap: 2 }}>
          <Text style={[textTutor.h3, { color: palette.tinta }]} accessibilityRole="header">
            {nino ? `Ideas para ${nino.nombre}` : 'Ideas de misiones'}
          </Text>
          <Text style={[textTutor.mini, { color: palette.gris }]}>
            {!nino
              ? 'Elige abajo a quién se la das para ver ideas a su medida.'
              : nino.gustos?.length
                ? `Según su edad y lo que le gusta. Toca una para cargarla.`
                : `Según su edad. Toca una para cargarla.`}
          </Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.ideasFila}
          style={styles.ideasScroll}
        >
          {/* Solo 3 ideas (primero lo añadido desde la web, luego las recomendadas): con más,
              la fila se volvía larga de recorrer. El resto está en "Más ideas en la web". */}
          {[
            ...actividadesWeb.map((a) => ({ a, web: true })),
            ...ideas.map((a) => ({ a, web: false })),
          ]
            .slice(0, IDEAS_VISIBLES)
            .map(({ a, web }) => (
              <TarjetaIdea
                key={a.id}
                actividad={a}
                deLaWeb={web}
                gusto={web ? undefined : a.gustos.find((g) => nino?.gustos?.includes(g))}
                elegida={elegida === a.id}
                onPress={() => elegirIdea(a)}
              />
            ))}
          {/* Banco de actividades de la web de Guikidd */}
          <Pressable
            onPress={abrirWeb}
            style={({ pressed }) => [styles.idea, styles.ideaWeb, pressed && { opacity: 0.85 }]}
            accessibilityRole="link"
            accessibilityLabel="Más ideas en la web de Guikidd"
            accessibilityHint={webDisponible() ? 'Abre el banco de actividades' : 'Todavía no está disponible'}
          >
            <View style={[styles.ideaIcono, { backgroundColor: palette.verdeOscuro }]}>
              <Icono nombre="nuevo" color={palette.blanco} tamano={18} />
            </View>
            <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Más ideas en la web</Text>
            <Text style={[textTutor.mini, { color: palette.tintaSuave }]}>
              {webDisponible() ? 'Banco de actividades de Guikidd' : 'Muy pronto'}
            </Text>
          </Pressable>
        </ScrollView>
      </View>

      {/* 1. Qué misión es */}
      <View onLayout={(e) => (posiciones.current[1] = e.nativeEvent.layout.y)}>
      <SeccionTutor numero={1} titulo="¿Qué misión es?" bajada="Elige su tipo y ponle un nombre claro." completa={listas.nombre}>
        <View style={styles.categorias} accessibilityRole="radiogroup" accessibilityLabel="Tipo de misión">
          {CATEGORIAS.map((c) => {
            const elegida = b.categoria === c;
            const t = colorCategoria[c];
            return (
              <Pressable
                key={c}
                onPress={() => cambiar({ categoria: c, icono: ICONO_CATEGORIA[c] })}
                style={({ pressed }) => [
                  styles.chip,
                  { backgroundColor: elegida ? t.fuerte : t.fondo, borderColor: elegida ? t.fuerte : palette.bordeControl },
                  pressed && { opacity: 0.85 },
                ]}
                accessibilityRole="radio"
                accessibilityState={{ selected: elegida }}
                accessibilityLabel={c}
              >
                {elegida ? (
                  <Icono nombre="check" color={palette.blanco} tamano={12} />
                ) : (
                  <View style={[styles.chipPunto, { backgroundColor: t.fuerte }]} />
                )}
                <Text style={[textTutor.etiqueta, { color: elegida ? palette.blanco : t.texto }]}>{c}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.grupo}>
          <Text style={styles.etiqueta} nativeID="nm-nombre">
            Nombre
          </Text>
          <View style={styles.nombreFila}>
            <Animated.View style={[styles.icono, { backgroundColor: fondoTipo, borderColor: tono.borde }]} accessible={false}>
              <Text style={{ fontSize: 24 }}>{b.icono}</Text>
            </Animated.View>
            <TextInput
              value={b.titulo}
              onChangeText={(titulo) => {
                cambiar({ titulo: titulo.replace(/\n/g, ' ') });
                limpiar('titulo');
              }}
              placeholder="Ej.: Leer 20 minutos"
              placeholderTextColor={palette.gris}
              style={[styles.campo, { flex: 1 }, errores.titulo && styles.campoError]}
              accessibilityLabelledBy="nm-nombre"
              accessibilityLabel="Nombre de la misión"
              multiline
              scrollEnabled={false}
              submitBehavior="blurAndSubmit"
              returnKeyType="done"
              maxLength={40}
            />
          </View>
          {errores.titulo && <TextoError texto={errores.titulo} />}
        </View>

        <View style={styles.grupo}>
          <Text style={styles.etiqueta} nativeID="nm-descripcion">
            Descripción <Text style={{ color: palette.gris }}>(opcional)</Text>
          </Text>
          <TextInput
            value={b.subtitulo}
            onChangeText={(subtitulo) => setB((prev) => ({ ...prev, subtitulo: subtitulo.replace(/\n/g, ' ') }))}
            placeholder="Ej.: Un capítulo de su libro favorito"
            placeholderTextColor={palette.gris}
            style={styles.campo}
            accessibilityLabelledBy="nm-descripcion"
            accessibilityLabel="Descripción de la misión"
            multiline
            scrollEnabled={false}
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
            maxLength={60}
          />
        </View>
      </SeccionTutor>
      </View>

      {/* 2. Pasos a seguir */}
      <View onLayout={(e) => (posiciones.current[2] = e.nativeEvent.layout.y)}>
      <SeccionTutor
        numero={2}
        completa={listas.pasos}
        titulo="Pasos a seguir"
        bajada={`${nino?.nombre ?? 'El niño'} los marcará uno por uno. Puedes cambiarlos.`}
      >
        {pasos.map((paso, i) => (
          <View key={i} style={styles.paso}>
            <View style={styles.numero} accessible={false}>
              <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>{i + 1}</Text>
            </View>
            <TextInput
              value={paso}
              onChangeText={(t) => cambiarPasos(pasos.map((p, j) => (j === i ? t.replace(/\n/g, ' ') : p)))}
              placeholder="Escribe el paso"
              placeholderTextColor={palette.gris}
              style={[styles.campo, { flex: 1 }]}
              accessibilityLabel={`Paso ${i + 1}`}
              ref={(campo) => {
                camposPaso.current[i] = campo;
              }}
              multiline
              scrollEnabled={false}
              submitBehavior="blurAndSubmit"
              returnKeyType="done"
              maxLength={60}
            />
            <Pressable
              onPress={() => cambiarPasos(pasos.filter((_, j) => j !== i))}
              disabled={pasos.length === 1}
              style={({ pressed }) => [styles.quitar, pasos.length === 1 && { opacity: 0.4 }, pressed && { opacity: 0.7 }]}
              accessibilityRole="button"
              accessibilityState={{ disabled: pasos.length === 1 }}
              accessibilityLabel={`Quitar el paso ${i + 1}`}
            >
              <Icono nombre="basura" color={palette.coralOscuro} tamano={16} />
            </Pressable>
          </View>
        ))}
        {errores.pasos && <TextoError texto={errores.pasos} />}
        {pasos.length < MAX_PASOS && (
          <Pressable
            onPress={agregarPaso}
            style={({ pressed }) => [styles.agregarPaso, pressed && { backgroundColor: palette.verdeSuave }]}
            accessibilityRole="button"
            accessibilityLabel="Agregar un paso"
          >
            <Icono nombre="mas" color={palette.verdeOscuro} tamano={14} />
            <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Agregar paso</Text>
          </Pressable>
        )}
        <CampoPreparar key={versionPreparar} valor={b.preparar ?? []} onCambiar={(preparar) => setB((prev) => ({ ...prev, preparar }))} />
      </SeccionTutor>
      </View>

      {/* 3. A quién */}
      <View onLayout={(e) => (posiciones.current[3] = e.nativeEvent.layout.y)}>
      <SeccionTutor numero={3} titulo="¿A quién se la asignas?" completa={listas.quien}>
        <ElegirNinoTutor ninos={Object.values(ninos)} valor={b.asignadaA} onCambiar={(asignadaA) => {
            cambiar({ asignadaA });
            setErrores((p) => ({ ...p, quien: undefined }));
          }} />
        {errores.quien && <TextoError texto={errores.quien} />}
      </SeccionTutor>
      </View>

      {/* 4. Duración y recompensa, lado a lado */}
      <SeccionTutor numero={4} titulo="¿Cuánto dura y cuánto gana?" bajada="Gana minutos de pantalla al aprobarla." completa={listas.premio}>
        <View style={styles.contadores}>
          <ContadorCompacto
            etiqueta="Dura"
            valor={`${b.duracion} min`}
            que="la duración"
            onMenos={() => cambiar({ duracion: limitar(b.duracion - 5) })}
            onMas={() => cambiar({ duracion: limitar(b.duracion + 5) })}
          />
          <ContadorCompacto
            etiqueta="Gana"
            valor={`${b.recompensa} min`}
            que="la recompensa"
            onMenos={() => cambiarRecompensa(-5)}
            onMas={() => cambiarRecompensa(5)}
          />
        </View>
      </SeccionTutor>

      {/* 5. Frecuencia */}
      <View onLayout={(e) => (posiciones.current[5] = e.nativeEvent.layout.y)}>
      <SeccionTutor numero={5} titulo="¿Cada cuánto?" completa={listas.frecuencia}>
        <SegmentosTutor<Frecuencia>
          opciones={FRECUENCIAS.map((f) => ({ id: f, texto: f }))}
          valor={b.frecuencia}
          onCambiar={(frecuencia) => {
            cambiar({ frecuencia });
            limpiar('dias');
          }}
        />
        {b.frecuencia === 'Una vez' && (
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>Aparece hasta que la cumpla.</Text>
        )}
        {b.frecuencia === 'Fin de semana' && (
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>Toca el sábado y el domingo.</Text>
        )}
        {b.frecuencia === 'Diaria' && (
          <ElegirDiasTutor
            dias={b.dias}
            onCambiar={(dias) => {
              cambiar({ dias });
              limpiar('dias');
            }}
          />
        )}
        {errores.dias && <TextoError texto={errores.dias} />}
      </SeccionTutor>
      </View>

      {/* Vista previa: así la verá el niño */}
      <View style={[styles.previa, { borderColor: tono.borde }]}>
        <Text style={[textTutor.etiqueta, { color: palette.lilaOscuro }]}>{nino ? `Así la verá ${nino.nombre}` : 'Así la verá el niño'}</Text>
        <View style={styles.previaCabecera}>
          <Animated.View style={[styles.icono, { backgroundColor: fondoTipo, borderColor: tono.borde }]} accessible={false}>
            <Text style={{ fontSize: 24 }}>{b.icono}</Text>
          </Animated.View>
          <View style={{ flex: 1 }}>
            <Text style={[textTutor.h3, { color: palette.tinta }]}>{b.titulo.trim() || 'Nombre de la misión'}</Text>
            <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
              {b.subtitulo?.trim() || `${b.categoria} · ${b.duracion} min`}
            </Text>
            <Text style={[textTutor.mini, { color: tono.texto }]}>{b.categoria}</Text>
          </View>
        </View>
        {pasos
          .filter((p) => p.trim())
          .map((p, i) => (
            <View key={i} style={styles.previaPaso}>
              <View style={[styles.previaPunto, { backgroundColor: tono.fuerte }]} />
              <Text style={[textTutor.cuerpo, { color: palette.tinta, flex: 1 }]}>{p.trim()}</Text>
            </View>
          ))}
        <View style={styles.premios} accessible accessibilityLabel={`Al aprobarla gana ${b.xp} XP y ${b.recompensa} minutos`}>
          <EtiquetaTutor texto={`+${b.xp} XP`} fondo={palette.ambarClaro} color={palette.ambarOscuro} />
          <EtiquetaTutor texto={`+${b.recompensa} min`} fondo={palette.esmeraldaClaro} color={palette.esmeraldaOscuro} />
        </View>
      </View>

      <Pressable
        onPress={asignar}
        style={({ pressed }) => [styles.asignar, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
        accessibilityLabel={nino ? `Asignar la misión a ${nino.nombre}` : 'Asignar la misión'}
      >
        <Icono nombre="check" color={palette.blanco} tamano={16} />
        <Text style={[textTutor.boton, { color: palette.blanco }]}>{nino ? `Asignar a ${nino.nombre}` : 'Asignar misión'}</Text>
      </Pressable>

      {/* Confirmación: misión asignada */}
      <Ventana visible={asignada !== null} onCerrar={() => setAsignada(null)}>
        {asignada && (
          <ExitoAnimado
            esquina={
              // Cerrar: deja la misión asignada y vuelve al formulario
              <Pressable
                onPress={() => setAsignada(null)}
                style={({ pressed }) => [styles.cerrar, pressed && { opacity: 0.7 }]}
                accessibilityRole="button"
                accessibilityLabel="Cerrar aviso"
                hitSlop={8}
              >
                <Icono nombre="cerrar" color={palette.tinta} tamano={16} />
              </Pressable>
            }
          >
            <Text style={[textTutor.h1, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
              ¡Misión asignada!
            </Text>
            <Text style={[textTutor.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
              {ninos[asignada.asignadaA]?.nombre} ya puede ver{' '}
              <Text style={{ fontFamily: textTutor.etiqueta.fontFamily, color: palette.tinta }}>
                "{asignada.titulo.trim()}"
              </Text>{' '}
              en su lista.
            </Text>
            <View style={styles.acciones}>
              <Boton
                texto="Ver misiones"
                onPress={() => {
                  setAsignada(null);
                  verMisiones();
                }}
                modo="tutor"
                variante="secundario"
                icono="casa"
                style={styles.botonFlex}
              />
              <Boton
                texto="Crear otra"
                onPress={otra}
                modo="tutor"
                icono="mas"
                style={styles.botonFlex}
              />
            </View>
            <Boton
              texto="Deshacer"
              onPress={deshacer}
              modo="tutor"
              variante="texto"
              icono="deshacer"
              accessibilityLabel={`Deshacer: quitar la misión de ${ninos[asignada.asignadaA]?.nombre ?? 'la lista'} y volver a editarla`}
            />
          </ExitoAnimado>
        )}
      </Ventana>
    </Screen>
  );
}

/**
 * Tarjeta de una idea de misión. Lo importante manda: el premio va grande abajo ("+40 min de
 * pantalla"), el tipo es una etiqueta chica arriba y las ideas de la web llevan una franja verde
 * con "GUIKIDD" en el borde (se reconocen de lejos). La duración se lee en VoiceOver y en el
 * formulario al cargarla.
 */
function TarjetaIdea({
  actividad: a,
  gusto,
  deLaWeb,
  elegida,
  onPress,
}: {
  actividad: Actividad;
  /** Gusto del niño con el que combina (si hay). */
  gusto?: string;
  /** Añadida desde la web con "Añadir a la app". */
  deLaWeb?: boolean;
  elegida: boolean;
  onPress: () => void;
}) {
  const t = colorCategoria[a.categoria];
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.idea,
        styles.ideaTarjeta,
        deLaWeb && styles.ideaConFranja,
        { backgroundColor: t.fondo, borderColor: elegida ? t.fuerte : t.borde },
        elegida && styles.ideaElegida,
        pressed && { opacity: 0.85 },
      ]}
      accessibilityRole="button"
      accessibilityState={{ selected: elegida }}
      accessibilityLabel={`${deLaWeb ? 'Desde la web. ' : ''}${a.titulo}. ${a.descripcion}. Dura ${a.duracion} minutos y gana ${a.minutos} minutos.${
        gusto ? ` Le gusta ${gusto}.` : ''
      }`}
      accessibilityHint="Carga esta actividad en el formulario"
    >
      <View style={styles.ideaCabecera}>
        <View style={[styles.ideaIcono, { backgroundColor: palette.blanco }]}>
          <Text style={{ fontSize: 22 }}>{a.icono}</Text>
        </View>
        {elegida ? (
          <View style={[styles.ideaMarca, { backgroundColor: t.fuerte }]}>
            <TextoConCheck color={palette.blanco} style={textTutor.mini}>
              Cargada
            </TextoConCheck>
          </View>
        ) : (
          <View style={styles.ideaTipo}>
            <Text style={[textTutor.mini, { color: t.texto }]}>{a.categoria}</Text>
          </View>
        )}
      </View>
      <Text style={[textTutor.h3, { color: palette.tinta }]} numberOfLines={2}>
        {a.titulo}
      </Text>
      <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]} numberOfLines={2}>
        {a.descripcion}
      </Text>
      {gusto && (
        <Text style={[textTutor.mini, { color: palette.verdeOscuro }]}>
          Le gusta: {gusto}
        </Text>
      )}
      {/* El premio, grande: es lo que más importa al elegir */}
      <View style={styles.ideaPremio}>
        <Text style={styles.ideaPremioNumero}>+{a.minutos}</Text>
        <Text style={[textTutor.etiqueta, { color: palette.esmeraldaOscuro }]}>min de pantalla</Text>
      </View>
      {/* Franja de marca: solo las ideas que vienen de la web de Guikidd */}
      {deLaWeb && (
        <View style={styles.franja} accessible={false}>
          {'GUIKIDD'.split('').map((letra, i) => (
            <Text key={i} style={styles.franjaLetra}>
              {letra}
            </Text>
          ))}
        </View>
      )}
    </Pressable>
  );
}

/** Ideas que se muestran en la fila de "Ideas de misiones" (más la tarjeta de la web). */
const IDEAS_VISIBLES = 3;

/** Error junto al campo, anunciado a VoiceOver (WCAG 3.3.1). */
function TextoError({ texto }: { texto: string }) {
  return (
    <Text style={[textTutor.etiqueta, { color: colors.error }]} accessibilityRole="alert">
      {texto}
    </Text>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  centro: { textAlign: 'center' },
  grupo: { gap: space.xs + 2 },
  ideas: { gap: space.md },
  // La fila sale hasta el borde de la pantalla para que se note que se desliza.
  ideasScroll: { marginHorizontal: -space.lg },
  ideasFila: { gap: space.sm, paddingHorizontal: space.lg, paddingBottom: space.xs },
  idea: {
    width: 214,
    gap: space.xs,
    backgroundColor: palette.blanco,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.md,
    ...sombra,
  },
  ideaElegida: { borderWidth: 2 },
  ideaTarjeta: { minHeight: 236, gap: space.xs + 2, borderRadius: radius.lg, overflow: 'hidden' },
  // Deja lugar a la franja de la derecha.
  ideaConFranja: { paddingRight: space.md + 28 },
  ideaTipo: {
    backgroundColor: palette.blanco,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
  },
  ideaPremio: { marginTop: 'auto', paddingTop: space.xs },
  ideaPremioNumero: { fontFamily: fonts.tituloBold, fontSize: 36, lineHeight: 40, color: palette.esmeraldaOscuro },
  franja: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 28,
    backgroundColor: palette.verdeOscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  franjaLetra: { fontFamily: fonts.cuerpoBold, fontSize: 12, lineHeight: 15, color: palette.blanco },
  ideaWeb: {
    minHeight: 236,
    borderRadius: radius.lg,
    justifyContent: 'center',
    borderStyle: 'dashed',
    borderWidth: 1.5,
    borderColor: palette.verdeOscuro,
    backgroundColor: palette.verdeClaro,
  },
  ideaCabecera: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  ideaIcono: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: palette.verdeClaro,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
  },
  ideaMarca: {
    backgroundColor: palette.verdeOscuro,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
  },
  etiqueta: { ...textTutor.etiqueta, color: palette.tinta },
  categorias: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    minHeight: touch.min,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    backgroundColor: palette.blanco,
  },
  chipPunto: { width: 8, height: 8, borderRadius: 4 },
  avance: { gap: space.xs + 2 },
  avanceFila: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.sm, flexWrap: 'wrap' },
  nombreFila: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  icono: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: palette.verdeClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Campo con borde visible (≥ 3:1, WCAG 1.4.11); multilínea para que el texto nunca se salga.
  campo: {
    ...textTutor.cuerpo,
    minHeight: touch.min,
    color: colors.texto,
    backgroundColor: palette.fondo,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    paddingTop: 12,
    paddingBottom: 12,
    textAlignVertical: 'top',
  },
  campoError: { borderColor: colors.error, borderWidth: 2 },
  paso: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  numero: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.verdeClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quitar: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
  agregarPaso: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: palette.verdeOscuro,
    backgroundColor: palette.verdeClaro,
  },
  contadores: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  previa: {
    gap: space.sm + 2,
    backgroundColor: palette.blanco,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: palette.lilaSuave,
    padding: space.md,
    ...sombra,
  },
  previaCabecera: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  previaPaso: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingLeft: space.xs },
  previaPunto: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.lila },
  premios: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2 },
  asignar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min + 8,
    borderRadius: radius.pill,
    backgroundColor: palette.verdeOscuro,
    paddingHorizontal: space.lg,
  },
  ventana: { alignItems: 'center', gap: space.md },
  cerrar: {
    width: touch.min,
    height: touch.min,
    borderRadius: touch.min / 2,
    backgroundColor: palette.fondo,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  acciones: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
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
  botonFlex: { flexGrow: 1, flexBasis: 'auto' },
  botonBorde: { backgroundColor: palette.blanco },
  botonRelleno: { backgroundColor: palette.verdeOscuro },
});
