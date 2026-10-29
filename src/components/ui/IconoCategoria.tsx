import { StyleSheet, Text, View } from 'react-native';
import { Categoria } from '@/lib/datos';
import { colorCategoria, palette } from '@/theme/tokens';

/**
 * Ícono de una misión en una cajita con el color de su tipo (Física verde, Creativa ámbar,
 * Cognitiva lila, Social rosa, Hogar azul). Es el mismo código de color de "Nueva misión",
 * para reconocer el tipo de un vistazo en toda la app. Decorativo: VoiceOver lee el texto de al lado.
 */
export function IconoCategoria({
  icono,
  categoria,
  tamano = 44,
  fondoBlanco = false,
}: {
  icono: string;
  categoria?: Categoria;
  /** Lado de la cajita en puntos. */
  tamano?: number;
  /** Para tarjetas que ya van teñidas: cajita blanca con borde de color. */
  fondoBlanco?: boolean;
}) {
  const t = categoria ? colorCategoria[categoria] : undefined;
  return (
    <View
      accessible={false}
      style={[
        styles.caja,
        {
          width: tamano,
          height: tamano,
          borderRadius: Math.round(tamano * 0.32),
          backgroundColor: fondoBlanco ? palette.blanco : (t?.fondo ?? palette.campo),
          borderColor: t?.borde ?? palette.borde,
        },
      ]}
    >
      <Text style={{ fontSize: Math.round(tamano * 0.5) }}>{icono}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  caja: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
});
