/**
 * Plantilla elegida en la Biblioteca para abrir "Asignar misión".
 *
 * Por qué no va como parámetro de la ruta: navegar con parámetros a una pestaña oculta del tutor
 * se ignoraba en silencio (la pantalla no se abría). Así, la Biblioteca guarda aquí qué eligió y
 * abre Configurar sin parámetros (igual que "Agregar hijo", que sí funciona).
 */

/** Índice de la plantilla en PLANTILLAS, o null para "Crear misión personalizada". */
let elegida: number | null = null;

export function elegirPlantilla(indice: number | null) {
  elegida = indice;
}

export function plantillaElegida(): number | null {
  return elegida;
}
