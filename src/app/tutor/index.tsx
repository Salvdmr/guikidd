import { useState } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { Icono } from '@/components/ui/Icono';
import { CifraResumen, EncabezadoTutor, IndicadorModoTutor } from '@/components/tutor/Comunes';
import { DesplegableNino } from '@/components/tutor/DesplegableNino';
import { FormularioHijo } from '@/components/tutor/FormularioHijo';
import { AvisoAyudas } from '@/components/tutor/AyudaTutor';
import { PropuestasTutor } from '@/components/tutor/PropuestasTutor';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { Ventana } from '@/components/ui/Ventana';
import { useAviso } from '@/components/ui/Aviso';
import { useFamilia } from '@/lib/familia';
import { borrarPin } from '@/lib/pin';
import { borrarFoto } from '@/lib/fotoNino';
import { ganadoHoy } from '@/lib/estadisticas';
import { useReducedMotion } from '@/lib/useReducedMotion';

import { palette, radius, sombra, space, textTutor, touch } from '@/theme/tokens';

/** Pantalla 7 — Inicio del tutor: resumen del día y aprobación con un toque. */
export default function InicioTutor() {
  const router = useRouter();
  const { tutor, ninos, misiones, misionesDe, eventos, enviar } = useFamilia();
  const aviso = useAviso();
  // Confirmación antes de borrar el progreso (acción que no se puede deshacer, WCAG 3.3.4).
  const [confirmarRestablecer, setConfirmarRestablecer] = useState(false);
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
  const listas = misiones.filter((m) => m.estado === 'aprobada' || m.estado === 'enviada').length;
  const minutosFamilia = listaNinos.reduce((t, n) => t + n.minutos, 0);
  const xpFamilia = listaNinos.reduce((t, n) => t + n.xp, 0);
  const porcentajeMetas = misiones.length ? Math.round((listas / misiones.length) * 100) : 0;

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoTutor />

      <EncabezadoTutor
        titulo={`¡Hola, ${tutor.nombre}! 👋`}
        tituloAccesible={`¡Hola, ${tutor.nombre}!`}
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
        </View>
        <View style={styles.cifras}>
          {/* Mismo formato en las tres: número solo arriba y etiqueta de dos líneas abajo. */}
          <CifraResumen valor={listas} linea1="Misiones" linea2="listas" />
          <CifraResumen valor={ganadoHoy(eventos)} linea1="Minutos" linea2="ganados hoy" />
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

      <Pressable
        onPress={() => router.push('/nueva-mision')}
        style={({ pressed }) => [styles.nueva, pressed && { backgroundColor: palette.verdeHeroFin }]}
        accessibilityRole="button"
      >
        <Icono nombre="mas" color={palette.blanco} tamano={14} />
        <Text style={[textTutor.boton, { color: palette.blanco }]}>Nueva misión</Text>
      </Pressable>

      {/* Volver a los datos de ejemplo (por ejemplo, antes de una presentación). Discreto y con confirmación. */}
      <Pressable
        onPress={() => setConfirmarRestablecer(true)}
        style={styles.restablecer}
        accessibilityRole="button"
        accessibilityLabel="Restablecer datos de ejemplo"
        accessibilityHint="Pide confirmación antes de borrar el progreso guardado"
      >
        <Icono nombre="deshacer" color={palette.tintaSuave} tamano={13} />
        <Text style={[textTutor.etiqueta, { color: palette.tintaSuave }]}>Restablecer datos de ejemplo</Text>
      </Pressable>

      <Ventana visible={confirmarRestablecer} onCerrar={() => setConfirmarRestablecer(false)}>
        <View style={styles.confirmar}>
          <Text style={[textTutor.h2, { color: palette.tinta }]} accessibilityRole="header">
            ¿Volver a los datos de ejemplo?
          </Text>
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
            Se borrará el progreso guardado en este teléfono: misiones enviadas y aprobadas, minutos ganados,
            misiones asignadas, tus hijos y tu PIN (vuelve a ser 1234). No se puede deshacer.
          </Text>
          <View style={styles.confirmarAcciones}>
            <Pressable
              onPress={() => setConfirmarRestablecer(false)}
              style={({ pressed }) => [styles.botonPar, styles.botonBorde, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
            >
              <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Cancelar</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                // Las fotos de los niños no se quedan en el teléfono al volver a los datos de ejemplo.
                Object.values(ninos).forEach((n) => n.foto && borrarFoto(n.foto));
                enviar({ tipo: 'restablecer' });
                borrarPin(); // Vuelve el PIN de ejemplo (1234).
                setConfirmarRestablecer(false);
                aviso('↩️', 'Listo: volviste a los datos de ejemplo.');
              }}
              style={({ pressed }) => [styles.botonPar, styles.botonPeligro, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              accessibilityLabel="Sí, restablecer los datos de ejemplo"
            >
              <Icono nombre="deshacer" color={palette.blanco} tamano={13} />
              <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Restablecer</Text>
            </Pressable>
          </View>
        </View>
      </Ventana>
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
  restablecer: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    minHeight: touch.min,
    paddingHorizontal: space.md,
  },
  confirmar: { gap: space.md },
  confirmarAcciones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs },
  // Mismo par de botones de la app; el que borra usa coral (alerta), no verde.
  botonPar: {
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
  },
  botonBorde: { backgroundColor: palette.blanco, borderColor: palette.verdeOscuro },
  botonPeligro: { backgroundColor: palette.coralOscuro, borderColor: palette.coralOscuro },
});
