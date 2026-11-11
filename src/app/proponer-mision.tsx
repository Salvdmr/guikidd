import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Icono } from '@/components/ui/Icono';
import { IconoCategoria } from '@/components/ui/IconoCategoria';
import { useFamilia } from '@/lib/familia';
import { leerEnVoz } from '@/lib/audioguia';
import { anunciar } from '@/lib/anunciar';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { ACTIVIDADES, Actividad } from '@/lib/actividades';
import { Categoria } from '@/lib/datos';
import { colorCategoria, colors, palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';
import { FondoMotivos } from '@/components/nino/FondoMotivos';

/** Los tipos de misión en palabras de niño. */
const TIPOS: { categoria: Categoria; texto: string; icono: string }[] = [
  { categoria: 'Física', texto: 'Moverme', icono: '⚽' },
  { categoria: 'Creativa', texto: 'Crear algo', icono: '🎨' },
  { categoria: 'Cognitiva', texto: 'Aprender', icono: '🧠' },
  { categoria: 'Hogar', texto: 'Ayudar en casa', icono: '🏠' },
  { categoria: 'Social', texto: 'Estar con mi familia', icono: '🤝' },
];

/** Desde esta edad se ofrece escribir la idea (los más chicos eligen entre ideas listas). */
const EDAD_ESCRIBIR = 9;

/**
 * Proponer una misión: el niño la inventa en 3 pasos muy simples, uno por pantalla.
 *  1. ¿Qué quieres hacer? (tipo con ícono grande)
 *  2. Cuéntala (ideas listas según su edad y gustos; desde los 9 años también puede escribirla)
 *  3. Enviarla al tutor.
 * El niño propone, pero no decide los minutos: el premio lo define el tutor.
 * Cada pregunta se puede escuchar. Las transiciones se apagan con "Reducir movimiento".
 */
export default function ProponerMision() {
  const router = useRouter();
  const reducido = useReducedMotion();
  const { ninoActivo: nino, tutor, enviar } = useFamilia();
  const [paso, setPaso] = useState(1);
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [idea, setIdea] = useState<Actividad | null>(null);
  const [texto, setTexto] = useState('');
  const [enviada, setEnviada] = useState(false);

  const tipo = TIPOS.find((t) => t.categoria === categoria);
  const titulo = idea?.titulo ?? texto.trim();
  const icono = idea?.icono ?? tipo?.icono ?? '⭐';

  // Ideas del tipo elegido que sirven para su edad; primero las que combinan con sus gustos.
  const ideas = ACTIVIDADES.filter(
    (a) => a.categoria === categoria && nino.edad >= a.edades[0] && nino.edad <= a.edades[1],
  )
    .sort((a, b) => puntaje(b, nino.gustos) - puntaje(a, nino.gustos))
    .slice(0, 4);

  // Cada paso entra deslizándose un poco.
  const entrada = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reducido) return;
    entrada.setValue(0);
    const a = Animated.timing(entrada, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [paso, enviada, reducido, entrada]);
  const animado = {
    opacity: entrada,
    transform: [{ translateX: entrada.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
  };

  const cerrar = () => (router.canGoBack() ? router.back() : router.replace('/nino/perfil'));
  const atras = () => (paso === 1 ? cerrar() : setPaso(paso - 1));

  const mandar = () => {
    if (!categoria || titulo.length < 3) return;
    enviar({ tipo: 'proponerMision', ninoId: nino.id, titulo, categoria, icono, actividadId: idea?.id });
    setEnviada(true);
    const mensaje = `¡Listo! Le mandamos tu idea a ${tutor.nombre}.`;
    anunciar(mensaje);
  };

  if (enviada) {
    return (
      <Screen scroll decoracion={<FondoMotivos />} contenidoStyle={styles.contenido}>
        <Animated.View style={[styles.listo, animado]}>
          <View style={[styles.listoIcono, { backgroundColor: palette.ambarClaro }]} accessible={false}>
            <Text style={{ fontSize: 56 }}>💡</Text>
          </View>
          <Text style={[textNino.display, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
            ¡Qué buena idea!
          </Text>
          <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
            Le mandamos <Text style={{ fontFamily: textNino.cuerpoBold.fontFamily, color: palette.tinta }}>"{titulo}"</Text> a{' '}
            {tutor.nombre}. Cuando te responda, lo verás en tu perfil.
          </Text>
          <Pressable onPress={cerrar} style={({ pressed }) => [styles.principal, pressed && { opacity: 0.85 }]} accessibilityRole="button">
            <Icono nombre="perfil" color={palette.blanco} tamano={16} />
            <Text style={[textNino.boton, { color: palette.blanco }]}>Volver a mi perfil</Text>
          </Pressable>
        </Animated.View>
      </Screen>
    );
  }

  const pregunta =
    paso === 1 ? '¿Qué quieres hacer?' : paso === 2 ? 'Cuéntanos tu idea' : `¿Se la mandamos a ${tutor.nombre}?`;

  return (
    <Screen scroll decoracion={<FondoMotivos />} contenidoStyle={styles.contenido}>
      {/* Volver y avance: tres puntos, con texto para VoiceOver */}
      <View style={styles.barra}>
        <Pressable onPress={atras} style={styles.volver} accessibilityRole="button" accessibilityLabel={paso === 1 ? 'Volver a mi perfil' : 'Volver al paso anterior'} hitSlop={8}>
          <Icono nombre="atras" color={palette.lilaOscuro} tamano={13} />
          <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Volver</Text>
        </Pressable>
        <View style={styles.puntos} accessible accessibilityLabel={`Paso ${paso} de 3`}>
          {[1, 2, 3].map((n) => (
            <View key={n} style={[styles.punto, n <= paso && styles.puntoActivo]} />
          ))}
        </View>
      </View>

      <Animated.View style={[{ gap: space.lg }, animado]}>
        <View style={styles.preguntaFila}>
          <Text style={[textNino.h1, { color: palette.tinta, flex: 1 }]} accessibilityRole="header">
            {pregunta}
          </Text>
          <Pressable onPress={() => leerEnVoz(pregunta)} style={styles.escuchar} accessibilityRole="button" accessibilityLabel="Escuchar la pregunta">
            <Icono nombre="parlante" color={palette.lilaOscuro} tamano={18} />
          </Pressable>
        </View>

        {/* Paso 1: tipo */}
        {paso === 1 && (
          <View style={styles.tipos}>
            {TIPOS.map((t) => {
              const c = colorCategoria[t.categoria];
              return (
                <Pressable
                  key={t.categoria}
                  onPress={() => {
                    setCategoria(t.categoria);
                    setIdea(null);
                    setTexto('');
                    setPaso(2);
                  }}
                  style={({ pressed }) => [styles.tipo, { backgroundColor: c.fondo, borderColor: c.borde }, pressed && { transform: [{ scale: 0.97 }] }]}
                  accessibilityRole="button"
                  accessibilityLabel={t.texto}
                >
                  <View style={styles.tipoIcono} accessible={false}>
                    <Text style={{ fontSize: 30 }}>{t.icono}</Text>
                  </View>
                  <Text style={[textNino.h3, styles.centro, { color: c.texto }]}>{t.texto}</Text>
                </Pressable>
              );
            })}
            {/* Más ideas: el catálogo de la web de Guikidd (solo esa web, sin internet libre) */}
            <Pressable
              onPress={() => router.push({ pathname: '/web-actividades', params: { modo: 'nino' } })}
              style={({ pressed }) => [styles.web, pressed && { transform: [{ scale: 0.98 }] }]}
              accessibilityRole="button"
              accessibilityLabel="Explorar más ideas en la web de Guikidd"
              accessibilityHint={`Eliges una idea y se la mandamos a ${tutor.nombre}`}
            >
              <View style={styles.webIcono} accessible={false}>
                <Icono nombre="nuevo" color={palette.blanco} tamano={18} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[textNino.h3, { color: palette.lilaProfundo }]}>Explorar más ideas</Text>
                <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>En la web de Guikidd</Text>
              </View>
              <Icono nombre="adelante" color={palette.lilaOscuro} tamano={14} />
            </Pressable>
          </View>
        )}

        {/* Paso 2: idea lista o escrita */}
        {paso === 2 && (
          <View style={{ gap: space.md }}>
            <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>Toca una idea{nino.edad >= EDAD_ESCRIBIR ? ' o escribe la tuya' : ''}.</Text>
            {ideas.map((a) => (
              <Pressable
                key={a.id}
                onPress={() => {
                  setIdea(a);
                  setTexto('');
                  setPaso(3);
                }}
                style={({ pressed }) => [styles.idea, pressed && { transform: [{ scale: 0.98 }] }]}
                accessibilityRole="button"
                accessibilityLabel={`${a.titulo}. ${a.descripcion}`}
              >
                <IconoCategoria icono={a.icono} categoria={a.categoria} tamano={52} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[textNino.h3, { color: palette.tinta }]}>{a.titulo}</Text>
                  <Text style={[textNino.cuerpo, { color: palette.gris }]}>{a.descripcion}</Text>
                </View>
                <Icono nombre="adelante" color={palette.lilaOscuro} tamano={14} />
              </Pressable>
            ))}
            {nino.edad >= EDAD_ESCRIBIR && (
              <View style={{ gap: space.xs + 2 }}>
                <Text style={[textNino.etiqueta, { color: palette.tinta }]} nativeID="idea-propia">
                  Mi propia idea
                </Text>
                <TextInput
                  value={texto}
                  onChangeText={(t) => {
                    setTexto(t);
                    setIdea(null);
                  }}
                  placeholder="Ej.: Armar una pista de autos"
                  placeholderTextColor={palette.gris}
                  style={styles.campo}
                  accessibilityLabelledBy="idea-propia"
                  accessibilityLabel="Mi propia idea"
                  maxLength={40}
                  returnKeyType="done"
                />
                <Pressable
                  onPress={() => setPaso(3)}
                  disabled={texto.trim().length < 3}
                  style={({ pressed }) => [styles.principal, texto.trim().length < 3 && { opacity: 0.5 }, pressed && { opacity: 0.85 }]}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: texto.trim().length < 3 }}
                  accessibilityLabel="Seguir con mi idea"
                >
                  <Text style={[textNino.boton, { color: palette.blanco }]}>Seguir</Text>
                  <Icono nombre="adelante" color={palette.blanco} tamano={14} />
                </Pressable>
              </View>
            )}
          </View>
        )}

        {/* Paso 3: revisar y enviar */}
        {paso === 3 && categoria && (
          <View style={{ gap: space.lg }}>
            <View style={[styles.resumen, { backgroundColor: colorCategoria[categoria].fondo, borderColor: colorCategoria[categoria].borde }]}>
              <IconoCategoria icono={icono} categoria={categoria} tamano={72} fondoBlanco />
              <Text style={[textNino.h2, styles.centro, { color: palette.tinta }]}>{titulo}</Text>
              {idea && <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>{idea.descripcion}</Text>}
            </View>
            <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
              {tutor.nombre} la verá y elegirá cuántos minutos ganas.
            </Text>
            <Pressable onPress={mandar} style={({ pressed }) => [styles.principal, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityLabel={`Enviar mi idea a ${tutor.nombre}`}>
              <Icono nombre="check" color={palette.blanco} tamano={16} />
              <Text style={[textNino.boton, { color: palette.blanco }]}>Enviar a {tutor.nombre}</Text>
            </Pressable>
          </View>
        )}
      </Animated.View>
    </Screen>
  );
}

const puntaje = (a: Actividad, gustos: string[] = []) => a.gustos.filter((g) => gustos.includes(g)).length;

const styles = StyleSheet.create({
  web: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: touch.min + 16,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: palette.lilaOscuro,
    backgroundColor: palette.lilaClaro,
  },
  webIcono: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.lilaOscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  centro: { textAlign: 'center' },
  barra: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  volver: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, minHeight: touch.min },
  puntos: { flexDirection: 'row', gap: space.sm },
  punto: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: palette.bordeControl },
  puntoActivo: { backgroundColor: palette.lilaOscuro, borderColor: palette.lilaOscuro },
  preguntaFila: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  escuchar: {
    width: touch.min,
    height: touch.min,
    borderRadius: touch.min / 2,
    backgroundColor: palette.lilaClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipos: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tipo: {
    flexGrow: 1,
    flexBasis: 140,
    alignItems: 'center',
    gap: space.sm,
    borderRadius: 24,
    borderWidth: 2,
    padding: space.lg,
  },
  tipoIcono: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: palette.blanco,
    borderRadius: 22,
    padding: space.md,
    ...sombra,
  },
  campo: {
    ...textNino.cuerpo,
    minHeight: touch.min,
    color: colors.texto,
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
  },
  resumen: { alignItems: 'center', gap: space.md, borderRadius: 28, borderWidth: 2, padding: space.xl },
  principal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min + 8,
    borderRadius: radius.md,
    backgroundColor: palette.lilaOscuro,
    paddingHorizontal: space.lg,
    alignSelf: 'stretch',
  },
  listo: { alignItems: 'center', gap: space.lg, paddingTop: space.xl * 2 },
  listoIcono: { width: 112, height: 112, borderRadius: 56, alignItems: 'center', justifyContent: 'center' },
});
