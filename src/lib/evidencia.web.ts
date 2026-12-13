import * as ImagePicker from 'expo-image-picker';

/**
 * App web: la foto de evidencia queda SOLO en este navegador (nunca se sube a ningún servidor).
 * Se achica para que quepa en el almacenamiento del navegador. Mismas funciones que evidencia.ts.
 */

const PREFIJO = 'evidencia-';
const CLAVE = 'guikidd.';
const LADO_MAX = 900;

export type ResultadoFoto = { archivo: string } | { cancelada: true } | { sinCamara: true };

function cargarImagen(uri: string): Promise<HTMLImageElement> {
  return new Promise((listo, error) => {
    const img = new window.Image();
    img.onload = () => listo(img);
    img.onerror = () => error(new Error('No se pudo abrir la foto'));
    img.src = uri;
  });
}

async function guardar(uri: string, misionId: number) {
  const img = await cargarImagen(uri);
  const k = Math.min(1, LADO_MAX / Math.max(img.naturalWidth, img.naturalHeight));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(img.naturalWidth * k);
  lienzo.height = Math.round(img.naturalHeight * k);
  const ctx = lienzo.getContext('2d');
  if (!ctx) throw new Error('No se pudo preparar la foto');
  ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
  const archivo = `${PREFIJO}${misionId}-${Date.now()}.jpg`;
  window.localStorage.setItem(CLAVE + archivo, lienzo.toDataURL('image/jpeg', 0.7));
  return archivo;
}

async function elegir(abrir: () => Promise<ImagePicker.ImagePickerResult>, misionId: number): Promise<ResultadoFoto> {
  try {
    const r = await abrir();
    if (r.canceled || !r.assets?.[0]) return { cancelada: true };
    return { archivo: await guardar(r.assets[0].uri, misionId) };
  } catch {
    return { cancelada: true };
  }
}

/** En el navegador abre la cámara del teléfono (o el selector de archivos en un computador). */
export function sacarFotoEvidencia(misionId: number) {
  return elegir(() => ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 0.7 }), misionId);
}

export function elegirFotoEvidencia(misionId: number) {
  return elegir(() => ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 0.7 }), misionId);
}

export function uriEvidencia(archivo: string): string | null {
  return window.localStorage.getItem(CLAVE + archivo);
}

export function limpiarEvidencias(enUso: Set<string>) {
  for (let i = window.localStorage.length - 1; i >= 0; i--) {
    const clave = window.localStorage.key(i);
    if (clave?.startsWith(CLAVE + PREFIJO) && !enUso.has(clave.slice(CLAVE.length))) window.localStorage.removeItem(clave);
  }
}
