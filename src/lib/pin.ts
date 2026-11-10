import { useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';

/**
 * PIN del Modo Tutor, guardado CIFRADO en el llavero del teléfono (Keychain en iPhone,
 * Keystore en Android) con expo-secure-store. Nunca se guarda junto a los datos de la familia.
 *
 * Si no hay PIN guardado (datos de ejemplo o recién restablecidos), vale el PIN de ejemplo 1234.
 */

const CLAVE = 'guikidd.pinTutor';

/** PIN de los datos de ejemplo del prototipo (para presentaciones). */
export const PIN_EJEMPLO = '1234';

/** 4 dígitos, solo números. */
export const esPinValido = (pin: string) => /^\d{4}$/.test(pin);

/** Avisos a las pantallas abiertas cuando el PIN cambia (para mostrar u ocultar la pista de ejemplo). */
const oyentes = new Set<() => void>();
const avisarCambio = () => oyentes.forEach((f) => f());

export async function guardarPin(pin: string): Promise<void> {
  // Volver a 1234 es volver al PIN de ejemplo: no se guarda, así la pista "el PIN es 1234" sigue siendo cierta.
  if (pin === PIN_EJEMPLO) await SecureStore.deleteItemAsync(CLAVE);
  else await SecureStore.setItemAsync(CLAVE, pin);
  avisarCambio();
}

export async function borrarPin(): Promise<void> {
  await SecureStore.deleteItemAsync(CLAVE);
  avisarCambio();
}

/** true si el tutor ya eligió su propio PIN (si no, vale el de ejemplo). */
export async function hayPinPropio(): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(CLAVE)) !== null;
  } catch {
    return false;
  }
}

/**
 * true mientras vale el PIN de ejemplo: sirve para mostrar la pista "el PIN es 1234" solo cuando
 * es verdad (si el tutor cambió su PIN en Ajustes, la pista desaparece).
 */
export function usePinDeEjemplo(): boolean {
  const [deEjemplo, setDeEjemplo] = useState(false);
  useEffect(() => {
    let vivo = true;
    const revisar = () => hayPinPropio().then((propio) => vivo && setDeEjemplo(!propio));
    revisar();
    oyentes.add(revisar);
    return () => {
      vivo = false;
      oyentes.delete(revisar);
    };
  }, []);
  return deEjemplo;
}

export async function verificarPin(pin: string): Promise<boolean> {
  try {
    const guardado = await SecureStore.getItemAsync(CLAVE);
    return pin === (guardado ?? PIN_EJEMPLO);
  } catch {
    return false;
  }
}
