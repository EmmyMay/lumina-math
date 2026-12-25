import React from 'react';
import type { TierId } from '../../types/math';
import {
  ArrayExplainer,
  FractionSlicerExplainer,
  NumberLineExplainer,
} from './FoundationsExplainers';
import {
  BalanceExplainer,
  FunctionSlopeExplainer,
  QuadraticVertexExplainer,
} from './AlgebraExplainers';
import {
  GeometryExplainer,
  MatrixExplainer,
  TrigExplainer,
} from './GeometryTrigExplainers';
import {
  BayesExplainer,
  CalculusExplainer,
  LawOfLargeNumbersExplainer,
  RiemannAreaExplainer,
} from './CalculusProbExplainers';

export interface InteractiveExplainerProps {
  tierId: TierId;
  skillId?: string;
}

export const InteractiveExplainer: React.FC<InteractiveExplainerProps> = ({
  tierId,
  skillId,
}) => {
  // Route skill-specific micro-explainers first so every topic matches its intuition
  switch (skillId) {
    case 't0-fractions':
    case 't0-percentages':
    case 'tf-intro-fractions':
    case 'tf-fractions':
      return <FractionSlicerExplainer />;
    case 't2-quadratics':
      return <QuadraticVertexExplainer />;
    case 't6-integrals':
      return <RiemannAreaExplainer />;
    case 't7-expected-val':
    case 't7-distributions':
    case 't7-combinatorics':
      return <LawOfLargeNumbersExplainer />;
  }

  // Fallback by chapter tier
  switch (tierId) {
    case 'tier-foundations':
      return <ArrayExplainer />;
    case 'tier-0':
      return <NumberLineExplainer />;
    case 'tier-1':
      return <BalanceExplainer />;
    case 'tier-2':
      return <FunctionSlopeExplainer />;
    case 'tier-3':
      return <GeometryExplainer />;
    case 'tier-4':
      return <TrigExplainer />;
    case 'tier-5':
      return <MatrixExplainer />;
    case 'tier-6':
      return <CalculusExplainer />;
    case 'tier-7':
      return <BayesExplainer />;
  }
};
