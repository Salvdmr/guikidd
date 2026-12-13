import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icono } from '@/components/ui/Icono';
import { cargarVoces, elegirVoz, leerEnVoz, VozDisponible } from '@/lib/audioguia';
import { useFamilia } from '@/lib/familia';
import { anunciar } from '@/lib/anunciar';
import { palette, radius, space, textTutor, touch } from '@/theme/tokens';

const PRUEBA = '¡Hola! Soy tu guía de Guikidd. Hoy vamos a construir un volcán y verlo hacer erupción.';
const MAX_VOCES = 6;

const ETIQUETA_CALIDAD: Record<VozDisponible['calidad'], { texto: string; fondo: string; color: string }> = {
  natural: { texto: 'Muy natural', fondo: palette.esmeraldaClaro, color: palette.esmeraldaOscuro },
  mejorada: { texto: 'Mejorada', fondo: palette.verdeClaro, color: palette.verdeOscuro },
  basica: { texto: 'Básica', fondo: palette.campo, color: palette.tintaSuave },
};

/**
 * Ajustes › Voz de la audioguía: las voces en español del teléfono, de la más natural a la más básica.
 * Tocar una la elige y la hace hablar. "Automática" usa siempre la mejor disponible.
 * Si solo hay voces básicas, explica cómo descargar una mejorada gratis en el teléfono.
 */
export function VozAudioguia() {
  const { tutor, enviar } = useFamilia();
  const [voces, setVoces] = useState<VozDisponible[] | null>(null);

  useEffect(() => {
    let vivo = true;
    cargarVoces().then((v) => vivo && setVoces(v));
    return () => {
      vivo = false;
    };
  }, []);

  const elegir = (id: string | undefined, nombre: string) => {
    enviar({ tipo: 'cambiarVoz', voz: id });
    elegirVoz(id); // para que la prueba ya suene con ella
    anunciar(`Voz elegida: ${nombre}`);
    leerEnVoz(PRUEBA);
  };

  const lista = (voces ?? []).slice(0, MAX_VOCES);
  const soloBasicas = !!voces && voces.every((v) => v.calidad === 'basica');
  const elegida = tutor.voz && voces?.some((v) => v.id === tutor.voz) ? tutor.voz : undefined;

  return (
    <View style={{ gap: space.sm }}>
      {voces === null ? (
        <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>Buscando las voces del teléfono…</Text>
      ) : voces.length === 0 ? (
        <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
          Este teléfono no tiene voces en español. Se usará la voz que traiga por defecto.
        </Text>
      ) : (
        <View style={{ gap: space.xs }} accessibilityRole="radiogroup">
          <Opcion
            nombre="Automática"
            detalle={`La más natural: ${voces[0].nombre}`}
            elegida={!elegida}
            onPress={() => elegir(undefined, 'Automática')}
          />
          {lista.map((v) => (
            <Opcion key={v.id} nombre={v.nombre} detalle={v.idioma} calidad={v.calidad} elegida={elegida === v.id} onPress={() => elegir(v.id, v.nombre)} />
          ))}
        </View>
      )}

      {/* Cómo conseguir una voz mejor (gratis, en los ajustes del propio teléfono) */}
      <View style={[styles.consejo, soloBasicas && { backgroundColor: palette.ambarClaro }]}>
        <Icono nombre="nuevo" color={soloBasicas ? palette.ambarTexto : palette.verdeOscuro} tamano={14} />
        <Text style={[textTutor.mini, { color: soloBasicas ? palette.ambarTexto : palette.tintaSuave, flex: 1 }]}>
          {soloBasicas ? 'Las voces de este teléfono son básicas. ' : '¿Quieres una voz aún más natural? '}
          {Platform.OS === 'ios'
            ? 'Descárgala gratis en Ajustes › Accesibilidad › Contenido leído › Voces › Español: elige una voz "Mejorada" o "Premium". Después vuelve aquí.'
            : Platform.OS === 'android'
              ? 'Descárgala gratis en Ajustes › Sistema › Idiomas › Salida de texto a voz › Motor de Google › Instalar datos de voz › Español. Después vuelve aquí.'
              : 'En el navegador Edge o Chrome hay voces más naturales que en otros navegadores.'}
        </Text>
      </View>
    </View>
  );
}

function Opcion(p: { nombre: string; detalle: string; calidad?: VozDisponible['calidad']; elegida: boolean; onPress: () => void }) {
  const c = p.calidad ? ETIQUETA_CALIDAD[p.calidad] : null;
  return (
    <Pressable
      onPress={p.onPress}
      style={({ pressed }) => [styles.opcion, p.elegida && styles.opcionElegida, pressed && { opacity: 0.8 }]}
      accessibilityRole="radio"
      accessibilityState={{ checked: p.elegida }}
      accessibilityLabel={`${p.nombre}. ${p.detalle}${c ? `. ${c.texto}` : ''}`}
      accessibilityHint="La elige y la hace hablar"
    >
      <View style={[styles.radio, p.elegida && styles.radioElegido]}>{p.elegida && <View style={styles.radioPunto} />}</View>
      <View style={{ flex: 1 }}>
        <Text style={[textTutor.etiqueta, { color: palette.tinta }]}>{p.nombre}</Text>
        <Text style={[textTutor.mini, { color: palette.gris }]}>{p.detalle}</Text>
      </View>
      {c && (
        <View style={[styles.calidad, { backgroundColor: c.fondo }]}>
          <Text style={[textTutor.mini, { color: c.color }]}>{c.texto}</Text>
        </View>
      )}
      <Icono nombre="parlante" color={palette.verdeOscuro} tamano={14} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: touch.min + 4,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borde,
    backgroundColor: palette.blanco,
  },
  opcionElegida: { borderColor: palette.verdeOscuro, backgroundColor: palette.verdeClaro },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: palette.bordeControl, alignItems: 'center', justifyContent: 'center' },
  radioElegido: { borderColor: palette.verdeOscuro },
  radioPunto: { width: 10, height: 10, borderRadius: 5, backgroundColor: palette.verdeOscuro },
  calidad: { borderRadius: radius.pill, paddingHorizontal: space.sm, paddingVertical: 2 },
  consejo: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start', backgroundColor: palette.verdeClaro, borderRadius: radius.md, padding: space.md },
});
