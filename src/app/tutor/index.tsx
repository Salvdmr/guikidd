import { useState } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { Icono } from '@/components/ui/Icono';
import { Boton } from '@/components/ui/Boton';
import { CifraResumen, IndicadorModoTutor } from '@/components/tutor/Comunes';
import { PerfilTutor } from '@/components/tutor/PerfilTutor';
import { DesplegableNino } from '@/components/tutor/DesplegableNino';
import { FormularioHijo } from '@/components/tutor/FormularioHijo';
import { AvisoAyudas } from '@/components/tutor/AyudaTutor';
import { PropuestasTutor } from '@/components/tutor/PropuestasTutor';
import { BotonNuevaMision } from '@/components/tutor/BotonNuevaMision';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { useFamilia } from '@/lib/familia';
import { restanteMs } from '@/lib/tiempoLibre';
import { ganadoHoy } from '@/lib/estadisticas';
import { useReducedMotion } from '@/lib/useReducedMotion';

import { palette, radius, sombra, space, textTutor, touch } from '@/theme/tokens';

/** Pantalla 7 — Inicio del tutor: resumen del día y aprobación con un toque. */
export default function InicioTutor() {
  const router = useRouter();
  const { ninos, misiones, misionesDe, misionesDeHoy, eventos, tiempos } = useFamilia();
  const reducido = useReducedMotion();
  // Solo un niño desplegado a la vez, para no sobrecargar la pantalla. Empiezan todos cerrados.
  const [abierto, setAbierto] = useState<string | null>(null);
  // Formulario "Agregar hijo o hija": visible = debe verse; montado = sigue en pantalla mientras sale.
  const [formVisible, setFormVisible] = useState(false);
  const [formMontado, setFormMontado] = useState(false);
  const animarAlto = () => {
    if (!reducido) {
      LayoutAnimation.configureNext(
        LayoutAnimation.create(240, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity),
      );
    }
  };
  const abrirFormulario = () => {
    animarAlto();
    setFormMontado(true);
    setFormVisible(true);
  };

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
  // "Cumplidas" sale de las misiones de hoy; "esperan tu visto bueno" es el mismo número de la franja
  // "por aprobar" (todas las enviadas, aunque sean de otro día), para que nunca se contradigan.
  const deHoy = listaNinos.flatMap((n) => misionesDeHoy(n.id));
  const cumplidasHoy = deHoy.filter((m) => m.estado === 'aprobada').length;
  const minutosFamilia = listaNinos.reduce((t, n) => t + n.minutos, 0);
  const xpFamilia = listaNinos.reduce((t, n) => t + n.xp, 0);
  const mensajeHoy =
    deHoy.length === 0
      ? 'Todavía no hay misiones para hoy. Crea una con «Nueva misión».'
      : `Hoy tus hijos cumplieron ${cumplidasHoy} de ${deHoy.length} ${deHoy.length === 1 ? 'misión' : 'misiones'}.` +
        (pendientes > 0 ? ` ${pendientes} ${pendientes === 1 ? 'espera' : 'esperan'} tu visto bueno.` : '');

  return (
    <View style={{ flex: 1 }}>
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoTutor />

      <PerfilTutor pendientes={pendientes} />

      {/* Actividades hechas en la web: el código de la tarjeta naranja da XP a los niños */}
      <Boton
        texto="Canjear código de la web"
        onPress={() => router.push('/canjear-codigo')}
        modo="tutor"
        icono="ticket"
        ancho
        accessibilityHint="Para dar el premio de una actividad que terminaron en la web de Guikidd"
      />

      {/* Apps con candado: elegir cuáles y la guía para bloquearlas en su teléfono */}
      <Boton
        texto="Apps con candado"
        onPress={() => router.push('/apps-candado')}
        modo="tutor"
        variante="secundario"
        icono="candado"
        ancho
        accessibilityHint="Elige las apps que más usan tus hijos y cómo ponerles candado en su teléfono"
      />

      {/* Si un niño canjeó minutos en una app con candado, el tutor se la abre en su teléfono */}
      {listaNinos.map((n) => {
        const t = tiempos[n.id];
        if (!t || restanteMs(t) <= 0 || !n.appsCandado?.some((a) => a.nombre === t.app.nombre)) return null;
        return (
          <Pressable
            key={n.id}
            onPress={() => router.push({ pathname: '/apps-candado', params: { nino: n.id } })}
            style={({ pressed }) => [styles.canje, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel={`${n.nombre} canjeó ${t.minutos} minutos de ${t.app.nombre}. Dale el tiempo en su teléfono. Toca para ver cómo`}
          >
            <Text style={{ fontSize: 22 }} accessible={false}>{t.app.icono}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[textTutor.etiqueta, { color: palette.ambarTexto }]}>
                {n.nombre} canjeó {t.minutos} min de {t.app.nombre}
              </Text>
              <Text style={[textTutor.mini, { color: palette.ambarTexto }]}>Dale el tiempo en su teléfono · Ver cómo</Text>
            </View>
            <Icono nombre="adelante" color={palette.ambarTexto} tamano={13} />
          </Pressable>
        );
      })}

      {/* Mensaje positivo */}
      <View style={styles.mensaje}>
        <Text style={{ fontSize: 16 }}>🌱</Text>
        <Text style={[textTutor.mini, { color: palette.verdeOscuro, flex: 1 }]}>
          {mensajeHoy}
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
        </View>
        <View style={styles.cifras}>
          {/* Mismo formato en las tres: número solo arriba y etiqueta de dos líneas abajo. */}
          <CifraResumen valor={cumplidasHoy} linea1="Misiones" linea2="cumplidas" />
          <CifraResumen valor={ganadoHoy(eventos)} linea1="Minutos" linea2="ganados hoy" />
          <CifraResumen valor={xpFamilia} linea1="XP" linea2="familiar" />
        </View>
        <View
          style={styles.disponible}
          accessible
          accessibilityLabel={`Tiempo libre disponible de la familia: ${minutosFamilia} minutos`}
        >
          <View style={styles.disponibleTexto}>
            <Icono nombre="espera" color={palette.blanco} tamano={13} />
            <Text style={[textTutor.mini, { color: palette.blanco, flexShrink: 1 }]}>Tiempo libre de la familia</Text>
          </View>
          <NumeroAnimado valor={minutosFamilia} sufijo=" min" style={[textTutor.etiqueta, { color: palette.blanco }]} />
        </View>
      </LinearGradient>

      {/* Pedidos de ayuda de los niños: lo más urgente, arriba */}
      <AvisoAyudas />

      {/* Ideas de misión que propusieron los niños */}
      <PropuestasTutor />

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

        {/* Agregar otro hijo o hija: el botón se convierte en un formulario desplegable */}
        {formMontado ? (
          <FormularioHijo
            abierto={formVisible}
            onCerrar={() => setFormVisible(false)}
            onSalida={() => {
              animarAlto();
              setFormMontado(false);
            }}
          />
        ) : (
          <Pressable
            onPress={abrirFormulario}
            style={({ pressed }) => [styles.agregar, pressed && { backgroundColor: palette.verdeSuave }]}
            accessibilityRole="button"
            accessibilityState={{ expanded: false }}
            accessibilityLabel="Agregar hijo o hija"
            accessibilityHint="Abre un formulario aquí mismo"
          >
            <Icono nombre="mas" color={palette.verdeOscuro} tamano={16} />
            <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Agregar hijo o hija</Text>
          </Pressable>
        )}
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

      {/* Espacio para que "Nueva misión" (flotante) no tape lo último de la lista */}
      <View style={{ height: 64 }} />
    </Screen>
    <BotonNuevaMision />
    </View>
  );
}

const styles = StyleSheet.create({
  canje: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: touch.min,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: palette.ambarClaro,
  },
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  filaEntre: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  mensaje: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    backgroundColor: palette.verdeClaro,
    borderWidth: 1,
    borderColor: palette.verdeSuave,
    borderRadius: radius.lg,
    padding: space.md,
  },
  disponibleTexto: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, flexShrink: 1 },
  resumen: { borderRadius: radius.lg, padding: space.lg + 4, gap: space.md, ...sombra, shadowOpacity: 0.15 },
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
    borderRadius: radius.lg,
    padding: space.lg,
  },
  agregar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min + 4,
    borderRadius: 24,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: palette.verdeOscuro,
    backgroundColor: palette.verdeClaro,
  },
});
