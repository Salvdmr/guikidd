import { useEffect, useState } from 'react';

/**
 * Tiempo libre que el niño canjeó y está usando ahora (uno por niño).
 *
 * Se guarda la HORA EN QUE TERMINA, no un contador: así sigue bien aunque la app se cierre,
 * el teléfono se bloquee o el niño cambie de pantalla. Lo que queda = termina − ahora.
 */
export type TiempoLibre = {
  app: { nombre: string; icono: string };
  /** Minutos totales de esta sesión (incluye los que se sumaron después). */
  minutos: number;
  /** Cuándo termina (ISO) si está corriendo; null si está en pausa. */
  terminaEn: string | null;
  /** Milisegundos que quedaban al pausar (solo se usa en pausa). */
  restantePausa: number;
  /** Ya se avisó que quedan 2 minutos (para no repetir el aviso). */
  avisado: boolean;
};

/** Cuándo se avisa con calma que el tiempo se acaba (WCAG 2.2.1: avisar antes de que termine). */
export const AVISO_MS = 2 * 60_000;

/** Milisegundos que le quedan (nunca negativo). */
export function restanteMs(t: TiempoLibre, ahora = Date.now()): number {
  if (!t.terminaEn) return t.restantePausa;
  return Math.max(0, Date.parse(t.terminaEn) - ahora);
}

/** "12:05" para el reloj grande. */
export function formatoReloj(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** "12 minutos y 5 segundos" para VoiceOver (lee mejor que "12:05"). */
export function enPalabras(ms: number): string {
  const s = Math.ceil(ms / 1000);
  const min = Math.floor(s / 60);
  const seg = s % 60;
  const partes: string[] = [];
  if (min > 0) partes.push(min === 1 ? '1 minuto' : `${min} minutos`);
  if (seg > 0 || min === 0) partes.push(seg === 1 ? '1 segundo' : `${seg} segundos`);
  return partes.join(' y ');
}

/** Pausar: guarda lo que queda y deja de correr. */
export function pausar(t: TiempoLibre, ahora = Date.now()): TiempoLibre {
  if (!t.terminaEn) return t;
  return { ...t, terminaEn: null, restantePausa: restanteMs(t, ahora) };
}

/** Seguir: vuelve a correr desde lo que quedaba. */
export function seguir(t: TiempoLibre, ahora = Date.now()): TiempoLibre {
  if (t.terminaEn) return t;
  return { ...t, terminaEn: new Date(ahora + t.restantePausa).toISOString() };
}

/** Sumar minutos (de un nuevo canje). Si vuelve a quedar más de 2 min, el aviso se podrá repetir. */
export function sumar(t: TiempoLibre, minutos: number, ahora = Date.now()): TiempoLibre {
  const extra = minutos * 60_000;
  const queda = restanteMs(t, ahora) + extra;
  return {
    ...t,
    minutos: t.minutos + minutos,
    terminaEn: t.terminaEn ? new Date(ahora + queda).toISOString() : null,
    restantePausa: t.terminaEn ? 0 : queda,
    avisado: t.avisado && queda <= AVISO_MS,
  };
}

/** Hora actual que se actualiza cada segundo (solo mientras el componente está en pantalla). */
export function useAhora(activo = true): number {
  const [ahora, setAhora] = useState(Date.now);
  useEffect(() => {
    if (!activo) return;
    setAhora(Date.now());
    const id = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(id);
  }, [activo]);
  return ahora;
}
