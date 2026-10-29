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

export async function guardarPin(pin: string): Promise<void> {
  await SecureStore.setItemAsync(CLAVE, pin);
}

export async function borrarPin(): Promise<void> {
  await SecureStore.deleteItemAsync(CLAVE);
}

export async function verificarPin(pin: string): Promise<boolean> {
  try {
    const guardado = await SecureStore.getItemAsync(CLAVE);
    return pin === (guardado ?? PIN_EJEMPLO);
  } catch {
    return false;
  }
}
