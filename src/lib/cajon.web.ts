/**
 * App web: los datos quedan en el almacenamiento de este navegador (localStorage).
 * Si la persona borra los datos del sitio o usa una ventana privada, se pierden y la app
 * parte con la familia de ejemplo (almacen.ts ya maneja los errores).
 */
export const cajon = {
  leer: (clave: string): string | null =>
    typeof window === 'undefined' ? null : window.localStorage.getItem(clave),
  guardar: async (clave: string, valor: string): Promise<void> => {
    window.localStorage.setItem(clave, valor);
  },
};
