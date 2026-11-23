// =============================================================================
// RG-06 — Prêt relais
// -----------------------------------------------------------------------------
// Avance = 60 % à 80 % de la valeur estimée du bien, diminuée du capital restant
// dû ; intérêts intercalaires payés chaque mois pendant 12 à 24 mois, capital
// remboursé à la vente ; contrôle du seuil de l'usure des prêts relais.
// =============================================================================

import { CalculatorInterface } from './CalculatorInterface';
import { clamp } from './finance';

export const BRIDGE_QUOTA_MIN = 60;
export const BRIDGE_QUOTA_MAX = 80;
export const BRIDGE_DURATION_MIN = 12;
export const BRIDGE_DURATION_MAX = 24;

export interface BridgeLoanInput {
  propertyValue: number;
  quotaPct: number;
  durationMonths: number;
  ratePct: number;
  outstandingLoan: number;
  usuryThreshold?: number | null;
}

export interface BridgeLoanOutput {
  quotaPct: number;
  durationMonths: number;
  grossAdvance: number;
  advance: number;
  monthlyInterest: number;
  totalInterest: number;
  usuryThreshold: number | null;
  usuryExceeded: boolean;
}

export class BridgeLoanCalculator implements CalculatorInterface<BridgeLoanInput, BridgeLoanOutput> {
  calculate(input: BridgeLoanInput): BridgeLoanOutput {
    const quotaPct = clamp(input.quotaPct, BRIDGE_QUOTA_MIN, BRIDGE_QUOTA_MAX);
    const durationMonths = clamp(Math.round(input.durationMonths), BRIDGE_DURATION_MIN, BRIDGE_DURATION_MAX);
    const grossAdvance = (Math.max(0, input.propertyValue) * quotaPct) / 100;
    const advance = Math.max(0, grossAdvance - Math.max(0, input.outstandingLoan));
    const monthlyInterest = (advance * Math.max(0, input.ratePct)) / 100 / 12;
    const usuryThreshold = input.usuryThreshold ?? null;

    return {
      quotaPct,
      durationMonths,
      grossAdvance,
      advance,
      monthlyInterest,
      totalInterest: monthlyInterest * durationMonths,
      usuryThreshold,
      usuryExceeded: usuryThreshold !== null && input.ratePct > usuryThreshold,
    };
  }
}
