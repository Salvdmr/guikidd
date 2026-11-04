import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { FotoNino } from '@/lib/datos';

/**
 * Fotos de perfil de los niños. Se guardan SOLO en este teléfono, en la carpeta de la app:
 * la galería entrega un archivo temporal que puede desaparecer, por eso se copia.
 * Se guarda solo el nombre del archivo: la ruta completa de la carpeta cambia al actualizar la app.
 */

/** Ajuste inicial: sin zoom, centrada y derecha. */
export const AJUSTE_INICIAL = { zoom: 1, x: 0, y: 0, giro: 0 };

export const ZOOM_MAX = 3;

/** Copia la foto elegida a la carpeta de la app. */
export async function guardarFoto(uri: string, ninoId: string): Promise<FotoNino> {
  const archivo = `foto-${ninoId}-${Date.now()}.jpg`;
  await new File(uri).copy(new File(Paths.document, archivo));
  return { archivo, ...AJUSTE_INICIAL };
}

/** Abre la galería y guarda la foto elegida. Devuelve null si se canceló. */
export async function elegirFotoGaleria(dueno: string): Promise<FotoNino | null> {
  const resultado = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: 'images',
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });
  if (resultado.canceled || !resultado.assets?.[0]) return null;
  return guardarFoto(resultado.assets[0].uri, dueno);
}

/** Dirección de la foto, o null si el archivo ya no está (entonces se muestra su personaje). */
export function uriFoto(foto: FotoNino): string | null {
  try {
    const archivo = new File(Paths.document, foto.archivo);
    return archivo.exists ? archivo.uri : null;
  } catch {
    return null;
  }
}

/** Borra del teléfono una foto que ya no se usa. */
export function borrarFoto(foto: FotoNino) {
  try {
    const archivo = new File(Paths.document, foto.archivo);
    if (archivo.exists) archivo.delete();
  } catch {
    // Si no se pudo borrar, no afecta al niño: solo queda un archivo sin usar.
  }
}

/** Cuánto se puede mover sin que aparezcan bordes vacíos en el círculo (fracción del tamaño). */
export const limiteMovimiento = (zoom: number) => (zoom - 1) / 2;
