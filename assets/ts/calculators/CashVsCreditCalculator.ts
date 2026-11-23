// =============================================================================
// RG-09 — Arbitrage : payer comptant ou à crédit
// -----------------------------------------------------------------------------
// Compare le coût total des intérêts du crédit au manque à gagner d'un retrait
// équivalent sur l'épargne (intérêts composés nets perdus). Bilan net : si l'on
// garde l'épargne placée et qu'on y prélève chaque mensualité, solde final
// B = P(1+m)^n − M × ((1+m)^n − 1) / m ; B > 0 : le crédit est plus avantageux.
// =============================================================================

import { CalculatorInterface } from './CalculatorInterface';
import { annuityFactorFromMonthlyRate, equivalentMonthlyRate, futureValue, futureValueOfAnnuity } from './finance';

export interface CashVsCreditInput {
  price: number;
  durationMonths: number;
  /** TAEG du crédit (%) */
  creditRatePct: number;
  /** Rendement annuel net de l'épargne (%) */
  savingsRatePct: number;
}

export interface CashVsCreditOutput {
  monthlyPayment: number;
  creditInterest: number;
  /** Intérêts que la somme aurait rapportés si elle était restée placée (spec RG-09) */
  lostSavingsInterest: number;
  /** Solde final de l'épargne conservée après paiement de toutes les mensualités */
  netAdvantageOfCredit: number;
  bestOption: 'credit' | 'cash';
}

export class CashVsCreditCalculator implements CalculatorInterface<CashVsCreditInput, CashVsCreditOutput> {
  calculate(input: CashVsCreditInput): CashVsCreditOutput {
    const price = Math.max(0, input.price);
    const months = Math.max(1, Math.round(input.durationMonths));
    const creditRate = equivalentMonthlyRate(Math.max(0, input.creditRatePct));
    const savingsRate = equivalentMonthlyRate(Math.max(0, input.savingsRatePct));

    const monthlyPayment = price * annuityFactorFromMonthlyRate(creditRate, months);
    const creditInterest = monthlyPayment * months - price;
    const lostSavingsInterest = futureValue(price, savingsRate, months) - price;
    const netAdvantageOfCredit = futureValue(price, savingsRate, months) - futureValueOfAnnuity(monthlyPayment, savingsRate, months);

    return {
      monthlyPayment,
      creditInterest,
      lostSavingsInterest,
      netAdvantageOfCredit,
      bestOption: netAdvantageOfCredit > 0 ? 'credit' : 'cash',
    };
  }
}
