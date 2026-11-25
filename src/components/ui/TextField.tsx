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
import { colors, fonts, palette, radius, space, textTutor, touch } from '@/theme/tokens';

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
  const bordeColor = error ? colors.error : enfocado ? colors.focoTutor : colors.bordeControl;
  const bordeAncho = error || enfocado ? 2 : 1;

  return (
    <View style={styles.contenedor}>
      <Text style={styles.etiqueta}>
        {etiqueta}
        {obligatorio ? <Text style={styles.obligatorio}> (obligatorio)</Text> : null}
      </Text>

      <View
        style={[
          styles.campo,
          { borderColor: bordeColor, borderWidth: bordeAncho, borderRadius: inputProps.multiline ? radius.md : radius.pill },
        ]}
      >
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
  // Etiqueta visible ARRIBA del campo (WCAG 1.3.1 / 3.3.2).
  etiqueta: { ...textTutor.etiqueta, color: colors.texto },
  obligatorio: { fontFamily: textTutor.cuerpo.fontFamily, color: colors.textoSecundario },
  // Como los campos de la web: píldora con fondo crema, más un borde visible (≥ 3:1).
  campo: {
    minHeight: touch.min + 4,
    backgroundColor: palette.fondo,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: space.lg,
    paddingRight: space.xs,
  },
  input: {
    fontFamily: fonts.cuerpo,
    fontSize: 16,
    flex: 1,
    // El foco lo muestra el borde del campo (en la web, sin el recuadro extra del navegador).
    outlineWidth: 0,
    color: colors.texto,
    paddingVertical: space.sm + 2,
  },
  ojo: {
    width: touch.min,
    height: touch.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ayuda: { ...textTutor.mini, color: colors.textoAyuda },
  // Error junto al campo, en texto (no solo color) y anunciado (WCAG 3.3.1).
  error: { ...textTutor.etiqueta, color: colors.error },
});
