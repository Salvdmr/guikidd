import * as Speech from 'expo-speech';

/**
 * Audioguía para niños que aún no leen con fluidez (6–7 años).
 * Usa la voz del teléfono en español de Chile, igual que el prototipo.
 * En iPhone no suena si el interruptor de silencio está activado.
 */
export function leerEnVoz(texto: string) {
  Speech.stop();
  Speech.speak(texto, { language: 'es-CL', rate: 0.96, pitch: 1.08 });
}

export function detenerVoz() {
  Speech.stop();
}
