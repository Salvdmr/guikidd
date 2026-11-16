import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Icono } from '@/components/ui/Icono';
import { Flotar } from '@/components/ui/Animados';
import { useFamilia } from '@/lib/familia';
import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';

/**
 * Aviso "¡Tienes un premio!": aparece cuando el tutor aprobó una misión y el niño aún no abre su premio.
 * Va arriba en Misiones y en Mis premios. Un toque abre la celebración, donde lo recibe.
 * Ámbar (premio), con ícono + texto; la estrella flota suave y se queda quieta con "Reducir movimiento".
 */
export function PremioPorAbrir() {
  const router = useRouter();
  const { tutor, ninoActivo: nino, misionesDe } = useFamilia();
  const premios = misionesDe(nino.id).filter((m) => m.premioPorVer);
  if (premios.length === 0) return null;

  const primera = premios[0];
  const titulo = premios.length === 1 ? '¡Tienes un premio!' : `¡Tienes ${premios.length} premios!`;
  const detalle =
    premios.length === 1
      ? primera.validacion === 'Código de la web'
        ? `Terminaron "${primera.titulo}" en familia.`
        : `${tutor.nombre} aprobó "${primera.titulo}".`
      : `${tutor.nombre} aprobó ${premios.length} misiones tuyas.`;

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/celebracion', params: { id: String(primera.id) } })}
      style={({ pressed }) => [pressed && { transform: [{ scale: 0.98 }] }]}
      accessibilityRole="button"
      accessibilityLabel={`${titulo} ${detalle} Abrir mi premio`}
    >
      <LinearGradient
        colors={[palette.ambarFondo, palette.ambarClaro]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.tarjeta}
      >
        <Flotar style={styles.estrella}>
          <Text style={{ fontSize: 28 }}>🎁</Text>
        </Flotar>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[textNino.h3, { color: palette.ambarTexto }]}>{titulo}</Text>
          <Text style={[textNino.cuerpo, { color: palette.ambarTexto }]}>{detalle}</Text>
        </View>
        <View style={styles.boton}>
          <Text style={[textNino.etiqueta, { color: palette.blanco }]}>Abrir</Text>
          <Icono nombre="adelante" color={palette.blanco} tamano={12} />
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: palette.ambarBorde,
    padding: space.md,
    ...sombra,
  },
  estrella: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: touch.min,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: palette.ambarMedio,
  },
});
