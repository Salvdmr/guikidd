import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter, Href } from 'expo-router';
import { Icono, NombreIcono } from '@/components/ui/Icono';
import { useFamilia } from '@/lib/familia';
import { restanteMs } from '@/lib/tiempoLibre';
import { tiempoRelativo } from '@/lib/tiempo';
import { palette, radius, sombra, space, textTutor, touch } from '@/theme/tokens';

type Aviso = {
  id: string;
  icono: NombreIcono;
  tono: 'ambar' | 'lila';
  titulo: string;
  detalle: string;
  ir: Href;
  /** Cuánto suma a la campana (las misiones por aprobar suman una por misión). */
  cuenta: number;
};

/**
 * Lo que espera al tutor, en orden de urgencia: pedidos de ayuda, misiones por aprobar
 * y minutos canjeados en una app por ganar (hay que darle el tiempo en su teléfono).
 */
export function useAvisosTutor() {
  const { misiones, ninos, ayudas, tiempos } = useFamilia();
  const avisos: Aviso[] = [];

  // Último mensaje de cada misión, si lo escribió el niño y el tutor no lo ha visto.
  const ultimos = new Map<number, (typeof ayudas)[number]>();
  for (const a of ayudas) ultimos.set(a.misionId, a);
  for (const a of ultimos.values()) {
    const nino = ninos[a.ninoId];
    const m = misiones.find((x) => x.id === a.misionId);
    if (a.de !== 'nino' || a.leido || !nino || !m) continue;
    avisos.push({
      id: `ayuda-${a.id}`,
      icono: 'mano',
      tono: 'lila',
      titulo: `${nino.nombre} pide ayuda`,
      detalle: `"${a.texto}" · ${m.titulo} · ${tiempoRelativo(a.fecha)}`,
      ir: { pathname: '/detalle-mision', params: { id: String(m.id) } },
      cuenta: 1,
    });
  }

  const enviadas = misiones.filter((m) => m.estado === 'enviada' && ninos[m.ninoId]);
  if (enviadas.length > 0) {
    const nombres = [...new Set(enviadas.map((m) => ninos[m.ninoId].nombre))];
    const lista = nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}` : nombres[0];
    avisos.push({
      id: 'por-aprobar',
      icono: 'check',
      tono: 'ambar',
      titulo: `${enviadas.length} ${enviadas.length === 1 ? 'misión' : 'misiones'} por aprobar`,
      detalle: `De ${lista} · Revisar y validar`,
      ir: '/tutor/validar',
      cuenta: enviadas.length,
    });
  }

  for (const n of Object.values(ninos)) {
    const t = tiempos[n.id];
    if (!t || restanteMs(t) <= 0 || !n.appsCandado?.some((a) => a.nombre === t.app.nombre)) continue;
    avisos.push({
      id: `canje-${n.id}`,
      icono: 'espera',
      tono: 'ambar',
      titulo: `${n.nombre} canjeó ${t.minutos} min de ${t.app.nombre}`,
      detalle: 'Dale el tiempo en su teléfono · Ver cómo',
      ir: { pathname: '/apps-por-ganar', params: { nino: n.id } },
      cuenta: 1,
    });
  }

  const total = avisos.reduce((s, a) => s + a.cuenta, 0);
  return { avisos, total, porAprobar: enviadas.length };
}

const TONOS = {
  ambar: { fondo: palette.ambarClaro, color: palette.ambarTexto },
  lila: { fondo: palette.lilaClaro, color: palette.lilaOscuro },
};

/** Cajón que se despliega bajo el saludo al tocar la campana. */
export function CajonAvisos({ avisos, onCerrar }: { avisos: Aviso[]; onCerrar: () => void }) {
  const router = useRouter();
  return (
    <View style={styles.cajon}>
      <View style={styles.cabeza}>
        <Text style={[textTutor.etiqueta, { color: palette.tinta }]} accessibilityRole="header">
          Pendientes
        </Text>
        <Pressable onPress={onCerrar} hitSlop={12} accessibilityRole="button" accessibilityLabel="Cerrar pendientes" style={styles.cerrar}>
          <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Cerrar</Text>
        </Pressable>
      </View>

      {avisos.length === 0 ? (
        <View style={[styles.fila, styles.separador]}>
          <View style={[styles.icono, { backgroundColor: palette.verdeClaro }]}>
            <Icono nombre="check" color={palette.verdeOscuro} tamano={16} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[textTutor.etiqueta, { color: palette.tinta }]}>Todo al día</Text>
            <Text style={[textTutor.mini, { color: palette.gris }]}>No hay nada esperando tu visto bueno.</Text>
          </View>
        </View>
      ) : (
        avisos.map((a) => {
          const t = TONOS[a.tono];
          return (
            <Pressable
              key={a.id}
              onPress={() => router.push(a.ir)}
              style={({ pressed }) => [styles.fila, styles.separador, pressed && { backgroundColor: palette.fondo }]}
              accessibilityRole="button"
              accessibilityLabel={`${a.titulo}. ${a.detalle}`}
            >
              <View style={[styles.icono, { backgroundColor: t.fondo }]}>
                <Icono nombre={a.icono} color={t.color} tamano={16} />
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={[textTutor.etiqueta, { color: palette.tinta }]}>{a.titulo}</Text>
                <Text style={[textTutor.mini, { color: palette.gris }]} numberOfLines={2}>
                  {a.detalle}
                </Text>
              </View>
              <Icono nombre="adelante" color={palette.bordeControl} tamano={13} />
            </Pressable>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cajon: {
    backgroundColor: palette.blanco,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: palette.borde,
    overflow: 'hidden',
    ...sombra,
    shadowOpacity: 0.08,
  },
  cabeza: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.md + 2, paddingTop: space.sm },
  cerrar: { minHeight: touch.min - 8, justifyContent: 'center' },
  fila: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min + 12, paddingHorizontal: space.md + 2, paddingVertical: space.sm + 2 },
  separador: { borderTopWidth: 1, borderTopColor: palette.borde },
  icono: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
