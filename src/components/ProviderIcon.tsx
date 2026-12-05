import React from 'react';
import antigravityPng from '../assets/providers/antigravity.png';
import claudeCodePng from '../assets/providers/claude-code.png';
import codexPng from '../assets/providers/codex.png';
import type { AgentSoulId } from '../utils/tutorClient';

const PROVIDER_META: Record<AgentSoulId, { src: string; label: string }> = {
  antigravity: { src: antigravityPng, label: 'Antigravity' },
  claude: { src: claudeCodePng, label: 'Claude Code' },
  codex: { src: codexPng, label: 'Codex' },
};

interface ProviderIconProps {
  soul: AgentSoulId;
  size?: number;
  className?: string;
}

export const ProviderIcon: React.FC<ProviderIconProps> = ({
  soul,
  size = 18,
  className,
}) => {
  const meta = PROVIDER_META[soul];
  return (
    <span
      className={`provider-icon-badge provider-icon-badge--${soul} ${className ?? ''}`}
      style={{ width: size + 4, height: size + 4 }}
      aria-hidden="true"
    >
      <img
        src={meta.src}
        alt={meta.label}
        width={size}
        height={size}
        draggable={false}
      />
    </span>
  );
};
