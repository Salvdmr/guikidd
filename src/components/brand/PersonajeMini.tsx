import Svg, { Circle, Rect } from 'react-native-svg';
import { palette } from '@/theme/tokens';

type Props = {
  color: string;
  tamano?: number;
};

/** Versión pequeña de un personaje Guikidd (avatar, íconos de rol). Decorativo. */
export function PersonajeMini({ color, tamano = 56 }: Props) {
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 56 56" accessible={false}>
      <Rect x={14} y={6} width={28} height={50} rx={14} fill={color} />
      <Circle cx={22} cy={20} r={6.5} fill={palette.blanco} stroke={palette.tinta} strokeWidth={1.5} />
      <Circle cx={35} cy={20} r={6.5} fill={palette.blanco} stroke={palette.tinta} strokeWidth={1.5} />
      <Circle cx={21} cy={22} r={3} fill={palette.tinta} />
      <Circle cx={34} cy={22} r={3} fill={palette.tinta} />
    </Svg>
  );
}
