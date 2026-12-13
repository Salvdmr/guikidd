import { SymbolView } from 'expo-symbols';
import type { SymbolViewProps } from 'expo-symbols';
import { ColorValue } from 'react-native';

/**
 * Íconos de la app: SF Symbols en iPhone y Material Symbols en Android.
 * Equivalen a los íconos Font Awesome del prototipo web.
 */
const ICONOS = {
  atras: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  adelante: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  arriba: { ios: 'chevron.up', android: 'expand_less', web: 'expand_less' },
  abajo: { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' },
  flechaAtras: { ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  checkCirculo: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  cerrar: { ios: 'xmark', android: 'close', web: 'close' },
  parlante: { ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' },
  audifonos: { ios: 'headphones', android: 'headphones', web: 'headphones' },
  play: { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' },
  pausa: { ios: 'pause.fill', android: 'pause', web: 'pause' },
  cambiar: { ios: 'arrow.triangle.2.circlepath', android: 'sync', web: 'sync' },
  misiones: { ios: 'flag.fill', android: 'flag', web: 'flag' },
  libro: { ios: 'book.fill', android: 'menu_book', web: 'menu_book' },
  trofeo: { ios: 'trophy.fill', android: 'emoji_events', web: 'emoji_events' },
  perfil: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' },
  casa: { ios: 'house.fill', android: 'home', web: 'home' },
  grafico: { ios: 'chart.bar.fill', android: 'bar_chart', web: 'bar_chart' },
  biblioteca: { ios: 'plus.circle.fill', android: 'add_circle', web: 'add_circle' },
  mas: { ios: 'plus', android: 'add', web: 'add' },
  menos: { ios: 'minus', android: 'remove', web: 'remove' },
  lapiz: { ios: 'pencil', android: 'edit', web: 'edit' },
  foto: { ios: 'photo', android: 'image', web: 'image' },
  girar: { ios: 'rotate.right', android: 'rotate_right', web: 'rotate_right' },
  acuerdo: { ios: 'heart.fill', android: 'favorite', web: 'favorite' },
  espera: { ios: 'hourglass', android: 'hourglass_empty', web: 'hourglass_empty' },
  nuevo: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
  ojo: { ios: 'eye.fill', android: 'visibility', web: 'visibility' },
  juego: { ios: 'gamecontroller.fill', android: 'sports_esports', web: 'sports_esports' },
  deshacer: { ios: 'arrow.uturn.backward', android: 'undo', web: 'undo' },
  candado: { ios: 'lock.fill', android: 'lock', web: 'lock' },
  basura: { ios: 'trash', android: 'delete', web: 'delete' },
  calendario: { ios: 'calendar', android: 'calendar_today', web: 'calendar_today' },
  ajustes: { ios: 'gearshape.fill', android: 'settings', web: 'settings' },
  ticket: { ios: 'ticket.fill', android: 'confirmation_number', web: 'confirmation_number' },
  camara: { ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' },
  mano: { ios: 'hand.wave.fill', android: 'waving_hand', web: 'waving_hand' },
  mochila: { ios: 'backpack.fill', android: 'backpack', web: 'backpack' },
  idea: { ios: 'lightbulb.fill', android: 'lightbulb', web: 'lightbulb' },
  campana: { ios: 'bell.fill', android: 'notifications', web: 'notifications' },
} as const satisfies Record<string, Extract<SymbolViewProps['name'], object>>;

export type NombreIcono = keyof typeof ICONOS;

type Props = { nombre: NombreIcono; color: ColorValue; tamano?: number };

/** Ícono decorativo: el texto del botón que lo contiene es el que lee VoiceOver. */
export function Icono({ nombre, color, tamano = 18 }: Props) {
  return (
    <SymbolView
      name={ICONOS[nombre]}
      tintColor={color}
      size={tamano}
      weight="semibold"
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
