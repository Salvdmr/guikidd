import Storage from 'expo-sqlite/kv-store';

/**
 * Guardado local de la app (en el teléfono), con el almacén clave-valor de expo-sqlite.
 *
 * Es el ÚNICO lugar que sabe dónde se guardan los datos: las pantallas no lo conocen.
 * Fase 3: al pasar a Supabase se cambia solo este archivo.
 *
 * Los datos se guardan como un solo bloque JSON con versión. Si lo guardado está dañado
 * o es de otra versión, se ignora y la app parte con los datos de ejemplo (nunca se cae).
 */

const CLAVE = 'guikidd.familia';
/** Súbela si cambia la forma de los datos guardados: lo antiguo se descarta sin romper la app. */
const VERSION = 4; // 2: tutor y marca de ejemplo · 3: bitácora, fechas y duración · 4: frecuencia y pendientes

type Guardado<T> = { version: number; guardadoEn: string; datos: T };

/**
 * Lee lo guardado al abrir la app. Es sincrónico a propósito: son pocos datos (milisegundos)
 * y así la primera pantalla ya muestra lo real, sin parpadear con los datos de ejemplo.
 */
export function leerGuardado<T>(esValido: (datos: unknown) => datos is T): T | null {
  try {
    const texto = Storage.getItemSync(CLAVE);
    if (!texto) return null;
    const guardado = JSON.parse(texto) as Partial<Guardado<unknown>>;
    if (guardado.version !== VERSION) return null;
    return esValido(guardado.datos) ? guardado.datos : null;
  } catch {
    return null;
  }
}

/** Guarda en segundo plano (no bloquea la pantalla). Un error de guardado no detiene la app. */
export function guardar<T>(datos: T): void {
  const bloque: Guardado<T> = { version: VERSION, guardadoEn: new Date().toISOString(), datos };
  Storage.setItemAsync(CLAVE, JSON.stringify(bloque)).catch((error) => {
    console.warn('No se pudieron guardar los datos de la familia', error);
  });
}
