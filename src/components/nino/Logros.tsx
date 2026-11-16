import { Image, ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icono } from '@/components/ui/Icono';
import { TextoConCheck } from '@/components/ui/TextoConCheck';
import { Ventana } from '@/components/ui/Ventana';
import { detenerVoz, leerEnVoz } from '@/lib/audioguia';
import { Insignia } from '@/lib/estadisticas';
import { palette, radius, space, textNino, touch } from '@/theme/tokens';

/**
 * Ilustraciones de insignias y trofeos: cuando estén listas, basta agregarlas aquí
 * (PNG cuadrado con fondo transparente, por ejemplo 512×512). Mientras, se usa el emoji o la copa.
 *   primera: require('@/assets/insignias/primera.png'),
 */
const ILUSTRACIONES_INSIGNIAS: Partial<Record<string, ImageSourcePropType>> = {};
/** Una por rango (1 a 5), por ejemplo: 1: require('@/assets/trofeos/nivel-1.png'). */
const ILUSTRACIONES_TROFEOS: Partial<Record<number, ImageSourcePropType>> = {};

/** Insignia redonda. Las que faltan se ven apagadas: aún no se ganan, no es un castigo. */
export function ImagenInsignia({ insignia, tamano }: { insignia: Insignia; tamano: number }) {
  const ilustracion = ILUSTRACIONES_INSIGNIAS[insignia.id];
  const opacidad = insignia.lograda ? 1 : 0.35;
  return (
    <View
      style={[
        styles.circulo,
        { width: tamano, height: tamano, borderRadius: tamano / 2, backgroundColor: insignia.lograda ? palette.ambarClaro : palette.campo },
      ]}
    >
      {ilustracion ? (
        <Image source={ilustracion} style={{ width: tamano * 0.8, height: tamano * 0.8, opacity: opacidad }} resizeMode="contain" />
      ) : (
        <Text style={{ fontSize: Math.round(tamano * 0.5), opacity: opacidad }}>{insignia.emoji}</Text>
      )}
    </View>
  );
}

/** Trofeo de un rango: dorado si ya lo alcanzó, gris si todavía no. */
export function ImagenTrofeo({ nivel, alcanzado, tamano }: { nivel: number; alcanzado: boolean; tamano: number }) {
  const ilustracion = ILUSTRACIONES_TROFEOS[nivel];
  return (
    <View
      style={[
        styles.circulo,
        { width: tamano, height: tamano, borderRadius: tamano / 2, backgroundColor: alcanzado ? palette.ambarClaro : palette.campo },
      ]}
    >
      {ilustracion ? (
        <Image
          source={ilustracion}
          style={{ width: tamano * 0.8, height: tamano * 0.8, opacity: alcanzado ? 1 : 0.35 }}
          resizeMode="contain"
        />
      ) : (
        <Icono nombre="trofeo" color={alcanzado ? palette.ambarMedio : palette.gris} tamano={Math.round(tamano * 0.5)} />
      )}
    </View>
  );
}

/** Insignia en grande: cómo se gana. Se escucha solo si el niño toca "Escuchar". */
export function VentanaInsignia({ insignia, onCerrar }: { insignia: Insignia | null; onCerrar: () => void }) {
  const escuchar = () => {
    if (!insignia) return;
    leerEnVoz(insignia.lograda ? `${insignia.titulo}. ¡La lograste! ${insignia.meta}.` : `${insignia.titulo}. ${insignia.meta}. Llevas ${insignia.avance}.`);
  };
  const cerrar = () => {
    detenerVoz();
    onCerrar();
  };

  return (
    <Ventana visible={insignia !== null} onCerrar={cerrar}>
      {insignia && (
        <View style={styles.ventana}>
          <ImagenInsignia insignia={insignia} tamano={104} />
          <Text style={[textNino.h1, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
            {insignia.titulo}
          </Text>
          <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>{insignia.meta}</Text>
          {insignia.lograda ? (
            <TextoConCheck color={palette.esmeraldaOscuro} style={textNino.etiqueta}>
              ¡La lograste!
            </TextoConCheck>
          ) : (
            <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Llevas {insignia.avance}</Text>
          )}
          <Pressable
            onPress={escuchar}
            style={({ pressed }) => [styles.escuchar, pressed && { opacity: 0.7 }]}
            accessibilityRole="button"
            accessibilityLabel={`Escuchar ${insignia.titulo}`}
          >
            <Icono nombre="parlante" color={palette.lilaOscuro} tamano={15} />
            <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Escuchar</Text>
          </Pressable>
          <Pressable onPress={cerrar} style={styles.boton} accessibilityRole="button">
            <Text style={[textNino.boton, { color: palette.blanco }]}>¡Genial!</Text>
          </Pressable>
        </View>
      )}
    </Ventana>
  );
}

const styles = StyleSheet.create({
  circulo: { alignItems: 'center', justifyContent: 'center' },
  centro: { textAlign: 'center' },
  ventana: { alignItems: 'center', gap: space.sm + 2 },
  escuchar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    minHeight: touch.min,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: palette.lilaOscuro,
  },
  boton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: touch.min + 4,
    marginTop: space.xs,
    borderRadius: radius.pill,
    backgroundColor: palette.lilaOscuro,
  },
});
