import { ReactNode, useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { AvatarNino } from '@/components/ui/AvatarNino';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { Ventana } from '@/components/ui/Ventana';
import { Boton } from '@/components/ui/Boton';
import { Icono, NombreIcono } from '@/components/ui/Icono';
import { Logo } from '@/components/brand/Logo';
import { Personajes } from '@/components/brand/Personajes';
import { reiniciarIndicadorModo } from '@/components/ui/IndicadorModo';
import { useAbrirSelectorNino } from '@/components/nino/SelectorNino';
import { useFamilia } from '@/lib/familia';
import { useSesionTutor } from '@/lib/sesionTutor';
import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';

/** Pantalla 1 — Inicio: ¿quién usa Guikidd hoy? (selector de perfil, no hay inicio de sesión). */
export default function Inicio() {
  const router = useRouter();
  const abrirSelector = useAbrirSelectorNino();
  const { ninos, enviar } = useFamilia();
  const [queEsAbierto, setQueEsAbierto] = useState(false);

  // Cada vez que se vuelve al Inicio, el indicador del próximo modo se anima de nuevo.
  const { bloquear } = useSesionTutor();
  useFocusEffect(
    useCallback(() => {
      reiniciarIndicadorModo();
      bloquear(); // Al volver al Inicio, el Modo Tutor queda bloqueado.
    }, [bloquear]),
  );

  // El saludo lo da el indicador del Modo Niño (animado y anunciado a VoiceOver).
  const entrarComo = (id: string) => {
    enviar({ tipo: 'elegirNino', ninoId: id });
    router.push('/nino');
  };

  return (
    <Screen scroll contenidoStyle={styles.contenido}>
      <View style={styles.cabecera}>
        <Logo tamano={52} />
        <Text style={styles.lema}>Tiempo positivo sin candados ni estrés</Text>
        <Text style={[textNino.h1, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
          ¿Quién usa Guikidd hoy?
        </Text>
        <Text style={[textNino.cuerpo, styles.centro, { color: palette.gris }]}>
          Elige tu perfil para entrar.
        </Text>
      </View>

      <TarjetaRol
        icono="🚀"
        insignia={`${Object.keys(ninos).length} ${Object.keys(ninos).length === 1 ? 'perfil' : 'perfiles'}`}
        titulo="¡Soy Niño!"
        descripcion="Explora tus aventuras diarias"
        pie="¡A jugar y ganar tiempo libre!"
        tema="nino"
        onPress={abrirSelector}
        etiquetaAccesible="Soy niño. Explora tus aventuras diarias. Elegir perfil"
      >
        {/* Acceso rápido a cada niño */}
        <View style={styles.ninos}>
          {Object.values(ninos).map((n) => (
            <Pressable
              key={n.id}
              onPress={() => entrarComo(n.id)}
              style={({ pressed }) => [styles.nino, pressed && { transform: [{ scale: 0.97 }] }]}
              accessibilityRole="button"
              accessibilityLabel={`Entrar como ${n.nombre}, ${n.minutos} minutos libres`}
            >
              <AvatarNino nino={n} tamano={40} />
              <Text style={[textNino.cuerpoBold, styles.centro, { color: palette.tinta }]}>{n.nombre}</Text>
              <Text style={[textNino.mini, styles.centro, { color: palette.lilaOscuro }]}>{n.minutos} min libres</Text>
            </Pressable>
          ))}
        </View>
      </TarjetaRol>

      <TarjetaRol
        icono="🌱"
        insignia="Familia"
        titulo="Soy Tutor"
        descripcion="Acompaña y guía con confianza"
        pie="Asignar y aprobar hábitos saludables"
        tema="tutor"
        onPress={() => router.push('/tutor')}
        etiquetaAccesible="Soy tutor. Acompaña y guía con confianza"
      />

      {/* Pacto familiar positivo */}
      <View style={styles.pacto}>
        <View style={styles.pactoIcono}>
          <Text style={{ fontSize: 18 }}>🤝</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[textNino.etiqueta, { color: palette.tinta }]}>Pacto familiar positivo</Text>
          <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>
            Sin bloqueos punitivos. Promovemos autonomía y acuerdos transparentes en casa.
          </Text>
        </View>
      </View>

      <Pressable
        onPress={() => router.push('/registro')}
        style={styles.registro}
        accessibilityRole="button"
        accessibilityLabel="Primera vez en Guikidd. Crear perfil familiar"
      >
        <Text style={[textNino.etiqueta, { color: palette.gris }]}>
          ¿Primera vez? <Text style={{ color: palette.verdeOscuro }}>Crear perfil familiar</Text>
        </Text>
      </Pressable>

      <Pressable
        onPress={() => setQueEsAbierto(true)}
        style={({ pressed }) => [styles.queEsBoton, pressed && { opacity: 0.6 }]}
        accessibilityRole="button"
        accessibilityLabel="¿Qué es Guikidd?"
        accessibilityHint="Abre una explicación breve"
      >
        <Icono nombre="nuevo" color={palette.lilaOscuro} tamano={13} />
        <Text style={styles.queEs}>¿Qué es Guikidd?</Text>
      </Pressable>

      {/* Los personajes de la web, para que app y web se reconozcan como la misma familia */}
      <View style={{ alignItems: 'center', paddingTop: space.sm }}>
        <Personajes ancho={170} />
      </View>

      <Ventana visible={queEsAbierto} onCerrar={() => setQueEsAbierto(false)}>
        <View style={styles.queEsContenido}>
          <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
            ¿Qué es Guikidd?
          </Text>
          <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>
            Una app para que el tiempo de pantalla se gane con hábitos sanos, sin castigos ni candados.
          </Text>
          {QUE_ES.map((p) => (
            <View key={p.texto} style={styles.queEsPunto}>
              <View style={[styles.queEsIcono, { backgroundColor: p.fondo }]}>
                <Icono nombre={p.icono} color={p.color} tamano={16} />
              </View>
              <Text style={[textNino.cuerpo, { color: palette.tinta, flex: 1 }]}>{p.texto}</Text>
            </View>
          ))}
          <Boton texto="Entendido" onPress={() => setQueEsAbierto(false)} icono="check" ancho />
        </View>
      </Ventana>
    </Screen>
  );
}

/** Los tres pasos de Guikidd, con ícono y texto (no solo color). */
const QUE_ES: { icono: NombreIcono; texto: string; fondo: string; color: string }[] = [
  { icono: 'misiones', texto: 'El tutor crea misiones: leer, ordenar, jugar afuera…', fondo: palette.lilaClaro, color: palette.lilaOscuro },
  { icono: 'checkCirculo', texto: 'El niño las cumple paso a paso y avisa con un toque.', fondo: palette.esmeraldaClaro, color: palette.esmeraldaOscuro },
  { icono: 'trofeo', texto: 'Al aprobarlas gana XP y minutos de pantalla para usar cuando quiera.', fondo: palette.ambarClaro, color: palette.ambarOscuro },
];

/** Colores de cada tarjeta de rol. Ambas comparten la misma estructura. */
const TEMAS = {
  nino: {
    degradado: palette.ninoTarjeta,
    borde: palette.ninoTarjetaBorde,
    icono: palette.lila,
    texto: palette.lilaOscuro, // 5.9:1 sobre la franja blanca
    boton: palette.lilaOscuro, // texto blanco 6.0:1
  },
  tutor: {
    degradado: palette.tutorTarjeta,
    borde: palette.tutorTarjetaBorde,
    icono: palette.verde,
    texto: palette.verdeOscuro, // 5.0:1 sobre la franja blanca
    boton: palette.verdeOscuro, // texto blanco 5.3:1
  },
} as const;

type PropsTarjeta = {
  icono: string;
  insignia: string;
  titulo: string;
  descripcion: string;
  pie: string;
  tema: keyof typeof TEMAS;
  onPress: () => void;
  etiquetaAccesible: string;
  children?: ReactNode;
};

/**
 * Tarjeta para elegir rol. Las dos tarjetas usan este mismo componente para que
 * títulos, insignias, textos y el botón "Entrar" queden siempre en la misma posición.
 */
function TarjetaRol({ icono, insignia, titulo, descripcion, pie, tema, onPress, etiquetaAccesible, children }: PropsTarjeta) {
  const t = TEMAS[tema];
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiquetaAccesible}>
      <LinearGradient
        colors={t.degradado}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.tarjeta, { borderColor: t.borde }]}
      >
        {/* Cabecera: ícono a la izquierda; insignia, título y descripción alineados a la izquierda */}
        <View style={styles.filaTitulo}>
          <View style={[styles.icono, { backgroundColor: t.icono }]} accessible={false}>
            <Text style={styles.emoji}>{icono}</Text>
          </View>
          <View style={styles.textos}>
            <Text style={[styles.insignia, { color: t.texto }]}>{insignia}</Text>
            <Text style={[textNino.h2, { color: palette.tinta }]}>{titulo}</Text>
            <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>{descripcion}</Text>
          </View>
        </View>

        {children}

        {/* Franja inferior: texto a la izquierda (se ajusta en varias líneas) y "Entrar" a la derecha */}
        <View style={styles.pie}>
          <Text style={[textNino.etiqueta, styles.pieTexto, { color: t.texto }]}>{pie}</Text>
          <View style={[styles.entrar, { backgroundColor: t.boton }]}>
            <Text style={[textNino.etiqueta, { color: palette.blanco }]}>Entrar →</Text>
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingVertical: space.lg, maxWidth: 560 },
  cabecera: { alignItems: 'center', gap: space.sm, marginBottom: space.sm },
  lema: {
    ...textNino.etiqueta,
    textAlign: 'center',
    color: palette.lilaOscuro,
    backgroundColor: palette.lilaClaro,
    paddingHorizontal: space.lg,
    paddingVertical: space.xs + 2,
    borderRadius: radius.md,
    overflow: 'hidden',
    marginTop: space.sm,
  },
  centro: { textAlign: 'center' },
  tarjeta: { borderRadius: radius.lg, borderWidth: 2, padding: space.lg + 4, gap: space.lg, ...sombra },
  // El ícono parte a la misma altura que la insignia ("3 perfiles", "Familia").
  filaTitulo: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md + 2 },
  icono: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra,
    shadowOpacity: 0.15,
  },
  emoji: { fontSize: 26 },
  textos: { flex: 1, alignItems: 'flex-start', gap: 2 },
  insignia: {
    ...textNino.mini,
    backgroundColor: palette.blancoVelado,
    paddingHorizontal: space.sm + 2,
    paddingVertical: 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
    marginBottom: space.xs,
  },
  // Con más de 3 niños, los botones pasan a otra fila (nunca se achican bajo 96 px).
  ninos: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  nino: {
    flexGrow: 1,
    flexBasis: 96,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: space.sm + 2,
    paddingHorizontal: space.xs,
    minHeight: touch.min + 24,
    borderRadius: radius.sm,
    backgroundColor: palette.blancoVelado,
    borderWidth: 1,
    borderColor: palette.lilaSuave,
  },
  pie: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: palette.blancoVelado,
    borderRadius: radius.lg,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    paddingVertical: space.sm,
  },
  // flex: 1 hace que el texto use todo el espacio libre y pase a otra línea en vez de cortarse.
  pieTexto: { flex: 1 },
  entrar: {
    minHeight: touch.min,
    paddingHorizontal: space.lg,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pacto: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
    backgroundColor: palette.ambarFondo,
    borderWidth: 1,
    borderColor: palette.ambarSuave,
    borderRadius: radius.lg,
    padding: space.lg,
  },
  pactoIcono: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: palette.ambarSuave,
    alignItems: 'center',
    justifyContent: 'center',
  },
  registro: { minHeight: touch.min, alignItems: 'center', justifyContent: 'center' },
  queEsBoton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: space.xs + 2,
    minHeight: touch.min,
    paddingHorizontal: space.md,
  },
  queEs: { ...textNino.etiqueta, color: palette.lilaOscuro },
  queEsContenido: { gap: space.md },
  queEsPunto: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  queEsIcono: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
