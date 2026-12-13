import { Mision } from '@/lib/datos';
import { claveDia, letraDia } from '@/lib/tiempo';

/**
 * Misiones que se repiten (Diaria / Fin de semana) y "Pendiente de ayer".
 * Funciones puras: mismas misiones y misma fecha → mismo resultado (se pueden probar con cualquier día).
 */

/** ¿Le toca esta misión ese día? Las de "Una vez" tocan siempre hasta que se cumplen. */
export function tocaEn(m: Mision, fecha: Date): boolean {
  if (m.frecuencia === 'Una vez') return true;
  return m.dias.includes(letraDia(fecha));
}

/** Días según la frecuencia: Fin de semana = sábado y domingo; Una vez = ninguno. */
export function diasDeFrecuencia(frecuencia: Mision['frecuencia'], dias: string[]): string[] {
  if (frecuencia === 'Una vez') return [];
  if (frecuencia === 'Fin de semana') return ['S', 'D'];
  return dias;
}

/**
 * Pone las misiones al día cuando empieza un día nuevo (al abrir la app o al volver a ella).
 * - Enviada: no se toca (sigue esperando que el tutor la apruebe).
 * - Le tocaba un día anterior y NO se envió: queda "pendiente" (no se reinicia, para no borrar
 *   el avance del niño). El tutor decide en Validar: reprogramar o "conversado".
 * - Repetible que se cumplió (o que ese día no le tocaba): vuelve a empezar hoy con los pasos en cero.
 * - "Una vez" cumplida: queda cumplida.
 * Si ninguna cambia, devuelve el mismo arreglo (así no se guarda de nuevo sin motivo).
 */
export function renovarMisiones(misiones: Mision[], ahora: Date): Mision[] {
  const hoy = claveDia(ahora);
  let cambio = false;
  const resultado = misiones.map((m) => {
    if (m.dia === hoy || m.estado === 'enviada') return m;
    cambio = true;
    const [a, mes, d] = m.dia.split('-').map(Number);
    const tocabaEseDia = tocaEn(m, new Date(a, mes - 1, d, 12));

    if (m.estado !== 'aprobada' && tocabaEseDia) {
      // Quedó sin enviar: pendiente desde el primer día en que quedó sin hacer.
      return { ...m, dia: hoy, pendienteDesde: m.pendienteDesde ?? m.dia };
    }
    if (m.frecuencia === 'Una vez') return { ...m, dia: hoy };
    // Repetible: empieza de nuevo hoy.
    return {
      ...m,
      dia: hoy,
      estado: 'disponible' as const,
      pasos: m.pasos.map((p) => ({ ...p, hecho: false, contados: undefined })),
      preparados: undefined,
      pendienteDesde: undefined,
      evidencia: undefined,
    };
  });
  return cambio ? resultado : misiones;
}

/** Lo que el niño ve hoy: lo que le toca, lo que espera aprobación y lo pendiente. */
export function esDeHoy(m: Mision, ahora: Date): boolean {
  return m.estado === 'enviada' || !!m.pendienteDesde || tocaEn(m, ahora);
}
