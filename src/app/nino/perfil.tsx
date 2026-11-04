import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { Icono, NombreIcono } from '@/components/ui/Icono';
import { IconoCategoria } from '@/components/ui/IconoCategoria';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { TextoConCheck } from '@/components/ui/TextoConCheck';
import { Ventana } from '@/components/ui/Ventana';
import { IndicadorModoNino } from '@/components/nino/IndicadorModoNino';
import { useAbrirSelectorNino } from '@/components/nino/SelectorNino';
import { useFamilia } from '@/lib/familia';
import { leerEnVoz } from '@/lib/audioguia';
import { cumplidasDe, favoritasDe, Insignia, insigniasDe, rachaDe } from '@/lib/estadisticas';
import { calcularNivel } from '@/lib/progreso';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { Categoria, GUSTOS, PropuestaMision } from '@/lib/datos';
import { colorCategoria, palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';

/** Hasta cuántas ideas pueden esperar respuesta a la vez (para no llenar al tutor de pedidos). */
const MAX_ESPERANDO = 3;

/** Color de cada gusto: el del tipo de misión más parecido. */
const COLOR_GUSTO: Record<string, Categoria> = {
  Deportes: 'Física',
  Bailar: 'Física',
  Naturaleza: 'Física',
  Lectura: 'Cognitiva',
  Ciencia: 'Cognitiva',
  Música: 'Creativa',
  'Dibujo y arte': 'Creativa',
  Construir: 'Creativa',
  Manualidades: 'Creativa',
  Cocinar: 'Hogar',
  Animales: 'Social',
  Videojuegos: 'Social',
};

/**
 * Perfil del niño ("Mi mundo"): quién es, qué ha logrado, qué le gusta y qué quiere hacer.
 * Todo sale de datos reales: la bitácora (logros, racha, favoritas) y sus gustos.
 * Animaciones cortas que se apagan con "Reducir movimiento"; textos de 16 px o más e ícono + texto.
 */
export default function Perfil() {
  const router = useRouter();
  const abrirSelector = useAbrirSelectorNino();
  const reducido = useReducedMotion();
  const { ninoActivo: nino, eventos, propuestas, tutor, enviar } = useFamilia();
  const [insigniaAbierta, setInsigniaAbierta] = useState<Insignia | null>(null);
  const [editandoGustos, setEditandoGustos] = useState(false);

  const nivel = calcularNivel(nino.xp);
  const insignias = insigniasDe(eventos, nino.id, nino.xp);
  // Primero las ganadas; después las que faltan, para que siempre se vea lo logrado.
  const ordenadas = [...insignias].sort((a, b) => Number(b.lograda) - Number(a.lograda));
  const logradas = insignias.filter((i) => i.lograda).length;
  const proxima = insignias.find((i) => !i.lograda);
  const favoritas = favoritasDe(eventos, nino.id);
  const gustos = nino.gustos ?? [];
  const misIdeas = propuestas.filter((p) => p.ninoId === nino.id);
  const esperando = misIdeas.filter((p) => p.estado === 'esperando').length;

  // Al entrar, las respuestas del tutor quedan como vistas (se quita el número de la pestaña).
  useFocusEffect(
    useCallback(() => {
      enviar({ tipo: 'verPropuestas', ninoId: nino.id });
    }, [enviar, nino.id]),
  );

  // El avatar da un salto al entrar o al cambiar de niño.
  const salto = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reducido) return;
    salto.setValue(0.6);
    const a = Animated.spring(salto, { toValue: 1, friction: 4, tension: 90, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [nino.id, reducido, salto]);

  const abrirInsignia = (i: Insignia) => {
    setInsigniaAbierta(i);
    leerEnVoz(i.lograda ? `${i.titulo}. ¡La lograste! ${i.meta}.` : `${i.titulo}. ${i.meta}. Llevas ${i.avance}.`);
  };

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoNino />

      {/* 1. Mi tarjeta de explorador */}
      <LinearGradient
        colors={[palette.lilaHeroInicio, palette.lilaHeroFin]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroFila}>
          <Animated.View style={[styles.avatar, { transform: [{ scale: salto }] }]} accessible={false}>
            <Text style={{ fontSize: 40 }}>{nino.avatar}</Text>
          </Animated.View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[textNino.display, { color: palette.blanco }]} accessibilityRole="header">
              {nino.nombre}
            </Text>
            <Text style={[textNino.etiqueta, { color: palette.blanco }]}>
              Nivel {nivel.nivel} · {nivel.nombre}
            </Text>
          </View>
        </View>

        <View accessible accessibilityLabel={`Tienes ${nivel.xpActual} XP${nivel.xpSiguienteNivel ? ` de ${nivel.xpSiguienteNivel}` : ''}`} style={{ gap: space.xs }}>
          <ProgressBar progreso={nivel.progreso} color={palette.ambarBorde} fondo={palette.sombraClara} alto={10} etiquetaAccesible="Avance de tu nivel" />
          <Text style={[textNino.mini, { color: palette.blanco }]}>
            {nivel.xpSiguienteNivel ? `${nivel.xpActual} de ${nivel.xpSiguienteNivel} XP` : `${nivel.xpActual} XP`}
          </Text>
        </View>

        <View style={styles.cifras}>
          <Cifra valor={cumplidasDe(eventos, nino.id)} texto="misiones" />
          <Cifra valor={rachaDe(eventos, nino.id)} texto="días de racha" />
          <Cifra valor={logradas} texto="insignias" />
        </View>

        <Pressable onPress={abrirSelector} style={styles.cambiar} accessibilityRole="button" accessibilityLabel="Cambiar de niño">
          <Icono nombre="cambiar" color={palette.blanco} tamano={14} />
          <Text style={[textNino.etiqueta, { color: palette.blanco }]}>Cambiar niño</Text>
        </Pressable>
      </LinearGradient>

      {/* 4. Proponer una misión: lo más invitador, arriba */}
      <Pressable
        onPress={() => router.push('/proponer-mision')}
        disabled={esperando >= MAX_ESPERANDO}
        style={({ pressed }) => [pressed && { transform: [{ scale: 0.98 }] }]}
        accessibilityRole="button"
        accessibilityState={{ disabled: esperando >= MAX_ESPERANDO }}
        accessibilityLabel={esperando >= MAX_ESPERANDO ? `Ya tienes ${esperando} ideas esperando a ${tutor.nombre}` : '¿Tienes una idea? Propón tu misión'}
      >
        <LinearGradient
          colors={[palette.ambarFondo, palette.ambarClaro]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.proponer}
        >
          <View style={styles.proponerIcono} accessible={false}>
            <Text style={{ fontSize: 28 }}>💡</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[textNino.h3, { color: palette.ambarTexto }]}>¿Tienes una idea?</Text>
            <Text style={[textNino.cuerpo, { color: palette.ambarTexto }]}>
              {esperando >= MAX_ESPERANDO ? `Ya tienes ${esperando} ideas esperando a ${tutor.nombre}.` : '¡Propón tu propia misión!'}
            </Text>
          </View>
          {esperando < MAX_ESPERANDO && <Icono nombre="adelante" color={palette.ambarTexto} tamano={16} />}
        </LinearGradient>
      </Pressable>

      {/* Mis ideas: qué respondió el tutor */}
      {misIdeas.length > 0 && (
        <View style={styles.seccion}>
          <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
            Mis ideas
          </Text>
          {misIdeas.slice(0, 3).map((p) => (
            <FilaIdea key={p.id} idea={p} tutorNombre={tutor.nombre} />
          ))}
        </View>
      )}

      {/* 2. Mis logros */}
      <View style={styles.seccion}>
        <View style={{ gap: 2 }}>
          <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
            Mis logros
          </Text>
          <Text style={[textNino.cuerpo, { color: palette.gris }]}>
            Tienes {logradas} de {insignias.length}. Son tuyas para siempre.
          </Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filaScroll}
          contentContainerStyle={styles.fila}
        >
          {ordenadas.map((i) => (
            <Pressable
              key={i.id}
              onPress={() => abrirInsignia(i)}
              style={({ pressed }) => [styles.insignia, !i.lograda && styles.insigniaPendiente, pressed && { transform: [{ scale: 0.96 }] }]}
              accessibilityRole="button"
              accessibilityLabel={`${i.titulo}: ${i.lograda ? 'lograda' : `por lograr, ${i.avance}`}. Toca para saber más`}
            >
              <View style={[styles.insigniaCirculo, { backgroundColor: i.lograda ? palette.ambarClaro : palette.campo }]}>
                <Text style={{ fontSize: 28, opacity: i.lograda ? 1 : 0.35 }}>{i.emoji}</Text>
              </View>
              <Text style={[textNino.etiqueta, styles.centro, { color: palette.tinta }]} numberOfLines={2}>
                {i.titulo}
              </Text>
              {i.lograda ? (
                <TextoConCheck color={palette.esmeraldaOscuro} style={textNino.mini}>
                  Lograda
                </TextoConCheck>
              ) : (
                <View style={styles.avance}>
                  <Icono nombre="candado" color={palette.gris} tamano={11} />
                  <Text style={[textNino.mini, { color: palette.gris }]}>{i.avance}</Text>
                </View>
              )}
            </Pressable>
          ))}
        </ScrollView>
        {proxima && (
          <View style={styles.proxima}>
            <Icono nombre="nuevo" color={palette.lilaOscuro} tamano={14} />
            <Text style={[textNino.cuerpo, { color: palette.lilaOscuro, flex: 1 }]}>
              Cerca de lograr: {proxima.titulo} ({proxima.avance})
            </Text>
          </View>
        )}
      </View>

      {/* 3. Sus actividades favoritas: "Cambiar" solo aparece si ya eligió (si no, basta el botón grande) */}
      <View style={styles.seccion}>
        <View style={styles.cabecera}>
          <Text style={[textNino.h2, { color: palette.tinta, flexShrink: 1 }]} accessibilityRole="header">
            ¿Cuál es tu actividad favorita?
          </Text>
          {gustos.length > 0 && (
            <Pressable
              onPress={() => setEditandoGustos(true)}
              style={styles.enlace}
              accessibilityRole="button"
              accessibilityLabel="Cambiar mis actividades favoritas"
            >
              <Icono nombre="lapiz" color={palette.lilaOscuro} tamano={13} />
              <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Cambiar</Text>
            </Pressable>
          )}
        </View>
        {gustos.length === 0 ? (
          <Pressable onPress={() => setEditandoGustos(true)} style={styles.vacio} accessibilityRole="button">
            <Icono nombre="mas" color={palette.lilaOscuro} tamano={15} />
            <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Elegir mis favoritas</Text>
          </Pressable>
        ) : (
          <View style={styles.burbujas}>
            {gustos.map((g) => (
              <Burbuja key={g} texto={g} />
            ))}
          </View>
        )}
      </View>

      {/* Las que más ha hecho: salen solas de la bitácora */}
      <View style={styles.seccion}>
        <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
          Las que más haces
        </Text>
        {favoritas.length === 0 ? (
          <Text style={[textNino.cuerpo, { color: palette.gris }]}>
            Cuando cumplas misiones, aquí verás las que más haces.
          </Text>
        ) : (
          favoritas.map((f, i) => (
            <View
              key={f.titulo}
              style={styles.favorita}
              accessible
              accessibilityLabel={`Número ${i + 1}: ${f.titulo}, ${f.veces === 1 ? 'una vez' : `${f.veces} veces`}`}
            >
              <IconoCategoria icono={f.icono} categoria={f.categoria} tamano={48} />
              <View style={{ flex: 1 }}>
                <Text style={[textNino.cuerpoBold, { color: palette.tinta }]}>{f.titulo}</Text>
                <Text style={[textNino.mini, { color: palette.gris }]}>{f.veces === 1 ? '1 vez' : `${f.veces} veces`}</Text>
              </View>
              <Text style={[textNino.h3, { color: palette.lilaOscuro }]}>{i + 1}</Text>
            </View>
          ))
        )}
      </View>

      {/* Insignia en grande: cómo se gana (también se escucha) */}
      <Ventana visible={insigniaAbierta !== null} onCerrar={() => setInsigniaAbierta(null)}>
        {insigniaAbierta && (
          <View style={styles.ventana}>
            <View style={[styles.insigniaGrande, { backgroundColor: insigniaAbierta.lograda ? palette.ambarClaro : palette.campo }]}>
              <Text style={{ fontSize: 56, opacity: insigniaAbierta.lograda ? 1 : 0.35 }}>{insigniaAbierta.emoji}</Text>
            </View>
            <Text style={[textNino.h1, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
              {insigniaAbierta.titulo}
            </Text>
            <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>{insigniaAbierta.meta}</Text>
            {insigniaAbierta.lograda ? (
              <TextoConCheck color={palette.esmeraldaOscuro} style={textNino.etiqueta}>
                ¡La lograste!
              </TextoConCheck>
            ) : (
              <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Llevas {insigniaAbierta.avance}</Text>
            )}
            <Pressable onPress={() => setInsigniaAbierta(null)} style={styles.botonRelleno} accessibilityRole="button">
              <Text style={[textNino.boton, { color: palette.blanco }]}>¡Genial!</Text>
            </Pressable>
          </View>
        )}
      </Ventana>

      {/* Elegir gustos */}
      <Ventana visible={editandoGustos} onCerrar={() => setEditandoGustos(false)}>
        <View style={{ gap: space.md }}>
          <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
            ¿Cuál es tu actividad favorita?
          </Text>
          <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>
            Puedes elegir varias. Así {tutor.nombre} verá ideas que te encanten.
          </Text>
          <View style={styles.burbujas}>
            {GUSTOS.map((g) => {
              const elegido = gustos.includes(g);
              const t = colorCategoria[COLOR_GUSTO[g] ?? 'Cognitiva'];
              return (
                <Pressable
                  key={g}
                  onPress={() =>
                    enviar({
                      tipo: 'cambiarGustos',
                      ninoId: nino.id,
                      gustos: elegido ? gustos.filter((x) => x !== g) : [...gustos, g],
                    })
                  }
                  style={[
                    styles.burbuja,
                    { minHeight: touch.min, backgroundColor: elegido ? t.fuerte : t.fondo, borderColor: elegido ? t.fuerte : palette.bordeControl },
                  ]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: elegido }}
                  accessibilityLabel={g}
                >
                  <TextoConCheck activo={elegido} color={elegido ? palette.blanco : t.texto} style={textNino.etiqueta}>
                    {g}
                  </TextoConCheck>
                </Pressable>
              );
            })}
          </View>
          <Pressable onPress={() => setEditandoGustos(false)} style={styles.botonRelleno} accessibilityRole="button">
            <Text style={[textNino.boton, { color: palette.blanco }]}>Listo</Text>
          </Pressable>
        </View>
      </Ventana>
    </Screen>
  );
}

/** Cifra del encabezado: cuenta hacia arriba al entrar. */
function Cifra({ valor, texto }: { valor: number; texto: string }) {
  return (
    <View style={styles.cifra} accessible accessibilityLabel={`${valor} ${texto}`}>
      <NumeroAnimado valor={valor} style={[textNino.h1, { color: palette.blanco, fontVariant: ['tabular-nums'] }]} />
      <Text style={[textNino.mini, styles.centro, { color: palette.blanco }]}>{texto}</Text>
    </View>
  );
}

/** Burbuja de un gusto, con el color de su tema. */
function Burbuja({ texto }: { texto: string }) {
  const t = colorCategoria[COLOR_GUSTO[texto] ?? 'Cognitiva'];
  return (
    <View style={[styles.burbuja, { backgroundColor: t.fondo, borderColor: t.borde }]}>
      <View style={[styles.punto, { backgroundColor: t.fuerte }]} />
      <Text style={[textNino.etiqueta, { color: t.texto }]}>{texto}</Text>
    </View>
  );
}

/** Una idea propuesta y qué respondió el tutor. Siempre en positivo: nunca "rechazada". */
function FilaIdea({ idea: p, tutorNombre }: { idea: PropuestaMision; tutorNombre: string }) {
  const estado: { icono: NombreIcono; texto: string; color: string } =
    p.estado === 'aceptada'
      ? { icono: 'checkCirculo', texto: `¡${tutorNombre} aceptó tu idea!`, color: palette.esmeraldaOscuro }
      : p.estado === 'guardada'
        ? { icono: 'acuerdo', texto: `${tutorNombre} la guardó para otro día`, color: palette.lilaOscuro }
        : { icono: 'espera', texto: `Esperando a ${tutorNombre}`, color: palette.ambarOscuro };
  return (
    <View style={styles.favorita} accessible accessibilityLabel={`${p.titulo}. ${estado.texto}`}>
      <IconoCategoria icono={p.icono} categoria={p.categoria} tamano={48} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[textNino.cuerpoBold, { color: palette.tinta }]}>{p.titulo}</Text>
        <View style={styles.avance}>
          <Icono nombre={estado.icono} color={estado.color} tamano={14} />
          <Text style={[textNino.mini, { color: estado.color, flexShrink: 1 }]}>{estado.texto}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  centro: { textAlign: 'center' },
  hero: { borderRadius: 28, padding: space.lg, gap: space.md, ...sombra },
  heroFila: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cifras: { flexDirection: 'row', gap: space.sm },
  cifra: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: palette.sombraClara,
    borderRadius: radius.md,
    paddingVertical: space.sm + 2,
    paddingHorizontal: space.xs,
  },
  cambiar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs + 2, minHeight: touch.min },
  proponer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: palette.ambarBorde,
    padding: space.md,
    ...sombra,
  },
  proponerIcono: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seccion: { gap: space.md },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  enlace: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, minHeight: touch.min, paddingLeft: space.sm },
  // La fila sale hasta el borde de la pantalla para que se note que se desliza.
  filaScroll: { marginHorizontal: -space.lg },
  fila: { gap: space.sm + 2, paddingHorizontal: space.lg, paddingBottom: space.xs },
  insignia: {
    width: 128,
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: palette.blanco,
    borderRadius: 20,
    padding: space.md,
    ...sombra,
  },
  insigniaPendiente: { backgroundColor: palette.fondo, shadowOpacity: 0, elevation: 0, borderWidth: 1, borderColor: palette.borde },
  insigniaCirculo: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  avance: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  proxima: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: palette.lilaClaro,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  burbujas: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  burbuja: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  punto: { width: 8, height: 8, borderRadius: 4 },
  vacio: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min + 4,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: palette.lilaOscuro,
    backgroundColor: palette.lilaClaro,
  },
  favorita: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: palette.blanco,
    borderRadius: 20,
    padding: space.md,
    ...sombra,
  },
  ventana: { alignItems: 'center', gap: space.md },
  insigniaGrande: { width: 112, height: 112, borderRadius: 56, alignItems: 'center', justifyContent: 'center' },
  botonRelleno: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: touch.min + 4,
    borderRadius: radius.md,
    backgroundColor: palette.lilaOscuro,
    paddingHorizontal: space.lg,
  },
});
