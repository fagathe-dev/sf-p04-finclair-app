// =============================================================================
// RG-04 — TAEG et contrôle du taux d'usure
// -----------------------------------------------------------------------------
// TAEG actuariel : taux annuel i tel que la somme mise à disposition (capital moins
// frais de dossier et de garantie) égale la valeur actualisée des échéances
// (mensualité + assurance) au taux mensuel équivalent (1 + i)^(1/12) − 1.
// Résolution numérique Newton-Raphson avec repli par dichotomie.
// =============================================================================

import { CalculatorInterface, MortgageUsuryThresholds, fixedMortgageUsuryThreshold } from './CalculatorInterface';
import { monthlyPayment, solveMonotonic } from './finance';

export type LoanRateType = 'fixed' | 'variable';

export interface TaegUsuryInput {
  amount: number;
  durationYears: number;
  ratePct: number;
  insuranceRatePct: number;
  fileFees: number;
  guaranteeFees: number;
  loanType: LoanRateType;
  usury?: MortgageUsuryThresholds;
}

export interface TaegUsuryOutput {
  /** TAEG en %, null si non calculable (frais ≥ capital) */
  taegPct: number | null;
  monthlyPayment: number;
  monthlyInsurance: number;
  totalInterest: number;
  totalInsurance: number;
  totalFees: number;
  totalCost: number;
  usuryThreshold: number | null;
  usuryExceeded: boolean;
  /** Marge sous le seuil (points de %), négative si dépassement */
  usuryMargin: number | null;
}

/** Valeur actualisée d'échéances constantes au taux mensuel x */
const presentValue = (payment: number, rate: number, months: number): number =>
  rate === 0 ? payment * months : (payment * (1 - Math.pow(1 + rate, -months))) / rate;

export class TaegUsuryCalculator implements CalculatorInterface<TaegUsuryInput, TaegUsuryOutput> {
  calculate(input: TaegUsuryInput): TaegUsuryOutput {
    const amount = Math.max(0, input.amount);
    const months = Math.max(1, Math.round(input.durationYears * 12));
    const payment = monthlyPayment(amount, Math.max(0, input.ratePct), months);
    const insurance = (amount * Math.max(0, input.insuranceRatePct)) / 100 / 12;
    const totalFees = Math.max(0, input.fileFees) + Math.max(0, input.guaranteeFees);
    const netAmount = amount - totalFees;
    const installment = payment + insurance;

    let taegPct: number | null = null;
    if (netAmount > 0 && amount > 0) {
      const monthly = solveMonotonic((x) => presentValue(installment, x, months) - netAmount, 0, 1);
      taegPct = monthly === null ? null : (Math.pow(1 + monthly, 12) - 1) * 100;
    }

    const usuryThreshold = !input.usury
      ? null
      : input.loanType === 'variable'
        ? (input.usury.variable ?? null)
        : fixedMortgageUsuryThreshold(input.usury, input.durationYears);

    const totalInterest = payment * months - amount;
    const totalInsurance = insurance * months;

    return {
      taegPct,
      monthlyPayment: payment,
      monthlyInsurance: insurance,
      totalInterest,
      totalInsurance,
      totalFees,
      totalCost: totalInterest + totalInsurance + totalFees,
      usuryThreshold,
      usuryExceeded: taegPct !== null && usuryThreshold !== null && taegPct > usuryThreshold,
      usuryMargin: taegPct !== null && usuryThreshold !== null ? usuryThreshold - taegPct : null,
    };
  }
}
