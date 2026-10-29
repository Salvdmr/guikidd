import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Icono } from '@/components/ui/Icono';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { useAviso } from '@/components/ui/Aviso';
import { EncabezadoTutor, IndicadorModoTutor, SegmentosTutor } from '@/components/tutor/Comunes';
import { TarjetaMisionTutor } from '@/components/tutor/TarjetaMisionTutor';
import { useFamilia } from '@/lib/familia';

import { palette, radius, space, textTutor, touch } from '@/theme/tokens';

type Filtro = 'pendientes' | 'aprobadas' | 'todas';

/**
 * Pantalla 8 — Por aprobar.
 * Usa las mismas piezas que Misiones: encabezado sutil, tarjetas de misión con
 * "↻ Reprogramar / ✓ Aprobar" y números que cuentan.
 */
export default function Validar() {
  const router = useRouter();
  const aviso = useAviso();
  const { ninos, misiones, esEjemplo } = useFamilia();
  const [filtro, setFiltro] = useState<Filtro>('pendientes');
  const [pendienteAyer, setPendienteAyer] = useState(true);

  const enviadas = misiones.filter((m) => m.estado === 'enviada');
  const aprobadas = misiones.filter((m) => m.estado === 'aprobada');
  const lista = filtro === 'pendientes' ? enviadas : filtro === 'aprobadas' ? aprobadas : misiones;
  const minutosFamilia = Object.values(ninos).reduce((t, n) => t + n.minutos, 0);

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoTutor />

      <EncabezadoTutor titulo="Por aprobar" bajada="Revisa lo que tus hijos terminaron hoy." />

      {/* Resumen: dos cifras del mismo formato (número que cuenta + etiqueta de dos líneas) */}
      <View style={styles.resumen}>
        <Cifra valor={enviadas.length} linea1="por" linea2="aprobar" fondo={palette.ambarClaro} color={palette.ambarTexto} />
        <Cifra valor={minutosFamilia} linea1="minutos ganados" linea2="en familia" fondo={palette.verdeClaro} color={palette.verdeOscuro} />
      </View>

      {/* Filtro en una sola fila, con partes del mismo ancho */}
      <SegmentosTutor<Filtro>
        opciones={[
          // Sin números: la cantidad ya está en el resumen de arriba y así las tres opciones quedan parejas.
          { id: 'pendientes', texto: 'Pendientes' },
          { id: 'aprobadas', texto: 'Aprobadas' },
          { id: 'todas', texto: 'Todas' },
        ]}
        valor={filtro}
        onCambiar={setFiltro}
      />

      <View style={{ gap: space.md }}>
        {lista.length === 0 ? (
          <View style={styles.vacio}>
            <Icono nombre="checkCirculo" color={palette.verdeOscuro} tamano={28} />
            <Text style={[textTutor.h2, { color: palette.tinta }]}>¡Todo al día!</Text>
            <Text style={[textTutor.cuerpo, { color: palette.gris, textAlign: 'center' }]}>
              No hay misiones en este filtro.
            </Text>
          </View>
        ) : (
          // Mismas tarjetas que en Misiones, mostrando de qué niño es cada una.
          lista.map((m) => <TarjetaMisionTutor key={m.id} mision={m} nino={ninos[m.ninoId]} mostrarNino />)
        )}

        {/* Pendiente de ayer: reprogramar o conversar, sin castigo */}
        {/* Solo con datos de ejemplo: en la fase 3 se calculará con lo que de verdad quedó pendiente ayer. */}
        {esEjemplo && pendienteAyer && ninos.mateo && (
          <View style={styles.coral}>
            <View style={styles.coralCabecera}>
              <View style={styles.coralIcono}>
                <Icono nombre="acuerdo" color={palette.blanco} tamano={14} />
              </View>
              <View style={{ flexShrink: 1 }}>
                <Text style={[textTutor.h3, { color: palette.tinta }]}>Pendiente de ayer</Text>
                <Text style={[textTutor.mini, { color: palette.gris }]}>{ninos.mateo.avatar} Mateo · Ordenar habitación</Text>
              </View>
            </View>
            <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
              Puedes reprogramarla o conversarla con Mateo, sin castigos ni perder puntos.
            </Text>
            {/* Mismo par de botones que en Misiones: secundario con borde y principal relleno */}
            <View style={styles.acciones}>
              <Pressable
                onPress={() => {
                  setPendienteAyer(false);
                  aviso('💬', 'Marcada como conversada en familia. ¡Bien hecho!');
                }}
                style={({ pressed }) => [styles.boton, styles.botonBorde, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
                accessibilityLabel="Marcar como conversado con Mateo"
              >
                <Icono nombre="acuerdo" color={palette.coralOscuro} tamano={13} />
                <Text style={[textTutor.etiqueta, { color: palette.coralOscuro }]}>Conversado</Text>
              </Pressable>
              <Pressable
                onPress={() => router.navigate('/tutor/biblioteca')}
                style={({ pressed }) => [styles.boton, styles.botonRelleno, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
                accessibilityLabel="Reprogramar la misión Ordenar habitación de Mateo"
              >
                <Icono nombre="cambiar" color={palette.blanco} tamano={13} />
                <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Reprogramar</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Screen>
  );
}

function Cifra(p: { valor: number; linea1: string; linea2: string; fondo: string; color: string }) {
  return (
    <View
      style={[styles.cifra, { backgroundColor: p.fondo }]}
      accessible
      accessibilityLabel={`${p.valor} ${p.linea1} ${p.linea2}`}
    >
      <NumeroAnimado valor={p.valor} style={[textTutor.cifra, styles.cifraNumero, { color: p.color }]} />
      <Text style={[textTutor.mini, styles.cifraEtiqueta, { color: p.color }]}>
        {p.linea1}
        {'\n'}
        {p.linea2}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  resumen: { flexDirection: 'row', gap: space.sm + 2 },
  cifra: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingHorizontal: space.sm,
  },
  cifraNumero: { fontVariant: ['tabular-nums'] },
  cifraEtiqueta: { textAlign: 'center' },
  vacio: {
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: palette.blanco,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.xxl,
  },
  coral: {
    backgroundColor: palette.coralClaro,
    borderWidth: 1,
    borderColor: palette.coralBorde,
    borderRadius: 24,
    padding: space.lg,
    gap: space.md,
  },
  coralCabecera: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2 },
  coralIcono: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.coralOscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  // Igual que los botones de las tarjetas: miden lo que pide su texto y se apilan si no caben.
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
    borderColor: palette.coralOscuro,
  },
  botonBorde: { backgroundColor: palette.blanco },
  botonRelleno: { backgroundColor: palette.coralOscuro },
});
