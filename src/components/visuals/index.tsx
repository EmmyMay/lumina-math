import React from 'react';
import { CoordinateGraphVisual, VectorGridVisual } from './CoordinateGraphVisual';
import { RightTriangleVisual, UnitCircleVisual } from './GeometryVisual';
import { AreaModelVisual, BalanceScaleVisual, FractionGridVisual } from './GridFractionVisual';
import { LetterGridVisual } from './LetterGridVisual';
import { NumberLineVisual } from './NumberLineVisual';
import { BayesAreaVisual, BellCurveVisual } from './ProbabilityVisual';
import type { QuestionVisualProps } from './visualTheme';

export type { QuestionVisualProps } from './visualTheme';

export const QuestionVisual: React.FC<QuestionVisualProps> = ({
  visual,
  kind,
  disabled = false,
  value = '',
  correctAnswer,
  showSolution = false,
  onChangeValue,
}) => {
  switch (visual.type) {
    case 'number-line':
      return (
        <NumberLineVisual
          visual={visual}
          isInteractive={kind === 'plot-number-line'}
          disabled={disabled}
          value={value}
          correctAnswer={correctAnswer}
          showSolution={showSolution}
          onChangeValue={onChangeValue}
        />
      );
    case 'fraction-grid':
      return (
        <FractionGridVisual
          visual={visual}
          isInteractive={kind === 'shade-grid'}
          disabled={disabled}
          value={value}
          onChangeValue={onChangeValue}
        />
      );
    case 'area-model':
      return <AreaModelVisual visual={visual} />;
    case 'balance-scale':
      return <BalanceScaleVisual visual={visual} />;
    case 'coordinate-graph':
      return (
        <CoordinateGraphVisual
          visual={visual}
          isInteractive={kind === 'plot-point'}
          disabled={disabled}
          value={value}
          correctAnswer={correctAnswer}
          showSolution={showSolution}
          onChangeValue={onChangeValue}
        />
      );
    case 'right-triangle':
      return <RightTriangleVisual visual={visual} />;
    case 'unit-circle':
      return <UnitCircleVisual visual={visual} />;
    case 'vector-grid':
      return <VectorGridVisual visual={visual} />;
    case 'bell-curve':
      return <BellCurveVisual visual={visual} />;
    case 'letter-grid':
      return (
        <LetterGridVisual
          visual={visual}
          isInteractive={kind === 'plot-letter-grid'}
          disabled={disabled}
          value={value}
          correctAnswer={correctAnswer}
          showSolution={showSolution}
          onChangeValue={onChangeValue}
        />
      );
    case 'bayes-area':
      return <BayesAreaVisual visual={visual} />;
  }
};
