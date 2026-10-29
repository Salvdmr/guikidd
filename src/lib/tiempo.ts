/** Fechas en palabras simples, en español de Chile. */

const NOMBRES_DIA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const LETRAS_DIA = ['D', 'L', 'M', 'Mi', 'J', 'V', 'S'];

/** Clave del día local ("2026-10-29"), para agrupar eventos por día. */
export function claveDia(fecha: Date): string {
  const a = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${a}-${m}-${d}`;
}

/** Mismo momento, N días antes (o después si N es negativo), a la hora indicada. */
export function diasAtras(ahora: Date, n: number, hora = 12, minuto = 0): Date {
  const f = new Date(ahora);
  f.setDate(f.getDate() - n);
  f.setHours(hora, minuto, 0, 0);
  return f;
}

export const nombreDia = (fecha: Date) => NOMBRES_DIA[fecha.getDay()];
export const letraDia = (fecha: Date) => LETRAS_DIA[fecha.getDay()];

/** "Recién", "Hace 5 min", "Hace 2 h", "Ayer", "Hace 3 días" o la fecha corta. */
export function tiempoRelativo(iso: string, ahora = new Date()): string {
  const fecha = new Date(iso);
  const min = Math.floor((ahora.getTime() - fecha.getTime()) / 60_000);
  if (min < 1) return 'Recién';
  if (min < 60) return `Hace ${min} min`;
  if (claveDia(fecha) === claveDia(ahora)) return `Hace ${Math.floor(min / 60)} h`;
  if (claveDia(fecha) === claveDia(diasAtras(ahora, 1))) return 'Ayer';
  const dias = Math.round((diasAtras(ahora, 0).getTime() - diasAtras(fecha, 0).getTime()) / 86_400_000);
  if (dias < 7) return `Hace ${dias} días`;
  return fecha.toLocaleDateString('es-CL', { day: 'numeric', month: 'short' });
}

/** "Desde ayer", "Desde el lunes" o "Desde el 12 oct" para un día guardado como clave ("2026-10-28"). */
export function desdeDia(clave: string, ahora = new Date()): string {
  const [a, m, d] = clave.split('-').map(Number);
  const fecha = new Date(a, m - 1, d, 12);
  if (clave === claveDia(diasAtras(ahora, 1))) return 'Desde ayer';
  const dias = Math.round((diasAtras(ahora, 0).getTime() - fecha.getTime()) / 86_400_000);
  if (dias < 7) return `Desde el ${nombreDia(fecha).toLowerCase()}`;
  return `Desde el ${fecha.toLocaleDateString('es-CL', { day: 'numeric', month: 'short' })}`;
}
