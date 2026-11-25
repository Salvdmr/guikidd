import Storage from 'expo-sqlite/kv-store';

/**
 * Dónde se guardan los datos en el teléfono: el almacén clave-valor de expo-sqlite.
 * En la app web se usa cajon.web.ts (el almacenamiento del navegador).
 */
export const cajon = {
  leer: (clave: string): string | null => Storage.getItemSync(clave),
  guardar: (clave: string, valor: string): Promise<void> => Storage.setItemAsync(clave, valor),
};
