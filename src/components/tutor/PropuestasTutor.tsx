import { useState } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icono } from '@/components/ui/Icono';
import { IconoCategoria } from '@/components/ui/IconoCategoria';
import { useAviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import { useFamilia } from '@/lib/familia';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { ACTIVIDADES } from '@/lib/actividades';
import { tiempoRelativo } from '@/lib/tiempo';
import { PropuestaMision } from '@/lib/datos';
import { palette, radius, space, textTutor, touch } from '@/theme/tokens';

/** Ideas visibles antes de "Ver más": así el Inicio no crece aunque los niños pidan muchas. */
const VISIBLES = 2;

/**
 * Ideas de misión que propusieron los niños, agrupadas en una sola tarjeta en el Inicio del tutor.
 * Cada idea es una fila corta con "Aceptar" a la vista (lo más común, un toque). "Ajustar" y
 * "Otro día" aparecen al desplegar la fila; solo una fila abierta a la vez.
 * Aceptar: queda asignada. Ajustar: abre "Nueva misión" ya rellena.
 * Otro día: el niño lee "la guardó para otro día" (nunca "rechazada").
 */
export function PropuestasTutor() {
  const router = useRouter();
  const aviso = useAviso();
  const reducido = useReducedMotion();
  const { propuestas, ninos, actividadesWeb, enviar } = useFamilia();
  const [abierta, setAbierta] = useState<string | null>(null);
  const [todas, setTodas] = useState(false);
  const esperando = propuestas.filter((p) => p.estado === 'esperando' && ninos[p.ninoId]);
  if (esperando.length === 0) return null;

  const visibles = todas ? esperando : esperando.slice(0, VISIBLES);
  const ocultas = esperando.length - visibles.length;

  // La tarjeta crece y se encoge con suavidad (se omite con "Reducir movimiento").
  const animar = () => {
    if (!reducido) {
      LayoutAnimation.configureNext(
        LayoutAnimation.create(220, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity),
      );
    }
  };
  const alternar = (id: string) => {
    animar();
    setAbierta((a) => (a === id ? null : id));
  };

  const aceptar = (p: PropuestaMision) => {
    animar();
    enviar({ tipo: 'aceptarPropuesta', propuestaId: p.id });
    aviso('✅', `"${p.titulo}" ya es una misión de ${ninos[p.ninoId].nombre}.`);
  };
  const otroDia = (p: PropuestaMision) => {
    animar();
    enviar({ tipo: 'responderPropuesta', propuestaId: p.id, estado: 'guardada' });
    aviso('🤝', `Guardaste la idea de ${ninos[p.ninoId].nombre} para otro día.`);
  };
  const ajustar = (p: PropuestaMision) => {
    const a = [...ACTIVIDADES, ...actividadesWeb].find((x) => x.id === p.actividadId);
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
    <View style={styles.tarjeta}>
      <View style={styles.cabecera}>
        <View style={styles.cabeceraIcono} accessible={false}>
          <Icono nombre="nuevo" color={palette.ambarTexto} tamano={16} />
        </View>
        <Text style={[textTutor.h2, { color: palette.tinta, flex: 1 }]} accessibilityRole="header">
          Ideas de tus hijos
        </Text>
        <View style={styles.contador} accessible accessibilityLabel={`${esperando.length} ${esperando.length === 1 ? 'idea' : 'ideas'} por responder`}>
          <Text style={[textTutor.etiqueta, { color: palette.ambarTexto }]}>{esperando.length}</Text>
        </View>
      </View>

      {visibles.map((p) => {
        const nino = ninos[p.ninoId];
        const abiertaEsta = abierta === p.id;
        return (
          <View key={p.id} style={styles.fila}>
            <View style={styles.filaPrincipal}>
              <Pressable
                onPress={() => alternar(p.id)}
                style={styles.filaInfo}
                accessibilityRole="button"
                accessibilityLabel={`${p.titulo}. Idea de ${nino.nombre}, ${tiempoRelativo(p.fecha)}`}
                accessibilityHint={abiertaEsta ? 'Oculta las otras opciones' : 'Muestra Ajustar y Otro día'}
                accessibilityState={{ expanded: abiertaEsta }}
              >
                <IconoCategoria icono={p.icono} categoria={p.categoria} tamano={36} />
                <View style={{ flex: 1 }}>
                  <Text style={[textTutor.h3, { color: palette.tinta }]} numberOfLines={2}>
                    {p.titulo}
                  </Text>
                  <View style={styles.meta}>
                    <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
                      {nino.nombre} · {tiempoRelativo(p.fecha)}
                    </Text>
                    <Icono nombre={abiertaEsta ? 'arriba' : 'abajo'} color={palette.verdeOscuro} tamano={12} />
                  </View>
                </View>
              </Pressable>
              <Boton
                texto="Aceptar"
                onPress={() => aceptar(p)}
                modo="tutor"
                icono="check"
                accessibilityLabel={`Aceptar la idea de ${nino.nombre}: ${p.titulo}`}
              />
            </View>
            {abiertaEsta && (
              <View style={styles.acciones}>
                <Boton
                  texto="Ajustar"
                  onPress={() => ajustar(p)}
                  modo="tutor"
                  variante="secundario"
                  icono="lapiz"
                  accessibilityLabel={`Ajustar la idea de ${nino.nombre} antes de asignarla`}
                  style={styles.botonFlex}
                />
                <Boton
                  texto="Otro día"
                  onPress={() => otroDia(p)}
                  modo="tutor"
                  variante="secundario"
                  icono="calendario"
                  accessibilityLabel={`Guardar para otro día la idea de ${nino.nombre}: ${p.titulo}`}
                  style={styles.botonFlex}
                />
              </View>
            )}
          </View>
        );
      })}

      {(ocultas > 0 || (todas && esperando.length > VISIBLES)) && (
        <Pressable
          onPress={() => {
            animar();
            setTodas(!todas);
          }}
          style={styles.verMas}
          accessibilityRole="button"
          accessibilityState={{ expanded: todas }}
        >
          <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>
            {todas ? 'Ver menos' : `Ver ${ocultas} ${ocultas === 1 ? 'idea más' : 'ideas más'}`}
          </Text>
          <Icono nombre={todas ? 'arriba' : 'abajo'} color={palette.verdeOscuro} tamano={14} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.borde,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingTop: space.md,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingBottom: space.sm },
  cabeceraIcono: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.ambarClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contador: {
    minWidth: 32,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: 16,
    backgroundColor: palette.ambarClaro,
    alignItems: 'center',
  },
  fila: { borderTopWidth: 1, borderTopColor: palette.borde, paddingVertical: space.sm, gap: space.sm },
  filaPrincipal: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  filaInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch.min },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  acciones: { flexDirection: 'row', gap: space.sm, paddingLeft: 36 + space.sm },
  botonFlex: { flexGrow: 1, flexBasis: 0 },
  verMas: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs + 2,
    minHeight: touch.min,
    borderTopWidth: 1,
    borderTopColor: palette.borde,
  },
});
