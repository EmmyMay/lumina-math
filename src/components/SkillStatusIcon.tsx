import { Circle } from 'lucide-react';

interface SkillStatusIconProps {
  smartScore: number;
}

export function SkillStatusIcon({ smartScore }: SkillStatusIconProps) {
  if (smartScore >= 80) {
    return (
      <span className="skill-status-icon" aria-label="Mastered">
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          <circle cx="9" cy="9" r="9" fill="var(--accent-green)" />
          <path
            d="M5.4 9.2L7.8 11.6L12.6 6.6"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }

  if (smartScore > 0) {
    const r = 7;
    const circumference = 2 * Math.PI * r;
    const clamped = Math.max(0.06, Math.min(1, smartScore / 100));
    const dashOffset = circumference * (1 - clamped);
    return (
      <span className="skill-status-icon" aria-label={`${smartScore}% complete`}>
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          <circle
            cx="9"
            cy="9"
            r={r}
            fill="none"
            stroke="var(--bg-fill-tertiary)"
            strokeWidth="2.2"
          />
          <circle
            cx="9"
            cy="9"
            r={r}
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 9 9)"
          />
        </svg>
      </span>
    );
  }

  return (
    <span className="skill-status-icon" aria-label="Not started">
      <Circle size={18} strokeWidth={1.6} color="var(--border-control)" />
    </span>
  );
}
