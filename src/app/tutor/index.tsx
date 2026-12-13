import { useState } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Icono } from '@/components/ui/Icono';
import { IndicadorModoTutor } from '@/components/tutor/Comunes';
import { PerfilTutor } from '@/components/tutor/PerfilTutor';
import { DesplegableNino } from '@/components/tutor/DesplegableNino';
import { FormularioHijo } from '@/components/tutor/FormularioHijo';
import { CajonAvisos, useAvisosTutor } from '@/components/tutor/CajonAvisos';
import { PropuestasTutor } from '@/components/tutor/PropuestasTutor';
import { BotonNuevaMision } from '@/components/tutor/BotonNuevaMision';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { useFamilia } from '@/lib/familia';
import { ganadoHoy } from '@/lib/estadisticas';
import { useReducedMotion } from '@/lib/useReducedMotion';

import { palette, radius, sombra, space, textTutor, touch } from '@/theme/tokens';

/** Pantalla 7 — Inicio del tutor: resumen del día y aprobación con un toque. */
export default function InicioTutor() {
  const router = useRouter();
  const { ninos, misionesDe, misionesDeHoy, eventos } = useFamilia();
  const reducido = useReducedMotion();
  // Solo un niño desplegado a la vez, para no sobrecargar la pantalla. Empiezan todos cerrados.
  const [abierto, setAbierto] = useState<string | null>(null);
  // Cajón de pendientes bajo la campana.
  const [cajon, setCajon] = useState(false);
  const { avisos, total: totalAvisos } = useAvisosTutor();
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
  const deHoy = listaNinos.flatMap((n) => misionesDeHoy(n.id));
  const cumplidasHoy = deHoy.filter((m) => m.estado === 'aprobada').length;
  const minutosFamilia = listaNinos.reduce((t, n) => t + n.minutos, 0);
  const xpFamilia = listaNinos.reduce((t, n) => t + n.xp, 0);
  const avance = deHoy.length > 0 ? cumplidasHoy / deHoy.length : 0;
  const alternarCajon = () => {
    animarAlto();
    setCajon((c) => !c);
  };

  return (
    <View style={{ flex: 1 }}>
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoTutor />

      <PerfilTutor avisos={totalAvisos} cajonAbierto={cajon} onCampana={alternarCajon} />

      {/* Campana: misiones por aprobar, pedidos de ayuda y canjes de apps, todo en un cajón */}
      {cajon && <CajonAvisos avisos={avisos} onCerrar={alternarCajon} />}

      {/* Resumen de hoy: avance del día y tres cifras, en una sola tarjeta */}
      <View
        style={styles.resumen}
        accessible
        accessibilityLabel={
          (deHoy.length === 0
            ? 'Hoy todavía no hay misiones. '
            : `Hoy: ${cumplidasHoy} de ${deHoy.length} misiones cumplidas. `) +
          `${ganadoHoy(eventos)} minutos ganados hoy, ${xpFamilia} XP familiar, ${minutosFamilia} minutos libres de la familia.`
        }
      >
        <Text style={[textTutor.mini, styles.rotulo]}>HOY</Text>
        {deHoy.length === 0 ? (
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
            Todavía no hay misiones para hoy. Crea una con «Nueva misión».
          </Text>
        ) : (
          <>
            <Text style={[textTutor.cuerpoMedio, { color: palette.tintaSuave }]}>
              <Text style={styles.grande}>{cumplidasHoy}</Text> de {deHoy.length}{' '}
              {deHoy.length === 1 ? 'misión cumplida' : 'misiones cumplidas'}
            </Text>
            <View style={styles.barra}>
              <View style={[styles.relleno, { width: `${Math.max(avance * 100, cumplidasHoy > 0 ? 4 : 0)}%` }]} />
            </View>
          </>
        )}
        <View style={styles.cifras}>
          <Cifra valor={ganadoHoy(eventos)} etiqueta="min ganados" />
          <View style={styles.divisor} />
          <Cifra valor={xpFamilia} etiqueta="XP familiar" />
          <View style={styles.divisor} />
          <Cifra valor={minutosFamilia} etiqueta="min libres" />
        </View>
      </View>

      {/* Actividades hechas en la web: el código de la tarjeta naranja da XP a los niños */}
      <Pressable
        onPress={() => router.push('/canjear-codigo')}
        style={({ pressed }) => [styles.codigo, pressed && { backgroundColor: palette.verdeClaro }]}
        accessibilityRole="button"
        accessibilityLabel="Canjear código de la web"
        accessibilityHint="Para dar el premio de una actividad que terminaron en la web de Guikidd"
      >
        <Icono nombre="ticket" color={palette.verdeOscuro} tamano={17} />
        <Text style={[textTutor.mini, { color: palette.tintaSuave, flex: 1 }]}>¿Terminaron algo en la web?</Text>
        <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Canjear código</Text>
        <Icono nombre="adelante" color={palette.verdeOscuro} tamano={12} />
      </Pressable>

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
        <Icono nombre="idea" color={palette.verdeOscuro} tamano={18} />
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

function Cifra({ valor, etiqueta }: { valor: number; etiqueta: string }) {
  return (
    <View style={styles.cifra}>
      <NumeroAnimado valor={valor} style={[textTutor.h3, { color: palette.tinta }]} />
      <Text style={[textTutor.mini, { color: palette.gris, textAlign: 'center' }]}>{etiqueta}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  filaEntre: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  resumen: {
    backgroundColor: palette.blanco,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.lg,
    gap: space.sm,
    ...sombra,
    shadowOpacity: 0.06,
  },
  rotulo: { color: palette.gris, letterSpacing: 1, fontFamily: 'DMSans_700Bold' },
  grande: { fontFamily: 'DMSans_700Bold', fontSize: 30, lineHeight: 36, color: palette.tinta },
  barra: { height: 10, borderRadius: 5, backgroundColor: palette.verdeClaro, overflow: 'hidden' },
  relleno: { height: '100%', borderRadius: 5, backgroundColor: palette.verdeOscuro },
  cifras: { flexDirection: 'row', alignItems: 'stretch', borderTopWidth: 1, borderTopColor: palette.borde, paddingTop: space.md, marginTop: space.xs },
  cifra: { flex: 1, alignItems: 'center', gap: 2 },
  divisor: { width: 1, backgroundColor: palette.borde },
  codigo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: touch.min + 4,
    paddingHorizontal: space.md + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borde,
    backgroundColor: palette.blanco,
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
