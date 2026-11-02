import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Pastilla } from '@/components/nino/Pastilla';
import { Icono, NombreIcono } from '@/components/ui/Icono';
import { IconoCategoria } from '@/components/ui/IconoCategoria';
import { leerEnVoz } from '@/lib/audioguia';
import { useFamilia } from '@/lib/familia';
import {EstadoMision, Mision } from '@/lib/datos';
import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';

type Props = { mision: Mision; onAbrir: () => void };

/**
 * Cómo se muestra cada estado: un solo lugar en la tarjeta, con ícono + texto corto
 * (no solo color, WCAG 1.4.1) y el verbo del botón principal. Palabras simples para niños.
 */
const ESTADOS: Record<
  EstadoMision,
  { icono: NombreIcono; texto: string; fondo: string; color: string; accion: string }
> = {
  disponible: {
    icono: 'nuevo',
    texto: 'Por empezar',
    fondo: palette.lilaClaro,
    color: palette.lilaOscuro,
    accion: 'Empezar',
  },
  en_curso: {
    icono: 'play',
    texto: 'La estás haciendo',
    fondo: palette.lilaClaro,
    color: palette.lilaOscuro,
    accion: 'Continuar',
  },
  enviada: {
    icono: 'espera',
    texto: 'Esperando a', // + nombre del tutor (se completa en la tarjeta)
    fondo: palette.ambarClaro,
    color: palette.ambarOscuro,
    accion: 'Ver',
  },
  aprobada: {
    icono: 'checkCirculo',
    texto: '¡Cumplida!',
    fondo: palette.esmeraldaClaro,
    color: palette.esmeraldaOscuro,
    accion: 'Ver',
  },
};

/**
 * Tarjeta de misión de la lista del niño. TODAS tienen la misma estructura y posiciones:
 *  1. Ícono + título + subtítulo.
 *  2. Una sola fila con el estado y los premios (+XP, +min).
 *  3. Dos botones del mismo tamaño: "Escuchar" (borde) y la acción principal (relleno).
 * El estado aparece una sola vez y sin emojis, para no recargar la tarjeta.
 */
export function TarjetaMision({ mision: m, onAbrir }: Props) {
  const { tutor } = useFamilia();
  const base = ESTADOS[m.estado];
  const e = m.estado === 'enviada' ? { ...base, texto: `Esperando a ${tutor.nombre}` } : base;

  return (
    <View style={styles.tarjeta}>
      {/* 1. Qué misión es */}
      <View style={styles.filaTitulo}>
        <IconoCategoria icono={m.icono} categoria={m.categoria} tamano={52} />
        <View style={styles.textos}>
          <Text style={[textNino.h3, { color: palette.tinta }]} accessibilityRole="header">
            {m.titulo}
          </Text>
          <Text style={[textNino.cuerpo, { color: palette.gris }]}>{m.subtitulo}</Text>
        </View>
      </View>

      {/* 2. Estado y premios en la misma fila (si no caben, los premios bajan) */}
      <View
        style={styles.filaEstado}
        accessible
        accessibilityLabel={`${e.texto}. Ganas ${m.xp} XP y ${m.minutos} minutos de pantalla.`}
      >
        <View style={[styles.estado, { backgroundColor: e.fondo }]}>
          <Icono nombre={e.icono} color={e.color} tamano={14} />
          <Text style={[textNino.mini, { color: e.color }]}>{e.texto}</Text>
        </View>
        <View style={styles.premios}>
          <Pastilla tipo="xp" texto={`+${m.xp} XP`} />
          <Pastilla tipo="minutos" texto={`+${m.minutos} min`} />
        </View>
      </View>

      {/* Si el tutor dijo "Le falta": aviso amable con cuántos pasos faltan (lila, nunca rojo) */}
      {m.leFalta && m.estado !== 'enviada' && m.estado !== 'aprobada' && (
        <View style={styles.leFalta}>
          <Icono nombre="acuerdo" color={palette.lilaOscuro} tamano={14} />
          <Text style={[textNino.mini, { color: palette.lilaOscuro, flex: 1 }]}>
            {(() => {
              const faltan = m.pasos.filter((p) => !p.hecho).length;
              return `${tutor.nombre} dice que casi lo logras: ${faltan === 1 ? 'te falta 1 paso' : `te faltan ${faltan} pasos`}.`;
            })()}
          </Text>
        </View>
      )}

      {/* 3. Acciones: mismo par de botones en todas las tarjetas */}
      <View style={styles.acciones}>
        <Pressable
          onPress={() => leerEnVoz(m.audio)}
          style={({ pressed }) => [styles.boton, styles.botonBorde, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel={`Escuchar la misión ${m.titulo}`}
        >
          <Icono nombre="parlante" color={palette.lilaOscuro} tamano={15} />
          <Text style={[textNino.boton, { color: palette.lilaOscuro }]}>Escuchar</Text>
        </Pressable>
        <Pressable
          onPress={onAbrir}
          style={({ pressed }) => [styles.boton, styles.botonRelleno, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel={`${e.accion} la misión ${m.titulo}`}
        >
          <Icono nombre={e.accion === 'Ver' ? 'ojo' : 'play'} color={palette.blanco} tamano={15} />
          <Text style={[textNino.boton, { color: palette.blanco }]}>{e.accion}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  leFalta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: palette.lilaClaro,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  tarjeta: {
    backgroundColor: palette.blanco,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.lg,
    gap: space.md,
    ...sombra,
  },
  // Ícono arriba a la izquierda: queda en el mismo lugar aunque el título ocupe dos líneas.
  filaTitulo: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  icono: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: palette.lilaClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 26 },
  textos: { flex: 1, gap: 2 },
  filaEstado: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  estado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    paddingHorizontal: space.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  premios: { flexDirection: 'row', gap: space.xs + 2 },
  acciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    paddingTop: space.md,
    borderTopWidth: 1,
    borderTopColor: palette.campo,
  },
  // Cada botón mide lo que pide su texto en una línea y crece; si no caben, se apilan.
  boton: {
    flexGrow: 1,
    flexBasis: 'auto',
    minHeight: touch.min,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderWidth: 2,
    borderColor: palette.lilaOscuro,
  },
  botonBorde: { backgroundColor: palette.blanco },
  botonRelleno: { backgroundColor: palette.lilaOscuro },
});
