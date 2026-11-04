import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icono } from '@/components/ui/Icono';
import { IconoCategoria } from '@/components/ui/IconoCategoria';
import { useAviso } from '@/components/ui/Aviso';
import { useFamilia } from '@/lib/familia';
import { ACTIVIDADES } from '@/lib/actividades';
import { tiempoRelativo } from '@/lib/tiempo';
import { PropuestaMision } from '@/lib/datos';
import { colorCategoria, palette, radius, space, textTutor, touch } from '@/theme/tokens';

/**
 * Ideas de misión que propusieron los niños, arriba en el Inicio del tutor.
 * Aceptar: un toque y queda asignada. Ajustar: abre "Nueva misión" ya rellena.
 * Otro día: el niño lee "la guardó para otro día" (nunca "rechazada").
 */
export function PropuestasTutor() {
  const router = useRouter();
  const aviso = useAviso();
  const { propuestas, ninos, enviar } = useFamilia();
  const esperando = propuestas.filter((p) => p.estado === 'esperando' && ninos[p.ninoId]);
  if (esperando.length === 0) return null;

  const ajustar = (p: PropuestaMision) => {
    const a = ACTIVIDADES.find((x) => x.id === p.actividadId);
    router.push({
      pathname: '/nueva-mision',
      params: {
        propuesta: p.id,
        nino: p.ninoId,
        titulo: p.titulo,
        categoria: p.categoria,
        icono: p.icono,
        ...(a ? { descripcion: a.descripcion, duracion: String(a.duracion), minutos: String(a.minutos), pasos: a.pasos.join('|') } : {}),
      },
    });
  };

  return (
    <View style={{ gap: space.sm }}>
      {esperando.map((p) => {
        const nino = ninos[p.ninoId];
        const t = colorCategoria[p.categoria];
        return (
          <View key={p.id} style={[styles.tarjeta, { borderColor: t.borde }]}>
            <View style={styles.cabecera}>
              <IconoCategoria icono={p.icono} categoria={p.categoria} tamano={48} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[textTutor.etiqueta, { color: t.texto }]}>
                  {nino.nombre} propone una misión · {tiempoRelativo(p.fecha)}
                </Text>
                <Text style={[textTutor.h3, { color: palette.tinta }]}>"{p.titulo}"</Text>
              </View>
            </View>
            <View style={styles.acciones}>
              <Pressable
                onPress={() => {
                  enviar({ tipo: 'responderPropuesta', propuestaId: p.id, estado: 'guardada' });
                  aviso('🤝', `Guardaste la idea de ${nino.nombre} para otro día.`);
                }}
                style={({ pressed }) => [styles.boton, styles.botonBorde, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
                accessibilityLabel={`Guardar para otro día la idea de ${nino.nombre}: ${p.titulo}`}
              >
                <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Otro día</Text>
              </Pressable>
              <Pressable
                onPress={() => ajustar(p)}
                style={({ pressed }) => [styles.boton, styles.botonBorde, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
                accessibilityLabel={`Ajustar la idea de ${nino.nombre} antes de asignarla`}
              >
                <Icono nombre="lapiz" color={palette.verdeOscuro} tamano={13} />
                <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Ajustar</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  enviar({ tipo: 'aceptarPropuesta', propuestaId: p.id });
                  aviso('✅', `"${p.titulo}" ya es una misión de ${nino.nombre}.`);
                }}
                style={({ pressed }) => [styles.boton, styles.botonRelleno, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
                accessibilityLabel={`Aceptar la idea de ${nino.nombre}: ${p.titulo}`}
              >
                <Icono nombre="check" color={palette.blanco} tamano={13} />
                <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Aceptar</Text>
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: { gap: space.md, backgroundColor: palette.blanco, borderWidth: 2, borderRadius: radius.md, padding: space.md },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  boton: {
    flexGrow: 1,
    flexBasis: 'auto',
    minHeight: touch.min,
    borderRadius: radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs + 2,
    paddingHorizontal: space.md,
    borderWidth: 2,
    borderColor: palette.verdeOscuro,
  },
  botonBorde: { backgroundColor: palette.blanco },
  botonRelleno: { backgroundColor: palette.verdeOscuro },
});
