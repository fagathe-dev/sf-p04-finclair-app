// =============================================================================
// RG-05 — Rachat / renégociation de crédit immobilier
// -----------------------------------------------------------------------------
// IRA = min(6 mois d'intérêts au taux actuel sur le capital remboursé, 3 % du CRD),
// gain net = économie d'intérêts − (IRA + nouveaux frais), point mort en mois.
// =============================================================================

import { CalculatorInterface } from './CalculatorInterface';
import { monthlyPayment } from './finance';

export const IRA_MONTHS_OF_INTEREST = 6;
export const IRA_CAP_RATIO = 0.03;

export interface MortgageBuybackInput {
  remainingCapital: number;
  currentRatePct: number;
  remainingYears: number;
  newRatePct: number;
  fileFees: number;
  guaranteeFees: number;
  /** IRA négociées à zéro */
  iraWaived: boolean;
}

export interface MortgageBuybackOutput {
  ira: number;
  fees: number;
  totalCosts: number;
  currentPayment: number;
  newPayment: number;
  monthlySaving: number;
  /** Économie brute d'intérêts sur la durée restante */
  interestSaving: number;
  netGain: number;
  /** Nombre de mensualités d'économie pour amortir les coûts, null si aucune économie */
  breakEvenMonths: number | null;
  worthIt: boolean;
}

export class MortgageBuybackCalculator implements CalculatorInterface<MortgageBuybackInput, MortgageBuybackOutput> {
  calculate(input: MortgageBuybackInput): MortgageBuybackOutput {
    const capital = Math.max(0, input.remainingCapital);
    const months = Math.max(1, Math.round(input.remainingYears * 12));

    const sixMonthsInterest = (capital * Math.max(0, input.currentRatePct)) / 100 / 12 * IRA_MONTHS_OF_INTEREST;
    const ira = input.iraWaived ? 0 : Math.min(sixMonthsInterest, capital * IRA_CAP_RATIO);
    const fees = Math.max(0, input.fileFees) + Math.max(0, input.guaranteeFees);
    const totalCosts = ira + fees;

    const currentPayment = monthlyPayment(capital, Math.max(0, input.currentRatePct), months);
    const newPayment = monthlyPayment(capital, Math.max(0, input.newRatePct), months);
    const monthlySaving = currentPayment - newPayment;
    const interestSaving = monthlySaving * months;
    const netGain = interestSaving - totalCosts;

    return {
      ira,
      fees,
      totalCosts,
      currentPayment,
      newPayment,
      monthlySaving,
      interestSaving,
      netGain,
      breakEvenMonths: monthlySaving > 0 ? Math.ceil(totalCosts / monthlySaving) : null,
      worthIt: netGain > 0,
    };
  }
}
