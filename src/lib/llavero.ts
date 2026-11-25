import * as SecureStore from 'expo-secure-store';

/**
 * Llavero cifrado del teléfono (Keychain / Keystore) para el PIN y la recuperación.
 * En la app web se usa llavero.web.ts, que NO es un llavero de verdad (ver ahí).
 */
export const llavero = {
  leer: (clave: string): Promise<string | null> => SecureStore.getItemAsync(clave),
  guardar: (clave: string, valor: string): Promise<void> => SecureStore.setItemAsync(clave, valor),
  borrar: (clave: string): Promise<void> => SecureStore.deleteItemAsync(clave),
};
