import type { LabId } from '../types/math';
import { ALL_SKILLS, getSkillById } from '../curriculum/roadmap';

export type LessonStep = 'why' | 'intuition' | 'explore' | 'practice' | 'reflect';

export type AppRoute =
  | { view: 'roadmap' }
  | { view: 'lesson'; skillId: string; step: LessonStep }
  | { view: 'labs'; labId: LabId }
  | { view: 'journal' };

const VALID_STEPS = new Set<LessonStep>([
  'why',
  'intuition',
  'explore',
  'practice',
  'reflect',
]);

const VALID_LABS = new Set<LabId>([
  'arithmetic-studio',
  'number-sense',
  'balance-scale',
  'algebra-field',
  'geometry-sdf',
  'trig-wave',
  'linear-warp',
  'calculus-zoom',
  'probability-lab',
]);

export function parseRoute(pathname: string): AppRoute {
  const segments = pathname
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .filter(Boolean);

  if (segments.length === 0) {
    return { view: 'roadmap' };
  }

  const [first, second, third] = segments;

  if (first === 'lesson') {
    const skillId =
      second && getSkillById(second) ? second : ALL_SKILLS[0].id;
    const step: LessonStep =
      third && VALID_STEPS.has(third as LessonStep)
        ? (third as LessonStep)
        : 'why';
    return { view: 'lesson', skillId, step };
  }

  if (first === 'labs') {
    const labId: LabId =
      second && VALID_LABS.has(second as LabId)
        ? (second as LabId)
        : 'number-sense';
    return { view: 'labs', labId };
  }

  if (first === 'journal') {
    return { view: 'journal' };
  }

  return { view: 'roadmap' };
}

export function buildPath(route: AppRoute): string {
  switch (route.view) {
    case 'roadmap':
      return '/';
    case 'lesson':
      return route.step === 'why'
        ? `/lesson/${route.skillId}`
        : `/lesson/${route.skillId}/${route.step}`;
    case 'labs':
      return `/labs/${route.labId}`;
    case 'journal':
      return '/journal';
  }
}
