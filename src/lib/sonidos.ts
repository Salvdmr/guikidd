import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';

/**
 * Sonidos cortos de logro (sin voz): "ding" al completar un paso y una escalera de notas
 * al completar el último. Los WAV están en assets/sonidos.
 * - Respetan el modo silencio del teléfono (no suenan si está en silencio).
 * - Se mezclan con lo que esté sonando (música, otra app) en vez de cortarlo.
 * - El tutor puede apagarlos en Ajustes ("Sonidos").
 * Los reproductores se crean la primera vez que se usan y quedan listos para las siguientes.
 */

let ding: AudioPlayer | null = null;
let fin: AudioPlayer | null = null;
let modoListo = false;

async function preparar() {
  if (modoListo) return;
  modoListo = true;
  try {
    await setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
  } catch {
    // Sin sonido no pasa nada: la vibración y la animación siguen dando la retroalimentación.
  }
}

async function tocar(player: AudioPlayer) {
  try {
    await player.seekTo(0);
    player.play();
  } catch {
    // Igual que arriba: el sonido es un extra.
  }
}

/** "Ding" al completar un paso. */
export async function sonarPaso() {
  await preparar();
  ding ??= createAudioPlayer(require('../../assets/sonidos/ding.wav'));
  await tocar(ding);
}

/** Escalera de notas al completar el último paso. */
export async function sonarFin() {
  await preparar();
  fin ??= createAudioPlayer(require('../../assets/sonidos/fin.wav'));
  await tocar(fin);
}
