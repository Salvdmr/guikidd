import { StyleSheet, Text, View } from 'react-native';
import { fonts } from '@/theme/tokens';

/** Bloques del logo GUIKIDD con los colores de la marca. */
const BLOQUES = [
  { letra: 'G', color: '#514DB0', giro: '-8deg' },
  { letra: 'U', color: '#4A9E78', giro: '0deg' },
  { letra: 'I', color: '#E4A445', giro: '-6deg' },
  { letra: 'K', color: '#CB6140', giro: '4deg' },
  { letra: 'I', color: '#4A8AD9', giro: '-8deg' },
  { letra: 'D', color: '#8A8880', giro: '6deg' },
  { letra: 'D', color: '#2D2D2B', giro: '-4deg' },
];

type Props = { tamano?: number };

export function Logo({ tamano = 40 }: Props) {
  return (
    <View
      style={styles.fila}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Guikidd"
    >
      {BLOQUES.map((b, i) => (
        <View
          key={i}
          style={[
            styles.bloque,
            {
              width: tamano,
              height: tamano,
              borderRadius: tamano * 0.28,
              backgroundColor: b.color,
              marginLeft: i === 0 ? 0 : -tamano * 0.08,
              transform: [{ rotate: b.giro }],
            },
          ]}
        >
          <Text
            allowFontScaling={false}
            style={[styles.letra, { fontSize: tamano * 0.62, lineHeight: tamano * 0.8 }]}
          >
            {b.letra}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center' },
  bloque: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1A1640',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  letra: { fontFamily: fonts.cuerpoBold, color: '#F7EFDF' },
});
