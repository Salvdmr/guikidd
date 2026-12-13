import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icono } from '@/components/ui/Icono';
import { Ventana } from '@/components/ui/Ventana';
import { Boton } from '@/components/ui/Boton';
import { uriEvidencia } from '@/lib/evidencia';
import { Mision } from '@/lib/datos';
import { palette, radius, space, textTutor, touch } from '@/theme/tokens';

/**
 * Lo que el niño entregó como evidencia de la misión, para revisarlo antes de aprobar:
 * - Foto: una miniatura; al tocarla se ve en grande.
 * - "En persona": un aviso de que el niño se la quiere mostrar.
 * Las misiones enviadas antes de existir la evidencia no muestran nada.
 * "grande": la foto ocupa todo el ancho (pantalla de detalle) en vez de una miniatura.
 */
export function EvidenciaTutor({ mision: m, nombreNino, grande = false }: { mision: Mision; nombreNino: string; grande?: boolean }) {
  const [abierta, setAbierta] = useState(false);
  const ev = m.evidencia;
  if (!ev) return null;

  if (ev.tipo === 'enPersona') {
    return (
      <View style={styles.enPersona} accessible accessibilityLabel={`${nombreNino} te la quiere mostrar en persona`}>
        <Icono nombre="mano" color={palette.ambarTexto} tamano={16} />
        <Text style={[textTutor.etiqueta, { color: palette.ambarTexto, flexShrink: 1 }]}>Te la quiere mostrar en persona</Text>
      </View>
    );
  }

  const uri = uriEvidencia(ev.archivo);
  if (!uri) {
    return (
      <View style={styles.enPersona}>
        <Icono nombre="foto" color={palette.ambarTexto} tamano={16} />
        <Text style={[textTutor.etiqueta, { color: palette.ambarTexto, flexShrink: 1 }]}>La foto ya no está en este teléfono</Text>
      </View>
    );
  }

  return (
    <>
      <Pressable
        onPress={() => setAbierta(true)}
        style={({ pressed }) => [grande ? styles.fotoGrande : styles.fila, pressed && { opacity: 0.8 }]}
        accessibilityRole="button"
        accessibilityLabel={`Foto de ${nombreNino} de la misión ${m.titulo}. Toca para verla en grande`}
      >
        <Image source={{ uri }} style={grande ? styles.imagenGrande : styles.miniatura} resizeMode="cover" />
        {!grande && (
          <View style={{ flexShrink: 1, gap: 2 }}>
            <View style={styles.etiqueta}>
              <Icono nombre="camara" color={palette.verdeOscuro} tamano={14} />
              <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Foto de {nombreNino}</Text>
            </View>
            <Text style={[textTutor.mini, { color: palette.gris }]}>Toca para verla en grande</Text>
          </View>
        )}
      </Pressable>
      <Ventana visible={abierta} onCerrar={() => setAbierta(false)}>
        <View style={{ gap: space.md }}>
          <Text style={[textTutor.h2, { color: palette.tinta }]} accessibilityRole="header">
            {m.titulo}
          </Text>
          <Image source={{ uri }} style={styles.imagenVentana} resizeMode="contain" accessibilityLabel={`Foto de ${nombreNino}`} />
          <Boton texto="Cerrar" onPress={() => setAbierta(false)} variante="secundario" modo="tutor" ancho />
        </View>
      </Ventana>
    </>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min },
  miniatura: { width: 72, height: 72, borderRadius: radius.sm, backgroundColor: palette.campo },
  etiqueta: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  fotoGrande: { alignSelf: 'stretch' },
  imagenGrande: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md, backgroundColor: palette.campo },
  imagenVentana: { width: '100%', aspectRatio: 3 / 4, borderRadius: radius.md, backgroundColor: palette.campo },
  enPersona: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: palette.ambarClaro,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    alignSelf: 'flex-start',
  },
});
