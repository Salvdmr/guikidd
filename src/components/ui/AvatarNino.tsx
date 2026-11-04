import { useMemo } from 'react';
import { Image, StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native';
import { uriFoto } from '@/lib/fotoNino';
import { FotoNino } from '@/lib/datos';

/**
 * Cara del niño: su foto (recortada en círculo, con su zoom, posición y giro) o su personaje.
 * El ajuste no cambia el archivo original: siempre se puede volver a editar.
 * Decorativo: VoiceOver lee el nombre que va al lado.
 */
export function AvatarNino({
  nino,
  tamano,
  uri,
  estiloTexto,
}: {
  nino: { avatar: string; foto?: FotoNino };
  /** Lado en puntos. */
  tamano: number;
  /** Solo para el editor: la foto con cambios aún sin guardar. */
  uri?: string;
  /** Para mostrar una inicial en vez de un personaje (perfil del tutor). */
  estiloTexto?: StyleProp<TextStyle>;
}) {
  const archivo = nino.foto?.archivo;
  const direccion = useMemo(() => (nino.foto && !uri ? uriFoto(nino.foto) : null), [archivo]); // eslint-disable-line react-hooks/exhaustive-deps
  const fuente = uri ?? direccion;
  const f = nino.foto;

  if (!fuente || !f) {
    if (estiloTexto) return <Text style={estiloTexto}>{nino.avatar}</Text>;
    return <Text style={{ fontSize: Math.round(tamano * 0.6), lineHeight: Math.round(tamano * 0.8) }}>{nino.avatar}</Text>;
  }
  return (
    <View style={[styles.circulo, { width: tamano, height: tamano, borderRadius: tamano / 2 }]} accessible={false}>
      <Image
        source={{ uri: fuente }}
        accessibilityIgnoresInvertColors
        style={{
          width: tamano,
          height: tamano,
          transform: [
            { translateX: f.x * tamano },
            { translateY: f.y * tamano },
            { scale: f.zoom },
            { rotate: `${f.giro}deg` },
          ],
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  circulo: { overflow: 'hidden' },
});
