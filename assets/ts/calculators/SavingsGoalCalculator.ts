// =============================================================================
// Objectif d'épargne : effort mensuel pour atteindre un montant à une date donnée
// -----------------------------------------------------------------------------
// Versement V tel que : épargne × (1+m)^n + V × ((1+m)^n − 1) / m = objectif
// avec m le taux mensuel équivalent au rendement annuel net.
// =============================================================================

import { CalculatorInterface } from './CalculatorInterface';
import { equivalentMonthlyRate, futureValue, futureValueOfAnnuity } from './finance';

export interface SavingsGoalInput {
  target: number;
  years: number;
  initial: number;
  /** Rendement annuel net (%) */
  ratePct: number;
}

export interface SavingsGoalOutput {
  months: number;
  monthlyEffort: number;
  /** Valeur acquise de l'épargne déjà disponible à l'échéance */
  initialGrowth: number;
  totalDeposits: number;
  interest: number;
  alreadyReached: boolean;
  /** Capital en fin d'année 0 … n avec l'effort calculé */
  trajectory: number[];
}

export class SavingsGoalCalculator implements CalculatorInterface<SavingsGoalInput, SavingsGoalOutput> {
  calculate(input: SavingsGoalInput): SavingsGoalOutput {
    const years = Math.max(1, Math.round(input.years));
    const months = years * 12;
    const rate = equivalentMonthlyRate(Math.max(0, input.ratePct));
    const initial = Math.max(0, input.initial);
    const target = Math.max(0, input.target);

    const initialGrowth = futureValue(initial, rate, months);
    const missing = target - initialGrowth;
    const unitAnnuity = futureValueOfAnnuity(1, rate, months);
    const monthlyEffort = missing > 0 ? missing / unitAnnuity : 0;

    const trajectory = Array.from({ length: years + 1 }, (_, year) =>
      futureValue(initial, rate, year * 12) + futureValueOfAnnuity(monthlyEffort, rate, year * 12),
    );
    const totalDeposits = initial + monthlyEffort * months;

    return {
      months,
      monthlyEffort,
      initialGrowth,
      totalDeposits,
      interest: Math.max(target, initialGrowth) - totalDeposits,
      alreadyReached: missing <= 0,
      trajectory,
    };
  }
}
