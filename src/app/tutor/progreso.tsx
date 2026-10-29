import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { IconoCategoria } from '@/components/ui/IconoCategoria';
import type { Categoria } from '@/lib/datos';
import { CifraResumen, EncabezadoTutor, EtiquetaTutor, IndicadorModoTutor, SegmentosTutor } from '@/components/tutor/Comunes';
import { Icono } from '@/components/ui/Icono';
import { GraficoSemana } from '@/components/tutor/GraficoSemana';
import { useFamilia } from '@/lib/familia';
import { habitosDe, rachaDe, resumenSemanaDe, semanaDe } from '@/lib/estadisticas';
import { palette, radius, sombra, space, textTutor } from '@/theme/tokens';


/** Pantalla 9 — Reporte semanal: actividad real vs tiempo de pantalla. */
export default function Progreso() {
  const { ninos, ninoActivoId, eventos } = useFamilia();
  const [ninoId, setNinoId] = useState(ninoActivoId);
  // Al abrir se elige hoy (el último de los 7 días).
  const [diaElegido, setDiaElegido] = useState(6);

  const nino = ninos[ninoId] ?? Object.values(ninos)[0];
  // Todo se calcula desde la bitácora de eventos de este niño.
  const semana = semanaDe(eventos, nino.id);
  const resumen = resumenSemanaDe(eventos, nino.id);
  const racha = rachaDe(eventos, nino.id);
  const habitos = habitosDe(eventos, nino.id).slice(0, 3);
  const masActividad = resumen.real >= resumen.pantalla;
  const sinDatos = resumen.real === 0 && resumen.pantalla === 0;

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoTutor />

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
          <CifraResumen valor={resumen.misiones} linea1="Misiones" linea2="aprobadas" />
          <CifraResumen valor={racha} linea1="Días de" linea2="racha" />
          <CifraResumen valor={resumen.xp} linea1="XP" linea2="ganados" />
        </View>
      </LinearGradient>

      {/* Balance de la semana: calculado y sin culpas (pacto no punitivo) */}
      <View style={[styles.balance, !masActividad && !sinDatos && styles.balanceNeutro]}>
        <Icono
          nombre={sinDatos ? 'nuevo' : masActividad ? 'checkCirculo' : 'acuerdo'}
          color={masActividad || sinDatos ? palette.esmeraldaOscuro : palette.ambarOscuro}
          tamano={18}
        />
        <View style={{ flex: 1 }}>
          <Text style={[textTutor.etiqueta, { color: masActividad || sinDatos ? palette.esmeraldaTexto : palette.ambarTexto }]}>
            {sinDatos
              ? `Aún no hay datos de ${nino.nombre} esta semana`
              : masActividad
                ? `¡Buen equilibrio de ${nino.nombre}!`
                : 'Una semana con más pantalla'}
          </Text>
          <Text style={[textTutor.mini, { color: masActividad || sinDatos ? palette.esmeraldaOscuro : palette.ambarTexto }]}>
            {sinDatos
              ? 'Cuando apruebes sus misiones y use su tiempo libre, verás aquí su balance.'
              : `Esta semana hizo ${resumen.real} min de actividades y usó ${resumen.pantalla} min de pantalla. ${
                  masActividad ? '¡Más actividad que pantalla!' : 'Una misión al aire libre puede equilibrarlo.'
                }`}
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
          {!sinDatos && (
            <View style={[styles.balanceEstado, !masActividad && { backgroundColor: palette.ambarClaro }]}>
              <Icono
                nombre={masActividad ? 'checkCirculo' : 'acuerdo'}
                color={masActividad ? palette.verdeOscuro : palette.ambarOscuro}
                tamano={14}
              />
              <Text style={[textTutor.etiqueta, { color: masActividad ? palette.verdeOscuro : palette.ambarTexto }]}>
                {masActividad ? 'Balance positivo' : 'Más pantalla esta semana'}
              </Text>
            </View>
          )}
        </View>

        {/* Gráfico animado + tarjeta del día elegido */}
        <GraficoSemana semana={semana} elegido={diaElegido} onElegir={setDiaElegido} claveAnimacion={ninoId} />
      </View>

      {/* Hábitos con mayor impacto */}
      <View style={{ gap: space.sm }}>
        <Text style={[textTutor.h2, { color: palette.tinta }]} accessibilityRole="header">
          Hábitos con mayor impacto
        </Text>
        {habitos.length === 0 ? (
          <Text style={[textTutor.cuerpo, { color: palette.gris }]}>
            Cuando apruebes misiones de {nino.nombre}, verás aquí qué tipo de actividad le aporta más.
          </Text>
        ) : (
          habitos.map((h) => (
            <Habito
              key={h.categoria}
              icono={h.icono}
              categoria={h.categoria}
              titulo={NOMBRE_HABITO[h.categoria]}
              detalle={`${h.cantidad} ${h.cantidad === 1 ? 'misión aprobada' : 'misiones aprobadas'} esta semana`}
              minutos={`${h.duracion} min`}
            />
          ))
        )}
      </View>
    </Screen>
  );
}

/** Nombre de cada tipo de hábito, en palabras simples. */
const NOMBRE_HABITO = {
  Cognitiva: 'Lectura y estudio',
  Física: 'Juego activo',
  Hogar: 'Ayuda en casa',
  Creativa: 'Arte y música',
  Social: 'Tiempo en familia',
} as const;

function Habito(p: { icono: string; categoria: Categoria; titulo: string; detalle: string; minutos: string }) {
  return (
    <View style={styles.habito} accessible accessibilityLabel={`${p.titulo}, ${p.detalle}, ${p.minutos}`}>
      <View style={[styles.fila, { flexShrink: 1 }]}>
        <IconoCategoria icono={p.icono} categoria={p.categoria} tamano={40} />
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
  balanceNeutro: { backgroundColor: palette.ambarFondo, borderColor: palette.ambarSuave },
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
