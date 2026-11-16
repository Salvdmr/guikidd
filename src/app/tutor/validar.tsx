import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Icono } from '@/components/ui/Icono';
import { Personajes } from '@/components/brand/Personajes';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { useAviso } from '@/components/ui/Aviso';
import { EncabezadoTutor, IndicadorModoTutor, SegmentosTutor } from '@/components/tutor/Comunes';
import { TarjetaMisionTutor } from '@/components/tutor/TarjetaMisionTutor';
import { useFamilia } from '@/lib/familia';
import { ganadoHoy } from '@/lib/estadisticas';
import { desdeDia } from '@/lib/tiempo';

import { palette, radius, space, textTutor, touch } from '@/theme/tokens';
import { Boton } from '@/components/ui/Boton';

type Filtro = 'pendientes' | 'aprobadas' | 'todas';

/**
 * Pantalla 8 — Por aprobar.
 * Usa las mismas piezas que Misiones: encabezado sutil, tarjetas de misión con
 * "↻ Reprogramar / ✓ Aprobar" y números que cuentan.
 */
export default function Validar() {
  const router = useRouter();
  const aviso = useAviso();
  const { ninos, misiones, eventos, enviar } = useFamilia();
  const [filtro, setFiltro] = useState<Filtro>('pendientes');
  // Por niño: "todos" o el id de uno. Las cifras, la lista y lo pendiente siguen esta elección.
  const [ninoId, setNinoId] = useState<string>('todos');
  const listaNinos = Object.values(ninos);
  const elegido = ninoId === 'todos' ? undefined : ninos[ninoId];
  const delNino = misiones.filter((m) => !elegido || m.ninoId === elegido.id);

  const enviadas = delNino.filter((m) => m.estado === 'enviada');
  // Misiones que tocaban un día anterior y quedaron sin enviar (las marca la renovación diaria).
  const pendientes = delNino.filter((m) => !!m.pendienteDesde);
  const aprobadas = delNino.filter((m) => m.estado === 'aprobada');
  const lista = filtro === 'pendientes' ? enviadas : filtro === 'aprobadas' ? aprobadas : delNino;

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoTutor />

      <EncabezadoTutor titulo="Por aprobar" bajada="Revisa lo que tus hijos terminaron hoy." />

      {/* Por niño, igual que en Progreso (con un hijo solo no hace falta) */}
      {listaNinos.length > 1 && (
        <SegmentosTutor<string>
          opciones={[{ id: 'todos', texto: 'Todos' }, ...listaNinos.map((n) => ({ id: n.id, texto: n.nombre }))]}
          valor={ninoId}
          onCambiar={setNinoId}
        />
      )}

      {/* Resumen: dos cifras del mismo formato (número que cuenta + etiqueta de dos líneas) */}
      <View style={styles.resumen}>
        <Cifra valor={enviadas.length} linea1="por" linea2="aprobar" fondo={palette.ambarClaro} color={palette.ambarTexto} />
        <Cifra
          valor={ganadoHoy(eventos, new Date(), elegido?.id)}
          linea1="minutos ganados"
          linea2={elegido ? `hoy por ${elegido.nombre}` : 'hoy en familia'}
          fondo={palette.verdeClaro}
          color={palette.verdeOscuro}
        />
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
            <Personajes ancho={120} animo="feliz" adornos={false} />
            <Text style={[textTutor.h2, { color: palette.tinta }]}>¡Todo al día!</Text>
            <Text style={[textTutor.cuerpo, { color: palette.gris, textAlign: 'center' }]}>
              {elegido ? `${elegido.nombre} no tiene misiones en este filtro.` : 'No hay misiones en este filtro.'}
            </Text>
          </View>
        ) : (
          // Mismas tarjetas que en Misiones, mostrando de qué niño es cada una.
          lista.map((m) => <TarjetaMisionTutor key={m.id} mision={m} nino={ninos[m.ninoId]} mostrarNino />)
        )}

        {/* Pendientes de días anteriores: reprogramar o conversar, sin castigo */}
        {pendientes.length > 0 && (
          <View style={styles.coral}>
            <View style={styles.coralCabecera}>
              <View style={styles.coralIcono}>
                <Icono nombre="acuerdo" color={palette.blanco} tamano={14} />
              </View>
              <View style={{ flexShrink: 1 }}>
                <Text style={[textTutor.h3, { color: palette.tinta }]} accessibilityRole="header">
                  {pendientes.length === 1 ? 'Quedó pendiente' : `Quedaron ${pendientes.length} pendientes`}
                </Text>
                <Text style={[textTutor.mini, { color: palette.gris }]}>
                  Puedes reprogramarlas o conversarlas, sin castigos ni perder puntos.
                </Text>
              </View>
            </View>
            {pendientes.map((m) => {
              const nino = ninos[m.ninoId];
              if (!nino) return null;
              return (
                <View key={m.id} style={styles.pendiente}>
                  {/* Tocar la misión abre su detalle */}
                  <Pressable
                    onPress={() => router.push({ pathname: '/detalle-mision', params: { id: String(m.id) } })}
                    style={({ pressed }) => [styles.pendienteTitulo, pressed && { opacity: 0.7 }]}
                    accessibilityRole="button"
                    accessibilityLabel={`${m.titulo}. Ver el detalle`}
                  >
                    <Text style={[textTutor.h3, { color: palette.tinta, flexShrink: 1 }]}>
                      {m.icono} {m.titulo}
                    </Text>
                    <Icono nombre="adelante" color={palette.verdeOscuro} tamano={12} />
                  </Pressable>
                  <Text style={[textTutor.mini, { color: palette.gris }]}>
                    {nino.foto ? '' : `${nino.avatar} `}{nino.nombre} · {desdeDia(m.pendienteDesde as string)}
                  </Text>
                  {/* Mismo par de botones que en Misiones: secundario con borde y principal relleno */}
                  <View style={styles.acciones}>
                    <Boton
                      texto="Conversado"
                      onPress={() => {
                        enviar({ tipo: 'conversarPendiente', misionId: m.id });
                        aviso('💬', `"${m.titulo}" quedó como conversada en familia.`);
                      }}
                      modo="tutor"
                      variante="secundario"
                      icono="acuerdo"
                      accessibilityLabel={`Marcar ${m.titulo} de ${nino.nombre} como conversada`}
                      accessibilityHint="Se quita la marca y la misión sigue igual"
                      style={styles.botonFlex}
                    />
                    <Boton
                      texto="Reprogramar"
                      onPress={() => {
                        enviar({ tipo: 'reprogramarPendiente', misionId: m.id });
                        aviso('🔁', `"${m.titulo}" empieza de nuevo hoy para ${nino.nombre}.`);
                      }}
                      modo="tutor"
                      icono="cambiar"
                      accessibilityLabel={`Reprogramar ${m.titulo} de ${nino.nombre} para hoy`}
                      accessibilityHint="Empieza de nuevo hoy con los pasos en cero"
                      style={styles.botonFlex}
                    />
                  </View>
                </View>
              );
            })}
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
  pendienteTitulo: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch.min },
  pendiente: {
    gap: space.xs,
    backgroundColor: palette.blanco,
    borderRadius: radius.lg,
    padding: space.md,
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
  botonFlex: { flexGrow: 1, flexBasis: 'auto' },
  botonBorde: { backgroundColor: palette.blanco },
  botonRelleno: { backgroundColor: palette.coralOscuro },
});
