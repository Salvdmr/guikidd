/**
 * Reglas de XP y niveles en UN solo lugar.
 * Así el nivel, la barra de XP y "siguiente nivel" siempre coinciden en todas las pantallas
 * (corrección pedida en la evaluación experta del prototipo).
 */

export const NIVELES = [
  { nivel: 1, nombre: 'Explorador Novato', xpDesde: 0 },
  { nivel: 2, nombre: 'Explorador Curioso', xpDesde: 100 },
  { nivel: 3, nombre: 'Explorador Valiente', xpDesde: 250 },
  { nivel: 4, nombre: 'Maestro Explorador', xpDesde: 450 },
  { nivel: 5, nombre: 'Leyenda Guikidd', xpDesde: 700 },
] as const;

export type InfoNivel = {
  nivel: number;
  nombre: string;
  xpActual: number;
  xpNivelActual: number;
  xpSiguienteNivel: number | null;
  siguienteNombre: string | null;
  /** Avance dentro del nivel, de 0 a 1. */
  progreso: number;
};

export function calcularNivel(xpTotal: number): InfoNivel {
  const xp = Math.max(0, Math.floor(xpTotal));
  let indice = 0;
  NIVELES.forEach((n, i) => {
    if (xp >= n.xpDesde) indice = i;
  });
  const actual = NIVELES[indice];
  const siguiente = NIVELES[indice + 1] ?? null;
  const progreso = siguiente
    ? (xp - actual.xpDesde) / (siguiente.xpDesde - actual.xpDesde)
    : 1;

  return {
    nivel: actual.nivel,
    nombre: actual.nombre,
    xpActual: xp,
    xpNivelActual: actual.xpDesde,
    xpSiguienteNivel: siguiente?.xpDesde ?? null,
    siguienteNombre: siguiente?.nombre ?? null,
    progreso: Math.min(1, Math.max(0, progreso)),
  };
}
