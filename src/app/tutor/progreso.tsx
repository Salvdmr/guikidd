import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { CifraResumen, EncabezadoTutor, EtiquetaTutor, IndicadorModoTutor, SegmentosTutor } from '@/components/tutor/Comunes';
import { Icono } from '@/components/ui/Icono';
import { GraficoSemana } from '@/components/tutor/GraficoSemana';
import { useFamilia } from '@/lib/familia';
import { SEMANA, TUTOR } from '@/lib/datos';
import { palette, radius, sombra, space, textTutor } from '@/theme/tokens';


/** Pantalla 9 — Reporte semanal: actividad real vs tiempo de pantalla. */
export default function Progreso() {
  const { ninos, ninoActivoId, misionesDe } = useFamilia();
  const [ninoId, setNinoId] = useState(ninoActivoId);
  const [diaElegido, setDiaElegido] = useState(4);

  const nino = ninos[ninoId];
  const hechas = misionesDe(nino.id).filter((m) => m.estado === 'aprobada' || m.estado === 'enviada').length;

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoTutor nombre={TUTOR.nombre} />

      <EncabezadoTutor titulo="Progreso semanal" bajada="Cómo va el equilibrio de cada hijo." />

      {/* Selector de niño en una sola fila, con partes del mismo ancho (igual que el filtro de Validar) */}
      <SegmentosTutor<string>
        opciones={Object.values(ninos).map((n) => ({ id: n.id, texto: n.nombre }))}
        valor={ninoId}
        onCambiar={setNinoId}
      />

      {/* Resumen semanal */}
      <LinearGradient colors={[palette.verdeOscuro, palette.verdeHeroFin]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.resumen}>
        <Text style={[textTutor.h3, { color: palette.blanco }]}>Resumen de {nino.nombre} · esta semana</Text>
        {/* Mismo formato que el resumen de Misiones: número que cuenta + etiqueta de dos líneas */}
        <View style={styles.cifras}>
          <CifraResumen valor={hechas} linea1="Misiones" linea2="hechas" />
          <CifraResumen valor={nino.rachaDias} linea1="Días de" linea2="racha" />
          <CifraResumen valor={nino.xp} linea1="XP" linea2="ganados" />
        </View>
      </LinearGradient>

      <View style={styles.balance}>
        <Text style={{ fontSize: 20 }}>🌟</Text>
        <View style={{ flex: 1 }}>
          <Text style={[textTutor.etiqueta, { color: palette.esmeraldaTexto }]}>¡Gran balance familiar de {nino.nombre}!</Text>
          <Text style={[textTutor.mini, { color: palette.esmeraldaOscuro }]}>
            {nino.nombre} dedicó un <Text style={{ fontFamily: textTutor.etiqueta.fontFamily }}>35% más de tiempo</Text> a
            actividades al aire libre y lectura activa durante esta semana.
          </Text>
        </View>
      </View>

      {/* Gráfico interactivo */}
      <View style={styles.tarjeta}>
        {/* Encabezado del gráfico apilado: título, bajada y estado debajo (nunca chocan) */}
        <View style={styles.graficoCabecera}>
          <Text style={[textTutor.h2, { color: palette.tinta }]} accessibilityRole="header">
            Pantalla vs actividad real
          </Text>
          <Text style={[textTutor.cuerpoMedio, { color: palette.gris }]}>Minutos por día. Toca un día para ver el detalle.</Text>
          <View style={styles.balanceEstado}>
            <Icono nombre="checkCirculo" color={palette.verdeOscuro} tamano={14} />
            <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Balance positivo</Text>
          </View>
        </View>

        {/* Gráfico animado + tarjeta del día elegido */}
        <GraficoSemana semana={SEMANA} elegido={diaElegido} onElegir={setDiaElegido} claveAnimacion={ninoId} />
      </View>

      {/* Hábitos con mayor impacto */}
      <View style={{ gap: space.sm }}>
        <Text style={[textTutor.h2, { color: palette.tinta }]} accessibilityRole="header">
          Hábitos con mayor impacto
        </Text>
        <Habito icono="📖" titulo="Lectura antes de dormir" detalle="5 de 7 días completados" minutos="+100 min" />
        <Habito icono="🚲" titulo="Juego activo al aire libre" detalle="4 sesiones registradas" minutos="+120 min" />
      </View>
    </Screen>
  );
}

function Habito(p: { icono: string; titulo: string; detalle: string; minutos: string }) {
  return (
    <View style={styles.habito} accessible accessibilityLabel={`${p.titulo}, ${p.detalle}, ${p.minutos}`}>
      <View style={[styles.fila, { flexShrink: 1 }]}>
        <View style={styles.habitoIcono}>
          <Text style={{ fontSize: 20 }}>{p.icono}</Text>
        </View>
        <View style={{ flexShrink: 1 }}>
          <Text style={[textTutor.h3, { color: palette.tinta }]}>{p.titulo}</Text>
          <Text style={[textTutor.mini, { color: palette.gris }]}>{p.detalle}</Text>
        </View>
      </View>
      <EtiquetaTutor texto={p.minutos} fondo={palette.verdeClaro} color={palette.verdeOscuro} />
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2 },
  graficoCabecera: { gap: space.xs, alignItems: 'flex-start' },
  balanceEstado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    backgroundColor: palette.verdeClaro,
    paddingHorizontal: space.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginTop: space.xs,
  },
  resumen: { borderRadius: radius.lg, padding: space.lg + 4, gap: space.md, ...sombra, shadowOpacity: 0.15 },
  cifras: { flexDirection: 'row', gap: space.sm + 2 },
  balance: {
    flexDirection: 'row',
    gap: space.md,
    alignItems: 'flex-start',
    backgroundColor: palette.esmeraldaFondo,
    borderWidth: 1,
    borderColor: palette.esmeraldaBorde,
    borderRadius: radius.md,
    padding: space.md + 2,
  },
  tarjeta: {
    backgroundColor: palette.blanco,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.lg + 4,
    gap: space.md,
    ...sombra,
  },
  habito: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    backgroundColor: palette.blanco,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.md + 2,
  },
  habitoIcono: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: palette.verdeClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
