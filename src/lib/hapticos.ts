import * as Haptics from 'expo-haptics';

/**
 * Vibraciones cortas de la app. Si el teléfono no vibra (o es la web), no pasa nada.
 * Ligera al presionar un botón; de éxito al completar algo o recibir un premio.
 */
export function vibrarLigero() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function vibrarExito() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
