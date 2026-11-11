import { Categoria, DiaSemana, Evento } from '@/lib/datos';
import { calcularNivel } from '@/lib/progreso';
import { claveDia, diasAtras, letraDia, nombreDia } from '@/lib/tiempo';

/**
 * Estadísticas calculadas desde la bitácora de eventos (única fuente de verdad).
 * Todas son funciones puras: mismos eventos → mismo resultado, en cualquier pantalla.
 */

const delNino = (eventos: Evento[], ninoId: string) => eventos.filter((e) => e.ninoId === ninoId);
const enDia = (e: Evento, clave: string) => claveDia(new Date(e.fecha)) === clave;

/** Días (claves) en que el niño se esforzó: envió o tuvo aprobada al menos una misión. */
function diasConEsfuerzo(eventos: Evento[], ninoId: string): Set<string> {
  return new Set(
    delNino(eventos, ninoId)
      .filter((e) => e.tipo === 'enviada' || e.tipo === 'aprobada')
      .map((e) => claveDia(new Date(e.fecha))),
  );
}

/**
 * Racha: días seguidos con esfuerzo, contando hacia atrás.
 * No punitiva: si hoy todavía no hizo nada, se cuenta desde ayer (la racha se mantiene
 * hasta que termine el día).
 */
export function rachaDe(eventos: Evento[], ninoId: string, ahora = new Date()): number {
  const dias = diasConEsfuerzo(eventos, ninoId);
  let desde = dias.has(claveDia(ahora)) ? 0 : 1;
  let racha = 0;
  while (dias.has(claveDia(diasAtras(ahora, desde)))) {
    racha++;
    desde++;
  }
  return racha;
}

/** La racha en palabras. Sin racha no se muestra un "0" (se siente como perder): se invita a empezar. */
export function textoRacha(racha: number): string {
  if (racha === 0) return '¡Empieza tu racha hoy!';
  return racha === 1 ? '1 día de racha' : `${racha} días de racha`;
}

/** La racha más larga que ha tenido (para las insignias). */
export function rachaMaximaDe(eventos: Evento[], ninoId: string): number {
  const dias = [...diasConEsfuerzo(eventos, ninoId)].sort();
  let mejor = 0;
  let actual = 0;
  let anterior: Date | null = null;
  for (const clave of dias) {
    const [a, m, d] = clave.split('-').map(Number);
    const fecha = new Date(a, m - 1, d, 12);
    const seguido = anterior && Math.round((fecha.getTime() - anterior.getTime()) / 86_400_000) === 1;
    actual = seguido ? actual + 1 : 1;
    mejor = Math.max(mejor, actual);
    anterior = fecha;
  }
  return mejor;
}

/** Para cada uno de los últimos N días (del más antiguo a hoy): ¿hizo alguna misión? */
export function diasActivosDe(eventos: Evento[], ninoId: string, n: number, ahora = new Date()): boolean[] {
  const dias = diasConEsfuerzo(eventos, ninoId);
  return Array.from({ length: n }, (_, i) => dias.has(claveDia(diasAtras(ahora, n - 1 - i))));
}

/** Los últimos 7 días (del más antiguo a hoy): actividad real vs pantalla. */
export function semanaDe(eventos: Evento[], ninoId: string, ahora = new Date()): DiaSemana[] {
  const propios = delNino(eventos, ninoId);
  return Array.from({ length: 7 }, (_, i) => {
    const fecha = diasAtras(ahora, 6 - i);
    const clave = claveDia(fecha);
    const delDia = propios.filter((e) => enDia(e, clave));
    const aprobadas = delDia.filter((e) => e.tipo === 'aprobada');
    const titulos = [...new Set(aprobadas.map((e) => e.titulo))];
    const actividad =
      titulos.length === 0
        ? 'Sin misiones aprobadas'
        : titulos.length <= 2
          ? titulos.join(' y ')
          : `${titulos.slice(0, 2).join(', ')} y ${titulos.length - 2} más`;
    return {
      dia: letraDia(fecha),
      nombre: i === 6 ? 'Hoy' : nombreDia(fecha),
      real: aprobadas.reduce((t, e) => t + e.duracion, 0),
      pantalla: delDia.filter((e) => e.tipo === 'canje').reduce((t, e) => t + e.minutos, 0),
      actividad,
    };
  });
}

/** Resumen de los últimos 7 días. */
export function resumenSemanaDe(eventos: Evento[], ninoId: string, ahora = new Date()) {
  const desde = diasAtras(ahora, 6, 0).getTime();
  const recientes = delNino(eventos, ninoId).filter((e) => new Date(e.fecha).getTime() >= desde);
  const aprobadas = recientes.filter((e) => e.tipo === 'aprobada');
  return {
    misiones: aprobadas.length,
    xp: aprobadas.reduce((t, e) => t + e.xp, 0),
    real: aprobadas.reduce((t, e) => t + e.duracion, 0),
    pantalla: recientes.filter((e) => e.tipo === 'canje').reduce((t, e) => t + e.minutos, 0),
  };
}

const ICONO_CATEGORIA: Record<Categoria, string> = {
  Cognitiva: '📖',
  Física: '🚲',
  Hogar: '🏠',
  Creativa: '🎨',
  Social: '🤝',
};

/** Hábitos con mayor impacto: categorías con más minutos de actividad aprobada en 7 días. */
export function habitosDe(eventos: Evento[], ninoId: string, ahora = new Date()) {
  const desde = diasAtras(ahora, 6, 0).getTime();
  const grupos = new Map<Categoria, { cantidad: number; duracion: number }>();
  for (const e of delNino(eventos, ninoId)) {
    if (e.tipo !== 'aprobada' || !e.categoria || new Date(e.fecha).getTime() < desde) continue;
    const g = grupos.get(e.categoria) ?? { cantidad: 0, duracion: 0 };
    grupos.set(e.categoria, { cantidad: g.cantidad + 1, duracion: g.duracion + e.duracion });
  }
  return [...grupos.entries()]
    .map(([categoria, g]) => ({ categoria, icono: ICONO_CATEGORIA[categoria], ...g }))
    .sort((a, b) => b.duracion - a.duracion);
}

/** Minutos de pantalla ganados hoy (misiones aprobadas hoy), de un niño o de toda la familia. */
export function ganadoHoy(eventos: Evento[], ahora = new Date(), ninoId?: string): number {
  const hoy = claveDia(ahora);
  return eventos
    .filter((e) => e.tipo === 'aprobada' && enDia(e, hoy) && (!ninoId || e.ninoId === ninoId))
    .reduce((t, e) => t + e.minutos, 0);
}

export type Insignia = {
  id: string;
  emoji: string;
  titulo: string;
  /** Cómo se consigue, en palabras simples. */
  meta: string;
  lograda: boolean;
  /** Avance hacia la meta ("2 de 3"). */
  avance: string;
  valor: number;
  objetivo: number;
};

/** Las insignias, calculadas desde la bitácora. Celebran el esfuerzo (nunca se pierden). */
export function insigniasDe(eventos: Evento[], ninoId: string, xp: number): Insignia[] {
  const aprobadas = delNino(eventos, ninoId).filter((e) => e.tipo === 'aprobada');
  const deCategoria = (c: Categoria) => aprobadas.filter((e) => e.categoria === c).length;
  const racha = rachaMaximaDe(eventos, ninoId);
  const nivel = calcularNivel(xp).nivel;
  const ideas = delNino(eventos, ninoId).filter((e) => e.tipo === 'idea').length;
  const meta = (id: string, emoji: string, titulo: string, texto: string, valor: number, objetivo: number): Insignia => ({
    id,
    emoji,
    titulo,
    meta: texto,
    lograda: valor >= objetivo,
    avance: `${Math.min(valor, objetivo)} de ${objetivo}`,
    valor: Math.min(valor, objetivo),
    objetivo,
  });
  return [
    meta('primera', '🌱', 'Primera misión', 'Termina tu primera misión', aprobadas.length, 1),
    meta('racha3', '🔥', 'Racha de 3', 'Tu mejor racha: llega a 3 días seguidos', racha, 3),
    meta('racha7', '🏅', 'Racha de 7', 'Tu mejor racha: llega a 7 días seguidos', racha, 7),
    meta('cinco', '🚀', '5 misiones', 'Termina 5 misiones', aprobadas.length, 5),
    meta('quince', '⭐', '15 misiones', 'Termina 15 misiones', aprobadas.length, 15),
    meta('lector', '📚', 'Gran lector', '3 misiones de lectura o estudio', deCategoria('Cognitiva'), 3),
    meta('aire', '🌿', 'Aire libre', '3 misiones de juego activo', deCategoria('Física'), 3),
    meta('casa', '🏠', 'Ayudante en casa', '3 misiones del hogar', deCategoria('Hogar'), 3),
    meta('artista', '🎨', 'Artista', '3 misiones creativas', deCategoria('Creativa'), 3),
    meta('explorador', '🧭', 'Explorador', 'Llega al nivel 3', nivel, 3),
    meta('creador', '💡', 'Creador de misiones', 'Propón una misión y que la acepten', ideas, 1),
  ];
}

/** Sus actividades favoritas: las que más veces ha cumplido (hasta 3). */
export function favoritasDe(eventos: Evento[], ninoId: string) {
  const cuenta = new Map<string, { titulo: string; icono: string; categoria?: Categoria; veces: number }>();
  for (const e of delNino(eventos, ninoId)) {
    if (e.tipo !== 'aprobada') continue;
    const actual = cuenta.get(e.titulo);
    if (actual) actual.veces += 1;
    else cuenta.set(e.titulo, { titulo: e.titulo, icono: e.icono, categoria: e.categoria, veces: 1 });
  }
  return [...cuenta.values()].sort((a, b) => b.veces - a.veces).slice(0, 3);
}

/** Misiones cumplidas en total (aprobadas por el tutor). */
export const cumplidasDe = (eventos: Evento[], ninoId: string) =>
  delNino(eventos, ninoId).filter((e) => e.tipo === 'aprobada').length;
