import React from 'react';
import type { LabId, LabProps } from '../types/math';
import { AlgebraFieldLab } from './AlgebraFieldLab';
import { BalanceScaleLab } from './BalanceScaleLab';
import { CalculusZoomLab } from './CalculusZoomLab';
import { GeometrySdfLab } from './GeometrySdfLab';
import { LinearWarpLab } from './LinearWarpLab';
import { NumberSenseLab } from './NumberSenseLab';
import { ProbabilityLab } from './ProbabilityLab';
import { TrigWaveLab } from './TrigWaveLab';

export const MathLabRenderer: React.FC<{ labId: LabId } & LabProps> = ({
  labId,
  preset,
  skillId,
  onMilestone,
}) => {
  switch (labId) {
    case 'number-sense':
      return <NumberSenseLab preset={preset} skillId={skillId} onMilestone={onMilestone} />;
    case 'balance-scale':
      return <BalanceScaleLab preset={preset} skillId={skillId} onMilestone={onMilestone} />;
    case 'algebra-field':
      return <AlgebraFieldLab preset={preset} skillId={skillId} onMilestone={onMilestone} />;
    case 'geometry-sdf':
      return <GeometrySdfLab preset={preset} skillId={skillId} onMilestone={onMilestone} />;
    case 'trig-wave':
      return <TrigWaveLab preset={preset} skillId={skillId} onMilestone={onMilestone} />;
    case 'linear-warp':
      return <LinearWarpLab preset={preset} skillId={skillId} onMilestone={onMilestone} />;
    case 'calculus-zoom':
      return <CalculusZoomLab preset={preset} skillId={skillId} onMilestone={onMilestone} />;
    case 'probability-lab':
      return <ProbabilityLab preset={preset} skillId={skillId} onMilestone={onMilestone} />;
  }
};
