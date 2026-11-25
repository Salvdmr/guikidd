import * as ImagePicker from 'expo-image-picker';
import { FotoNino } from '@/lib/datos';

/**
 * App web: la foto de perfil queda SOLO en este navegador, nunca se sube a ningún servidor.
 * Se achica y recorta en cuadrado para que quepa en el almacenamiento del navegador.
 */

export const AJUSTE_INICIAL = { zoom: 1, x: 0, y: 0, giro: 0 };
export const ZOOM_MAX = 3;
const LADO = 480;
const PREFIJO = 'guikidd.';

function cargarImagen(uri: string): Promise<HTMLImageElement> {
  return new Promise((listo, error) => {
    const img = new window.Image();
    img.onload = () => listo(img);
    img.onerror = () => error(new Error('No se pudo abrir la foto'));
    img.src = uri;
  });
}

export async function guardarFoto(uri: string, ninoId: string): Promise<FotoNino> {
  const img = await cargarImagen(uri);
  const lado = Math.min(img.naturalWidth, img.naturalHeight);
  const lienzo = document.createElement('canvas');
  lienzo.width = LADO;
  lienzo.height = LADO;
  const ctx = lienzo.getContext('2d');
  if (!ctx) throw new Error('No se pudo preparar la foto');
  ctx.drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, LADO, LADO);
  const archivo = `foto-${ninoId}-${Date.now()}.jpg`;
  window.localStorage.setItem(PREFIJO + archivo, lienzo.toDataURL('image/jpeg', 0.8));
  return { archivo, ...AJUSTE_INICIAL };
}

export async function elegirFotoGaleria(dueno: string): Promise<FotoNino | null> {
  const resultado = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 0.8 });
  if (resultado.canceled || !resultado.assets?.[0]) return null;
  return guardarFoto(resultado.assets[0].uri, dueno);
}

export function uriFoto(foto: FotoNino): string | null {
  try {
    return window.localStorage.getItem(PREFIJO + foto.archivo);
  } catch {
    return null;
  }
}

export function borrarFoto(foto: FotoNino) {
  try {
    window.localStorage.removeItem(PREFIJO + foto.archivo);
  } catch {
    // Si no se pudo borrar, no afecta al niño.
  }
}

export const limiteMovimiento = (zoom: number) => (zoom - 1) / 2;
