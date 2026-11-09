import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRebote } from '@/components/ui/Animados';
import { vibrarLigero } from '@/lib/hapticos';
import { Pastilla } from '@/components/nino/Pastilla';
import { Icono, NombreIcono } from '@/components/ui/Icono';
import { IconoCategoria } from '@/components/ui/IconoCategoria';
import { leerEnVoz } from '@/lib/audioguia';
import { useFamilia } from '@/lib/familia';
import { EstadoMision, Mision } from '@/lib/datos';
import { palette, sombra, space, textNino, touch } from '@/theme/tokens';

type Props = { mision: Mision; onAbrir: () => void };

/** Cada estado en una sola línea: ícono + texto corto (no solo color, WCAG 1.4.1). Palabras simples. */
const ESTADOS: Record<EstadoMision, { icono: NombreIcono; texto: string; color: string }> = {
  disponible: { icono: 'nuevo', texto: 'Por empezar', color: palette.lilaOscuro },
  en_curso: { icono: 'play', texto: 'La estás haciendo', color: palette.lilaOscuro },
  enviada: { icono: 'espera', texto: 'Esperando a', color: palette.ambarOscuro }, // + nombre del tutor
  aprobada: { icono: 'checkCirculo', texto: '¡Cumplida!', color: palette.esmeraldaOscuro },
};

/**
 * Tarjeta de misión del niño, liviana para no abrumar: responde solo "¿qué hago ahora?".
 *  - Ícono con el color de su tipo + título + UNA línea de estado (o "te falta 1 paso").
 *  - Solo el premio que entiende: "+20 min". La XP y la descripción están en el detalle.
 *  - Una sola acción: toda la tarjeta abre la misión. El audio queda a un toque (botón redondo de 48 px).
 */
export function TarjetaMision({ mision: m, onAbrir }: Props) {
  // Rebota un poco al tocarla (y vibra suave).
  const rebote = useRebote();
  const { tutor } = useFamilia();
  const base = ESTADOS[m.estado];
  const faltan = m.pasos.filter((p) => !p.hecho).length;
  const devuelta = m.leFalta && m.estado !== 'enviada' && m.estado !== 'aprobada';
  // Si el tutor dijo "Le falta", la línea de estado lo cuenta en positivo (lila, nunca rojo).
  const estado = devuelta
    ? { icono: 'acuerdo' as NombreIcono, texto: faltan === 1 ? 'Casi: te falta 1 paso' : `Casi: te faltan ${faltan} pasos`, color: palette.lilaOscuro }
    : m.estado === 'enviada'
      ? { ...base, texto: `Esperando a ${tutor.nombre}` }
      : base;

  return (
    <Animated.View style={[styles.tarjeta, rebote.estilo]}>
      <Pressable
        onPress={onAbrir}
        onPressIn={() => {
          vibrarLigero();
          rebote.onPressIn();
        }}
        onPressOut={rebote.onPressOut}
        style={({ pressed }) => [styles.principal, pressed && { opacity: 0.9 }]}
        accessibilityRole="button"
        accessibilityLabel={`${m.titulo}. ${estado.texto}. Ganas ${m.minutos} minutos.`}
        accessibilityHint="Abre la misión"
      >
        <IconoCategoria icono={m.icono} categoria={m.categoria} tamano={52} />
        <View style={styles.textos}>
          <Text style={[textNino.h3, { color: palette.tinta }]}>{m.titulo}</Text>
          <View style={styles.linea}>
            <View style={styles.estado}>
              <Icono nombre={estado.icono} color={estado.color} tamano={14} />
              <Text style={[textNino.mini, { color: estado.color }]}>{estado.texto}</Text>
            </View>
            {m.estado !== 'aprobada' && <Pastilla tipo="minutos" texto={`+${m.minutos} min`} />}
          </View>
        </View>
      </Pressable>

      {/* Audio a un toque: botón redondo, sin competir con la tarjeta */}
      <Pressable
        onPress={() => leerEnVoz(m.audio)}
        style={({ pressed }) => [styles.audio, pressed && { backgroundColor: palette.lilaSuave }]}
        accessibilityRole="button"
        accessibilityLabel={`Escuchar la misión ${m.titulo}`}
        hitSlop={4}
      >
        <Icono nombre="parlante" color={palette.lilaOscuro} tamano={18} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: palette.blanco,
    borderRadius: 22,
    paddingVertical: space.md,
    paddingLeft: space.md,
    paddingRight: space.sm + 2,
    ...sombra,
  },
  principal: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min },
  textos: { flex: 1, gap: 4 },
  linea: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  estado: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  audio: {
    width: touch.min,
    height: touch.min,
    borderRadius: touch.min / 2,
    backgroundColor: palette.lilaClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
