import type { SkillDefinition, TierDefinition, TierId } from '../types/math';
import { CH01_FOUNDATIONS } from './chapters/ch01-foundations';
import { CH02_NUMBER_SENSE } from './chapters/ch02-number-sense';
import { CH03_ALGEBRA } from './chapters/ch03-algebra';
import { CH04_FUNCTIONS } from './chapters/ch04-functions';
import { CH05_GEOMETRY } from './chapters/ch05-geometry';
import { CH06_TRIG } from './chapters/ch06-trig';
import { CH07_LINEAR_ALGEBRA } from './chapters/ch07-linear-algebra';
import { CH08_CALCULUS } from './chapters/ch08-calculus';
import { CH09_PROBABILITY } from './chapters/ch09-probability';

export const ROADMAP: TierDefinition[] = [
  CH01_FOUNDATIONS,
  CH02_NUMBER_SENSE,
  CH03_ALGEBRA,
  CH04_FUNCTIONS,
  CH05_GEOMETRY,
  CH06_TRIG,
  CH07_LINEAR_ALGEBRA,
  CH08_CALCULUS,
  CH09_PROBABILITY,
];

export const ALL_SKILLS: SkillDefinition[] = ROADMAP.flatMap((tier) => tier.skills);

const SKILL_MAP: Record<string, SkillDefinition> = Object.fromEntries(
  ALL_SKILLS.map((skill) => [skill.id, skill])
);

const TIER_MAP: Record<TierId, TierDefinition> = Object.fromEntries(
  ROADMAP.map((tier) => [tier.id, tier])
) as Record<TierId, TierDefinition>;

export function getSkillById(id: string): SkillDefinition | undefined {
  return SKILL_MAP[id];
}

export function getTierById(id: TierId): TierDefinition | undefined {
  return TIER_MAP[id];
}
