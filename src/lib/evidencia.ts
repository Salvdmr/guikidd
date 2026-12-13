import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

/**
 * Fotos de evidencia de las misiones. El niño saca una foto al terminar y el tutor la ve en Validar.
 * Se guardan SOLO en este teléfono, en la carpeta de la app (nunca se suben a internet).
 * Se guarda solo el nombre del archivo: la ruta completa de la carpeta cambia al actualizar la app.
 * Cuando la misión ya no necesita la foto (se deshace, se devuelve, se renueva o el niño abre su premio),
 * limpiarEvidencias() la borra.
 */

const PREFIJO = 'evidencia-';

export type ResultadoFoto = { archivo: string } | { cancelada: true } | { sinCamara: true };

/** Copia la foto a la carpeta de la app (la cámara entrega un archivo temporal que puede desaparecer). */
function guardar(uri: string, misionId: number) {
  const archivo = `${PREFIJO}${misionId}-${Date.now()}.jpg`;
  new File(uri).copy(new File(Paths.document, archivo));
  return archivo;
}

/**
 * Abre la cámara. Si no hay permiso o no hay cámara (por ejemplo, en el simulador), avisa con
 * { sinCamara: true } para ofrecer la galería en su lugar.
 */
export async function sacarFotoEvidencia(misionId: number): Promise<ResultadoFoto> {
  try {
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) return { sinCamara: true };
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 0.6 });
    if (r.canceled || !r.assets?.[0]) return { cancelada: true };
    return { archivo: guardar(r.assets[0].uri, misionId) };
  } catch {
    return { sinCamara: true };
  }
}

/** Elige una foto ya tomada de la galería. */
export async function elegirFotoEvidencia(misionId: number): Promise<ResultadoFoto> {
  try {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 0.6 });
    if (r.canceled || !r.assets?.[0]) return { cancelada: true };
    return { archivo: guardar(r.assets[0].uri, misionId) };
  } catch {
    return { cancelada: true };
  }
}

/** Dirección de la foto para mostrarla, o null si el archivo ya no está. */
export function uriEvidencia(archivo: string): string | null {
  try {
    const f = new File(Paths.document, archivo);
    return f.exists ? f.uri : null;
  } catch {
    return null;
  }
}

/** Borra las fotos de evidencia que ninguna misión usa. */
export function limpiarEvidencias(enUso: Set<string>) {
  try {
    for (const item of new Directory(Paths.document).list()) {
      if (item instanceof File && item.name.startsWith(PREFIJO) && !enUso.has(item.name)) item.delete();
    }
  } catch {
    // Si no se pudo limpiar, no pasa nada: solo quedan archivos sin usar hasta la próxima vez.
  }
}
