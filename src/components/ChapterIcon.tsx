import {
  CubeTransparent,
  DiceFive,
  Function as FunctionIcon,
  MathOperations,
  Scales,
  Shapes,
  Sigma,
  SquaresFour,
  WaveSine,
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import type { TierId } from '../types/math';

const CHAPTER_ICONS: Record<TierId, Icon> = {
  'tier-foundations': SquaresFour,
  'tier-0': MathOperations,
  'tier-1': Scales,
  'tier-2': FunctionIcon,
  'tier-3': Shapes,
  'tier-4': WaveSine,
  'tier-5': CubeTransparent,
  'tier-6': Sigma,
  'tier-7': DiceFive,
};

interface ChapterIconProps {
  tierId: TierId;
  size?: 'sm' | 'md';
}

export function ChapterIcon({ tierId, size = 'md' }: ChapterIconProps) {
  const IconComp = CHAPTER_ICONS[tierId] ?? MathOperations;
  const px = size === 'sm' ? 14 : 20;

  return (
    <span
      className={`chapter-icon chapter-icon--${size}`}
      data-tier={tierId}
      aria-hidden="true"
    >
      <IconComp size={px} weight="duotone" />
    </span>
  );
}
