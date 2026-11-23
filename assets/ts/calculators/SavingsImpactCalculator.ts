// =============================================================================
// Économies au quotidien : ce que rapporte une baisse de dépenses mensuelles
// -----------------------------------------------------------------------------
// Pour 1, 3, 5 et 10 ans : montant cumulé laissé sur le compte courant (0 %)
// comparé au même effort versé chaque mois sur un livret réglementé (règle des
// quinzaines, capitalisation au 31/12, plafond du Livret A).
// =============================================================================

import { CalculatorInterface } from './CalculatorInterface';
import { LivretFortnightCalculator } from './LivretFortnightCalculator';

export const IMPACT_HORIZONS = [1, 3, 5, 10] as const;

export interface SavingsImpactInput {
  /** Économie mensuelle totale (€) */
  monthlySaving: number;
  /** Taux du livret (%) */
  ratePct: number;
  startDate: Date;
}

export interface SavingsImpactHorizon {
  years: number;
  /** Cumul laissé sur le compte courant, non rémunéré */
  onCurrentAccount: number;
  /** Solde du livret alimenté chaque mois */
  onSavingsAccount: number;
  /** Intérêts gagnés grâce au livret */
  interest: number;
}

export interface SavingsImpactOutput {
  monthlySaving: number;
  annualSaving: number;
  horizons: SavingsImpactHorizon[];
}

export class SavingsImpactCalculator implements CalculatorInterface<SavingsImpactInput, SavingsImpactOutput> {
  calculate(input: SavingsImpactInput): SavingsImpactOutput {
    const monthly = Math.max(0, input.monthlySaving);
    const livret = new LivretFortnightCalculator();

    return {
      monthlySaving: monthly,
      annualSaving: monthly * 12,
      horizons: IMPACT_HORIZONS.map((years) => {
        // Versements à la fin de chaque mois : le premier intervient un mois après le départ
        const projection = livret.calculate({
          product: 'livret_a',
          ratePct: input.ratePct,
          initial: 0,
          monthly,
          horizonMonths: years * 12,
          startDate: input.startDate,
        });
        const onCurrentAccount = monthly * 12 * years;

        return {
          years,
          onCurrentAccount,
          onSavingsAccount: projection.finalBalance,
          interest: projection.finalBalance - projection.deposited,
        };
      }),
    };
  }
}
