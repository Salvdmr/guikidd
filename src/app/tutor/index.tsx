import { useState } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { Icono } from '@/components/ui/Icono';
import { CifraResumen, EncabezadoTutor, IndicadorModoTutor } from '@/components/tutor/Comunes';
import { DesplegableNino } from '@/components/tutor/DesplegableNino';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { useFamilia } from '@/lib/familia';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { TUTOR } from '@/lib/datos';
import { palette, radius, sombra, space, textTutor, touch } from '@/theme/tokens';

/** Pantalla 7 — Inicio del tutor: resumen del día y aprobación con un toque. */
export default function InicioTutor() {
  const router = useRouter();
  const { ninos, misiones, misionesDe } = useFamilia();
  const reducido = useReducedMotion();
  // Solo un niño desplegado a la vez, para no sobrecargar la pantalla. Empiezan todos cerrados.
  const [abierto, setAbierto] = useState<string | null>(null);

  const alternar = (id: string) => {
    // La tarjeta crece y se encoge con suavidad (se omite con "Reducir movimiento").
    if (!reducido) {
      LayoutAnimation.configureNext(
        LayoutAnimation.create(280, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity),
      );
    }
    setAbierto((actual) => (actual === id ? null : id));
  };

  const listaNinos = Object.values(ninos);
  const pendientes = misiones.filter((m) => m.estado === 'enviada').length;
  const listas = misiones.filter((m) => m.estado === 'aprobada' || m.estado === 'enviada').length;
  const minutosFamilia = listaNinos.reduce((t, n) => t + n.minutos, 0);
  const xpFamilia = listaNinos.reduce((t, n) => t + n.xp, 0);
  const porcentajeMetas = misiones.length ? Math.round((listas / misiones.length) * 100) : 0;

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoTutor nombre={TUTOR.nombre} />

      <EncabezadoTutor
        titulo={`¡Hola, ${TUTOR.nombre}! 👋`}
        tituloAccesible={`¡Hola, ${TUTOR.nombre}!`}
        bajada="¿Qué hábitos gestionamos hoy?"
        accion={
          pendientes > 0 ? (
            <Pressable
              onPress={() => router.navigate('/tutor/validar')}
              style={styles.pendientes}
              accessibilityRole="button"
              accessibilityLabel={`${pendientes} misiones por aprobar`}
            >
              <View style={styles.punto} />
              <Text style={[textTutor.etiqueta, { color: palette.ambarTexto }]}>{pendientes} por aprobar</Text>
            </Pressable>
          ) : undefined
        }
      />

      {/* Mensaje positivo */}
      <View style={styles.mensaje}>
        <Text style={{ fontSize: 16 }}>🌱</Text>
        <Text style={[textTutor.mini, { color: palette.verdeOscuro, flex: 1 }]}>
          Fomentando acuerdos sanos: hoy tus hijos han completado el{' '}
          <Text style={{ fontFamily: textTutor.etiqueta.fontFamily }}>{porcentajeMetas}% de sus metas</Text> sin alertas.
        </Text>
      </View>

      {/* Resumen de hoy */}
      <LinearGradient
        colors={[palette.verdeOscuro, palette.verdeHeroFin]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.resumen}
      >
        <View style={styles.filaEntre}>
          <Text style={[textTutor.h3, { color: palette.blanco }]}>Resumen de hoy</Text>
          <Text style={styles.actualizado}>● Actualizado hace 5 min</Text>
        </View>
        <View style={styles.cifras}>
          {/* Mismo formato en las tres: número solo arriba y etiqueta de dos líneas abajo. */}
          <CifraResumen valor={listas} linea1="Misiones" linea2="listas" />
          <CifraResumen valor={minutosFamilia} linea1="Minutos" linea2="ganados" />
          <CifraResumen valor={xpFamilia} linea1="XP" linea2="familiar" />
        </View>
        <View
          style={styles.disponible}
          accessible
          accessibilityLabel={`Tiempo libre disponible de la familia: ${minutosFamilia} minutos`}
        >
          <Text style={[textTutor.mini, { color: palette.blanco, flexShrink: 1 }]}>
            ⏱️ Tiempo libre disponible (familia)
          </Text>
          <NumeroAnimado valor={minutosFamilia} sufijo=" min" style={[textTutor.etiqueta, { color: palette.blanco }]} />
        </View>
      </LinearGradient>

      {/* Misiones de hoy: un desplegable por niño */}
      <View style={{ gap: space.md }}>
        <View style={styles.filaEntre}>
          <Text style={[textTutor.h2, { color: palette.tinta }]} accessibilityRole="header">
            Misiones de hoy
          </Text>
          <Pressable onPress={() => router.navigate('/tutor/validar')} accessibilityRole="button" hitSlop={12}>
            <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Historial →</Text>
          </Pressable>
        </View>
        <Text style={[textTutor.mini, { color: palette.gris }]}>Toca a un niño para ver sus misiones.</Text>

        {listaNinos.map((n) => (
          <DesplegableNino
            key={n.id}
            nino={n}
            misiones={misionesDe(n.id)}
            abierto={abierto === n.id}
            onAlternar={() => alternar(n.id)}
          />
        ))}
      </View>

      {/* Tip */}
      <View style={styles.tip}>
        <Text style={{ fontSize: 20 }}>💡</Text>
        <View style={{ flex: 1 }}>
          <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Tip de convivencia digital</Text>
          <Text style={[textTutor.mini, { color: palette.tintaSuave }]}>
            Establecer momentos libres de pantallas durante la cena fortalece la comunicación familiar.
          </Text>
        </View>
      </View>

      <Pressable
        onPress={() => router.navigate('/tutor/biblioteca')}
        style={({ pressed }) => [styles.nueva, pressed && { backgroundColor: palette.verdeHeroFin }]}
        accessibilityRole="button"
      >
        <Icono nombre="mas" color={palette.blanco} tamano={14} />
        <Text style={[textTutor.boton, { color: palette.blanco }]}>Nueva misión</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  filaEntre: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  pendientes: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    backgroundColor: palette.ambarClaro,
    paddingHorizontal: space.md,
    minHeight: touch.min,
    borderRadius: radius.pill,
  },
  punto: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.ambar },
  mensaje: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    backgroundColor: palette.verdeClaro,
    borderWidth: 1,
    borderColor: palette.verdeSuave,
    borderRadius: radius.md,
    padding: space.md,
  },
  resumen: { borderRadius: radius.lg, padding: space.lg + 4, gap: space.md, ...sombra, shadowOpacity: 0.15 },
  actualizado: {
    ...textTutor.mini,
    color: palette.blanco,
    backgroundColor: palette.sombraClara,
    paddingHorizontal: space.sm + 2,
    paddingVertical: 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  cifras: { flexDirection: 'row', gap: space.sm + 2 },
  disponible: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    backgroundColor: palette.sombraClara,
    borderRadius: radius.sm,
    paddingHorizontal: space.md + 2,
    paddingVertical: space.sm,
  },
  tip: {
    flexDirection: 'row',
    gap: space.md,
    alignItems: 'flex-start',
    backgroundColor: palette.verdeClaro,
    borderWidth: 1,
    borderColor: palette.verdeSuave,
    borderRadius: radius.md,
    padding: space.lg,
  },
  nueva: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: touch.min + 4,
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
    backgroundColor: palette.verdeOscuro,
    ...sombra,
    shadowOpacity: 0.2,
  },
});
