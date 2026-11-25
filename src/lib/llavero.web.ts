/**
 * App web (solo para pruebas con usuarios): el navegador no tiene un llavero cifrado, así que
 * el PIN queda en el almacenamiento del navegador. Alcanza para un prototipo, pero cualquiera
 * que sepa abrir las herramientas del navegador podría leerlo. No usar con datos reales.
 */
export const llavero = {
  leer: async (clave: string): Promise<string | null> => window.localStorage.getItem(clave),
  guardar: async (clave: string, valor: string): Promise<void> => {
    window.localStorage.setItem(clave, valor);
  },
  borrar: async (clave: string): Promise<void> => {
    window.localStorage.removeItem(clave);
  },
};
