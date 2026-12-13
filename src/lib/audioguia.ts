import { Platform } from 'react-native';
import * as Speech from 'expo-speech';

/**
 * Audioguía para niños que aún no leen con fluidez (6–7 años).
 *
 * Usa la voz del teléfono, pero elige la MÁS NATURAL que tenga en español: si solo se pide
 * "español de Chile", el iPhone usa una voz básica que suena robótica.
 * Orden de preferencia: voces "Premium" o "Mejorada" (se descargan gratis en Ajustes del teléfono),
 * voces neuronales del navegador, y entre ellas las de Latinoamérica antes que las de España.
 * Se descartan las voces de efectos (Grandpa, Eddy, Flo…), que suenan a robot.
 * El tutor puede elegir otra en Ajustes › Voz de la audioguía (se guarda en tutor.voz).
 * En iPhone no suena si el interruptor de silencio está activado.
 */

export type VozDisponible = { id: string; nombre: string; idioma: string; calidad: 'natural' | 'mejorada' | 'basica' };

/** Velocidad un poco más lenta que la normal (niños de 6 a 10) y tono casi natural. */
const VELOCIDAD = 0.92;
const TONO = 1.03;

/** Voces de efectos de Apple (Eloquence y novedades): suenan robóticas o graciosas. */
const DE_EFECTOS = /eloquence|novelty|synthesis\.voice|\b(grandpa|grandma|eddy|flo|reed|rocko|sandy|shelley|bahh|bells|boing|bubbles|cellos|jester|organ|trinoids|whisper|zarvox|albert|wobble|superstar|fred|junior|kathy|ralph)\b/i;

/** Latinoamérica primero (la app es de Chile), después el resto del español. */
function puntajeIdioma(idioma: string) {
  const i = idioma.toLowerCase().replace('_', '-');
  if (i === 'es-cl') return 40;
  if (i === 'es-419' || i === 'es-us' || i === 'es-mx') return 30;
  if (i.startsWith('es-') && i !== 'es-es') return 20;
  return 10;
}

function calidadDe(v: Speech.Voice): VozDisponible['calidad'] {
  const id = `${v.identifier} ${v.name}`.toLowerCase();
  // iOS: "…premium…"; navegador (Edge/Chrome): "Natural", "Online", "Neural".
  if (/premium|natural|neural|online/.test(id)) return 'natural';
  if (v.quality === Speech.VoiceQuality.Enhanced || /enhanced|mejorada/.test(id)) return 'mejorada';
  // Chrome: las voces "Google español…" suenan bastante mejor que las básicas del sistema.
  if (Platform.OS === 'web' && /google/.test(id)) return 'mejorada';
  return 'basica';
}

const PUNTAJE_CALIDAD = { natural: 200, mejorada: 100, basica: 0 };

let voces: VozDisponible[] = [];
let cargando: Promise<VozDisponible[]> | null = null;
/** La que eligió el tutor (si ya no está en el teléfono, se usa la mejor). */
let vozElegida: string | undefined;

/** Lee las voces en español del teléfono, de la más natural a la más básica. */
export function cargarVoces(): Promise<VozDisponible[]> {
  if (voces.length) return Promise.resolve(voces);
  if (cargando) return cargando;
  cargando = (async () => {
    // En el navegador la lista puede llegar vacía las primeras veces: se reintenta un poco.
    let lista: Speech.Voice[] = [];
    for (let intento = 0; intento < 5; intento++) {
      try {
        lista = await Speech.getAvailableVoicesAsync();
      } catch {
        lista = [];
      }
      if (lista.length) break;
      await new Promise((r) => setTimeout(r, 300));
    }
    voces = lista
      .filter((v) => v.language?.toLowerCase().startsWith('es') && !DE_EFECTOS.test(`${v.identifier} ${v.name}`))
      .map((v) => ({ id: v.identifier, nombre: v.name, idioma: v.language, calidad: calidadDe(v) }))
      .sort(
        (a, b) =>
          PUNTAJE_CALIDAD[b.calidad] + puntajeIdioma(b.idioma) - (PUNTAJE_CALIDAD[a.calidad] + puntajeIdioma(a.idioma)) ||
          a.nombre.localeCompare(b.nombre),
      );
    cargando = null;
    return voces;
  })();
  return cargando;
}

/** La voz que se usa ahora: la elegida por el tutor o la más natural disponible. */
export function vozActual(): VozDisponible | undefined {
  return voces.find((v) => v.id === vozElegida) ?? voces[0];
}

/** Guarda la voz que eligió el tutor (undefined = la mejor automáticamente). */
export function elegirVoz(id: string | undefined) {
  vozElegida = id;
}

export function leerEnVoz(texto: string) {
  Speech.stop();
  const voz = vozActual();
  // Si las voces todavía no cargan, habla igual con el español del teléfono (y las deja listas).
  if (!voz) void cargarVoces();
  Speech.speak(texto, {
    language: voz?.idioma ?? 'es-CL',
    voice: voz?.id,
    rate: VELOCIDAD,
    pitch: TONO,
  });
}

export function detenerVoz() {
  Speech.stop();
}
