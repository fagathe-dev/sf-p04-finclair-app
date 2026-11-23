// =============================================================================
// RG-08 — Crédit à la consommation
// -----------------------------------------------------------------------------
// Mensualité au taux mensuel équivalent du TAEG, coût total et contrôle face aux
// 3 tranches d'usure consommation (≤ 3 000 €, 3 000 à 6 000 €, > 6 000 €).
// =============================================================================

import { CalculatorInterface, ConsumerUsuryThresholds } from './CalculatorInterface';
import { annuityFactorFromMonthlyRate, equivalentMonthlyRate } from './finance';

export type ConsumerTranche = 'upTo3000' | 'from3000To6000' | 'over6000';

export const consumerTranche = (amount: number): ConsumerTranche =>
  amount <= 3000 ? 'upTo3000' : amount <= 6000 ? 'from3000To6000' : 'over6000';

export interface ConsumerCreditInput {
  amount: number;
  durationMonths: number;
  /** TAEG annoncé (%) */
  taegPct: number;
  /** Assurance facultative mensuelle (€), hors TAEG */
  insuranceMonthly: number;
  usury?: ConsumerUsuryThresholds;
}

export interface ConsumerCreditOutput {
  monthlyPayment: number;
  totalMonthly: number;
  totalInterest: number;
  totalInsurance: number;
  totalCost: number;
  totalRepaid: number;
  tranche: ConsumerTranche;
  usuryThreshold: number | null;
  usuryExceeded: boolean;
}

export class ConsumerCreditCalculator implements CalculatorInterface<ConsumerCreditInput, ConsumerCreditOutput> {
  calculate(input: ConsumerCreditInput): ConsumerCreditOutput {
    const amount = Math.max(0, input.amount);
    const months = Math.max(1, Math.round(input.durationMonths));
    const rate = equivalentMonthlyRate(Math.max(0, input.taegPct));
    const monthlyPayment = amount * annuityFactorFromMonthlyRate(rate, months);
    const insurance = Math.max(0, input.insuranceMonthly);
    const totalInterest = monthlyPayment * months - amount;
    const totalInsurance = insurance * months;
    const tranche = consumerTranche(amount);
    const usuryThreshold = input.usury?.[tranche] ?? null;

    return {
      monthlyPayment,
      totalMonthly: monthlyPayment + insurance,
      totalInterest,
      totalInsurance,
      totalCost: totalInterest + totalInsurance,
      totalRepaid: amount + totalInterest + totalInsurance,
      tranche,
      usuryThreshold,
      usuryExceeded: usuryThreshold !== null && input.taegPct > usuryThreshold,
    };
  }
}
