import { forwardRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors, palette, radius, space, text, touch } from '@/theme/tokens';

type Props = Omit<TextInputProps, 'style'> & {
  etiqueta: string;
  obligatorio?: boolean;
  ayuda?: string;
  error?: string;
  esContrasena?: boolean;
};

/**
 * Campo de texto con la etiqueta ARRIBA (no dentro), para que no desaparezca al escribir.
 * Muestra ayuda y error debajo, y los anuncia al lector de pantalla.
 */
export const TextField = forwardRef<TextInputInstance, Props>(function TextField(
  { etiqueta, obligatorio, ayuda, error, esContrasena, ...inputProps },
  ref,
) {
  const [enfocado, setEnfocado] = useState(false);
  const [visible, setVisible] = useState(false);

  // Borde siempre visible (≥ 3:1, WCAG 1.4.11). Con foco o error se engrosa y cambia de color (WCAG 2.4.7).
  const bordeColor = error ? colors.error : enfocado ? colors.foco : colors.bordeControl;
  const bordeAncho = error || enfocado ? 3 : 2;

  return (
    <View style={styles.contenedor}>
      <Text style={styles.etiqueta}>
        {etiqueta}
        {obligatorio ? <Text style={styles.obligatorio}> (obligatorio)</Text> : null}
      </Text>

      <View style={[styles.campo, { borderColor: bordeColor, borderWidth: bordeAncho }]}>
        <TextInput
          ref={ref}
          {...inputProps}
          secureTextEntry={esContrasena && !visible}
          onFocus={(e) => {
            setEnfocado(true);
            inputProps.onFocus?.(e);
          }}
          onBlur={(e) => {
            setEnfocado(false);
            inputProps.onBlur?.(e);
          }}
          placeholderTextColor={palette.gris}
          accessibilityLabel={etiqueta + (obligatorio ? ', obligatorio' : '')}
          accessibilityHint={error ?? ayuda}
          style={styles.input}
        />
        {esContrasena ? (
          <Pressable
            onPress={() => setVisible((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            hitSlop={8}
            style={styles.ojo}
          >
            <IconoOjo tachado={visible} />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite" accessibilityRole="alert">
          {error}
        </Text>
      ) : ayuda ? (
        <Text style={styles.ayuda}>{ayuda}</Text>
      ) : null}
    </View>
  );
});

function IconoOjo({ tachado }: { tachado: boolean }) {
  return (
    <Svg width={28} height={28} viewBox="0 0 28 28" accessible={false}>
      <Path
        d="M2 14C5 8 9.5 5 14 5s9 3 12 9c-3 6-7.5 9-12 9S5 20 2 14Z"
        fill={palette.verdeOscuro}
      />
      <Circle cx={14} cy={14} r={5} fill={palette.campo} />
      <Circle cx={14} cy={14} r={2.5} fill={palette.verdeOscuro} />
      {tachado ? (
        <Path d="M4 24 24 4" stroke={palette.campo} strokeWidth={4} strokeLinecap="round" />
      ) : null}
      {tachado ? (
        <Path d="M4 24 24 4" stroke={palette.verdeOscuro} strokeWidth={2} strokeLinecap="round" />
      ) : null}
    </Svg>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: space.xs + 2 },
  etiqueta: { ...text.etiqueta, color: colors.texto },
  obligatorio: { fontFamily: text.ayuda.fontFamily, color: colors.textoSecundario },
  campo: {
    minHeight: touch.min + 12,
    backgroundColor: colors.campo,
    borderRadius: radius.pill,
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: space.xl,
    paddingRight: space.md,
  },
  input: {
    ...text.cuerpo,
    flex: 1,
    color: colors.texto,
    paddingVertical: space.md,
  },
  ojo: {
    width: touch.min,
    height: touch.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ayuda: { ...text.ayuda, color: colors.textoAyuda, paddingHorizontal: space.sm },
  error: { ...text.ayuda, color: colors.error, paddingHorizontal: space.sm },
});
