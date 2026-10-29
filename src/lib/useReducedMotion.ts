import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Devuelve true si la persona activó "Reducir movimiento" en su teléfono.
 * Las animaciones de Guikidd se apagan o se suavizan cuando es true.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let activo = true;
    AccessibilityInfo.isReduceMotionEnabled().then((valor) => {
      if (activo) setReduced(valor);
    });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      activo = false;
      sub.remove();
    };
  }, []);

  return reduced;
}
