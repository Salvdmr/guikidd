import { AccessibilityInfo } from 'react-native';

/**
 * Anuncia un cambio importante a VoiceOver/TalkBack sin mover el foco (WCAG 4.1.3).
 * Úsalo para mensajes de estado: "Misión enviada a tu tutor", "+80 XP".
 * Los avisos flotantes (useAviso) ya lo hacen solos.
 */
export function anunciar(texto: string) {
  AccessibilityInfo.announceForAccessibility(texto);
}
