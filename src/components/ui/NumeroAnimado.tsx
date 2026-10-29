import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleProp, Text, TextStyle } from 'react-native';
import { useReducedMotion } from '@/lib/useReducedMotion';

/** Formato chileno: 1070 → "1.070". */
const formato = new Intl.NumberFormat('es-CL');

type Props = {
  valor: number;
  style?: StyleProp<TextStyle>;
  /** Texto antes o después del número, por ejemplo "+" o " min". */
  prefijo?: string;
  sufijo?: string;
  /** Duración del conteo en milisegundos. */
  duracion?: number;
};

/**
 * Número que "carga" contando hasta su valor (0 → 1.070) con una curva que frena al final.
 * - Al aparecer cuenta desde 0; si el valor cambia (por ejemplo, al aprobar una misión),
 *   cuenta desde el valor anterior hasta el nuevo.
 * - Con "Reducir movimiento" muestra el valor final de inmediato.
 * - VoiceOver no lee los números intermedios: el contenedor debe llevar la etiqueta con el valor final.
 */
export function NumeroAnimado({ valor, style, prefijo = '', sufijo = '', duracion = 900 }: Props) {
  const reducido = useReducedMotion();
  const animado = useRef(new Animated.Value(0)).current;
  const [mostrado, setMostrado] = useState(reducido ? valor : 0);

  useEffect(() => {
    const id = animado.addListener(({ value }) => setMostrado(Math.round(value)));
    return () => animado.removeListener(id);
  }, [animado]);

  useEffect(() => {
    if (reducido) {
      animado.stopAnimation();
      animado.setValue(valor);
      setMostrado(valor);
      return;
    }
    const animacion = Animated.timing(animado, {
      toValue: valor,
      duration: duracion,
      easing: Easing.out(Easing.cubic),
      // Se anima un número, no un estilo: no puede usar el hilo nativo.
      useNativeDriver: false,
    });
    animacion.start();
    return () => animacion.stop();
  }, [valor, reducido, duracion, animado]);

  return (
    <Text style={style} accessible={false}>
      {prefijo}
      {formato.format(mostrado)}
      {sufijo}
    </Text>
  );
}
