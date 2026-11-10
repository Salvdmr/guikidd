import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

/**
 * Recuperar el PIN del Modo Tutor con el correo y la contraseña del registro, en este teléfono.
 * Se guarda en el llavero cifrado (Keychain / Keystore) el correo y un hash con sal de la
 * contraseña: la contraseña nunca queda guardada tal cual.
 * Cuando exista la cuenta en línea (Fase 3), esto se reemplaza por la recuperación por correo.
 */

const CLAVE = 'guikidd.recuperacionTutor';

type Guardado = { correo: string; sal: string; hash: string };

const normalizar = (correo: string) => correo.trim().toLowerCase();
const hashDe = (sal: string, contrasena: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${sal}:${contrasena}`);

export async function guardarRecuperacion(correo: string, contrasena: string): Promise<void> {
  const sal = Crypto.randomUUID();
  const guardado: Guardado = { correo: normalizar(correo), sal, hash: await hashDe(sal, contrasena) };
  await SecureStore.setItemAsync(CLAVE, JSON.stringify(guardado));
}

export async function borrarRecuperacion(): Promise<void> {
  await SecureStore.deleteItemAsync(CLAVE);
}

async function leer(): Promise<Guardado | null> {
  try {
    const texto = await SecureStore.getItemAsync(CLAVE);
    return texto ? (JSON.parse(texto) as Guardado) : null;
  } catch {
    return null;
  }
}

/** true si la familia se creó con correo y contraseña en este teléfono. */
export async function hayRecuperacion(): Promise<boolean> {
  return (await leer()) !== null;
}

/** Revisa que el correo y la contraseña sean los del registro. */
export async function verificarRecuperacion(correo: string, contrasena: string): Promise<boolean> {
  const g = await leer();
  if (!g) return false;
  return g.correo === normalizar(correo) && g.hash === (await hashDe(g.sal, contrasena));
}
