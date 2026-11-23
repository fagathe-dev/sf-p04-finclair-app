// =============================================================================
// RG-07 — Frais de notaire et apport
// -----------------------------------------------------------------------------
// Estimation forfaitaire : 7,5 % à 8 % dans l'ancien, 2,5 % à 3 % dans le neuf.
// Budget net vendeur accessible = (apport + emprunt) / (1 + taux de frais haut).
// =============================================================================

import { CalculatorInterface } from './CalculatorInterface';
import type { PropertyType } from './BorrowingCapacityCalculator';

export const NOTARY_RATE_RANGE: Record<PropertyType, { low: number; high: number }> = {
  old: { low: 0.075, high: 0.08 },
  new: { low: 0.025, high: 0.03 },
};

export interface NotaryFeesInput {
  price: number;
  propertyType: PropertyType;
  contribution: number;
  /** Capacité d'emprunt (0 : budget net vendeur non calculé) */
  loanAmount: number;
}

export interface NotaryFeesOutput {
  feesLow: number;
  feesHigh: number;
  feesAverage: number;
  totalCostHigh: number;
  /** Apport minimal conseillé : couvrir les frais (les banques financent rarement les frais) */
  minimumContribution: number;
  contributionCoversFees: boolean;
  /** Montant à emprunter si l'apport couvre d'abord les frais */
  loanNeeded: number;
  /** Budget d'achat net vendeur accessible avec apport + emprunt, null si aucun emprunt saisi */
  accessibleBudget: number | null;
}

export class NotaryFeesCalculator implements CalculatorInterface<NotaryFeesInput, NotaryFeesOutput> {
  calculate(input: NotaryFeesInput): NotaryFeesOutput {
    const price = Math.max(0, input.price);
    const contribution = Math.max(0, input.contribution);
    const range = NOTARY_RATE_RANGE[input.propertyType];
    const feesLow = price * range.low;
    const feesHigh = price * range.high;

    return {
      feesLow,
      feesHigh,
      feesAverage: (feesLow + feesHigh) / 2,
      totalCostHigh: price + feesHigh,
      minimumContribution: feesHigh,
      contributionCoversFees: contribution >= feesHigh,
      loanNeeded: Math.max(0, price + feesHigh - contribution),
      accessibleBudget: input.loanAmount > 0 ? (contribution + input.loanAmount) / (1 + range.high) : null,
    };
  }
}
