/**
 * App web: los mismos sonidos de sonidos.ts con el reproductor del navegador.
 * Se tocan dentro del mismo toque del niño (sin esperas antes), porque Safari bloquea el sonido
 * que no nace de un toque. Si el navegador no deja sonar, no pasa nada: sonido es un extra.
 */
type Recurso = string | { uri: string };
const direccion = (r: Recurso) => (typeof r === 'string' ? r : r.uri);

const audios: Record<string, HTMLAudioElement> = {};

function tocar(clave: string, recurso: Recurso) {
  try {
    audios[clave] ??= new Audio(direccion(recurso));
    audios[clave].currentTime = 0;
    audios[clave].play().catch(() => {});
  } catch {
    // Sin sonido: la animación sigue dando la retroalimentación.
  }
}

/** "Ding" al completar un paso. */
export async function sonarPaso() {
  tocar('ding', require('../../assets/sonidos/ding.wav'));
}

/** Escalera de notas al completar el último paso. */
export async function sonarFin() {
  tocar('fin', require('../../assets/sonidos/fin.wav'));
}
