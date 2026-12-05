import {
  Activity,
  Box,
  Calculator,
  Dices,
  Grid2x2,
  Scale,
  Shapes,
  Sigma,
  Variable,
  type LucideIcon,
} from 'lucide-react';
import type { TierId } from '../types/math';

const CHAPTER_ICONS: Record<TierId, LucideIcon> = {
  'tier-foundations': Grid2x2,
  'tier-0': Calculator,
  'tier-1': Scale,
  'tier-2': Variable,
  'tier-3': Shapes,
  'tier-4': Activity,
  'tier-5': Box,
  'tier-6': Sigma,
  'tier-7': Dices,
};

interface ChapterIconProps {
  tierId: TierId;
  size?: 'sm' | 'md';
}

export function ChapterIcon({ tierId, size = 'md' }: ChapterIconProps) {
  const IconComp = CHAPTER_ICONS[tierId] ?? Calculator;
  const px = size === 'sm' ? 14 : 18;

  return (
    <span
      className={`chapter-icon chapter-icon--${size}`}
      data-tier={tierId}
      aria-hidden="true"
    >
      <IconComp size={px} strokeWidth={1.65} />
    </span>
  );
}
