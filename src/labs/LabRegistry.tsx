import React, { useEffect, useState } from 'react';
import { Cube, Square } from '@phosphor-icons/react';
import type { LabId, LabProps } from '../types/math';
import { AlgebraFieldLab } from './AlgebraFieldLab';
import { ArithmeticStudioLab } from './ArithmeticStudioLab';
import { BalanceScaleLab } from './BalanceScaleLab';
import { CalculusZoomLab } from './CalculusZoomLab';
import { GeometrySdfLab } from './GeometrySdfLab';
import { LinearWarpLab } from './LinearWarpLab';
import { NumberSenseLab } from './NumberSenseLab';
import { ProbabilityLab } from './ProbabilityLab';
import { TrigWaveLab } from './TrigWaveLab';
import { CalculusSurface3D } from './three/CalculusSurface3D';
import { GeometrySolids3D } from './three/GeometrySolids3D';
import { LinearWarp3D } from './three/LinearWarp3D';
import { Probability3D } from './three/Probability3D';
import { TrigHelix3D } from './three/TrigHelix3D';
import { LAB_GUIDES } from './labGuideData';

export type LabDimension = '2d' | '3d';

export interface MathLabRendererProps extends LabProps {
  labId: LabId;
  /** Externally controlled dimension; if omitted, LabRegistry manages its own toggle when 3D is supported. */
  dimension?: LabDimension;
  onDimensionChange?: (dim: LabDimension) => void;
  /** Default dimension when uncontrolled (defaults to '2d' in Lesson Explore so skill presets match, or '3d' when requested). */
  defaultDimension?: LabDimension;
  /** Show an inline 2D / 3D switcher bar when uncontrolled. */
  showDimensionToggle?: boolean;
  /** Optional preset id pushed from the Labs Guided Walkthrough inspector or AI Agent. */
  externalPresetId?: string;
  /** Optional 3D camera preset id pushed from the AI Agent. */
  externalCameraPreset?: string;
  /** Monotonic trigger allowing re-applying the same external preset id. */
  externalPresetSeq?: number;
}

export const MathLabRenderer: React.FC<MathLabRendererProps> = ({
  labId,
  preset,
  skillId,
  onMilestone,
  dimension,
  onDimensionChange,
  defaultDimension,
  showDimensionToggle = true,
  externalPresetId,
  externalCameraPreset,
  externalPresetSeq,
}) => {
  const guide = LAB_GUIDES[labId];
  const has3D = guide?.has3D ?? false;

  const [internalDim, setInternalDim] = useState<LabDimension>(
    defaultDimension ?? (has3D && !skillId ? '3d' : '2d')
  );

  // Reset internal dimension sensibly when labId changes
  useEffect(() => {
    if (dimension !== undefined) return;
    setInternalDim(defaultDimension ?? (has3D && !skillId ? '3d' : '2d'));
  }, [labId, has3D, skillId, defaultDimension, dimension]);

  const activeDim: LabDimension = !has3D ? '2d' : (dimension ?? internalDim);

  const setDim = (next: LabDimension) => {
    if (onDimensionChange) {
      onDimensionChange(next);
    } else {
      setInternalDim(next);
    }
  };

  const renderLab = () => {
    if (activeDim === '3d') {
      switch (labId) {
        case 'geometry-sdf':
          return (
            <GeometrySolids3D
              preset={preset}
              skillId={skillId}
              onMilestone={onMilestone}
              externalPresetId={externalPresetId}
              externalCameraPreset={externalCameraPreset}
              externalPresetSeq={externalPresetSeq}
            />
          );
        case 'trig-wave':
          return (
            <TrigHelix3D
              preset={preset}
              skillId={skillId}
              onMilestone={onMilestone}
              externalPresetId={externalPresetId}
              externalCameraPreset={externalCameraPreset}
              externalPresetSeq={externalPresetSeq}
            />
          );
        case 'linear-warp':
          return (
            <LinearWarp3D
              preset={preset}
              skillId={skillId}
              onMilestone={onMilestone}
              externalPresetId={externalPresetId}
              externalCameraPreset={externalCameraPreset}
              externalPresetSeq={externalPresetSeq}
            />
          );
        case 'calculus-zoom':
          return (
            <CalculusSurface3D
              preset={preset}
              skillId={skillId}
              onMilestone={onMilestone}
              externalPresetId={externalPresetId}
              externalCameraPreset={externalCameraPreset}
              externalPresetSeq={externalPresetSeq}
            />
          );
        case 'probability-lab':
          return (
            <Probability3D
              preset={preset}
              skillId={skillId}
              onMilestone={onMilestone}
              externalPresetId={externalPresetId}
              externalCameraPreset={externalCameraPreset}
              externalPresetSeq={externalPresetSeq}
            />
          );
      }
    }

    switch (labId) {
      case 'arithmetic-studio':
        return <ArithmeticStudioLab preset={preset} skillId={skillId} onMilestone={onMilestone} />;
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

  return (
    <div className="lab-renderer-root">
      {has3D && showDimensionToggle && dimension === undefined && (
        <div className="lab-dim-bar">
          <span className="type-footnote" style={{ color: 'var(--text-tertiary)' }}>
            {activeDim === '3d' ? 'Interactive 3D Three.js Studio' : 'Precision 2D WebGL2 Plane'}
          </span>
          <div className="dim-switch" role="group" aria-label="Switch between 2D and 3D view">
            <button
              type="button"
              className={`dim-switch-btn ${activeDim === '2d' ? 'active' : ''}`}
              onClick={() => setDim('2d')}
            >
              <Square size={13} weight={activeDim === '2d' ? 'fill' : 'duotone'} />
              2D Plane
            </button>
            <button
              type="button"
              className={`dim-switch-btn ${activeDim === '3d' ? 'active' : ''}`}
              onClick={() => setDim('3d')}
            >
              <Cube size={13} weight={activeDim === '3d' ? 'fill' : 'duotone'} />
              3D Studio
            </button>
          </div>
        </div>
      )}

      {renderLab()}
    </div>
  );
};
