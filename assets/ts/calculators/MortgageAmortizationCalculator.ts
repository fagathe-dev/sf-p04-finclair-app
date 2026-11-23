// =============================================================================
// RG-03 — Mensualité et tableau d'amortissement (annuités constantes)
// =============================================================================

import { CalculatorInterface } from './CalculatorInterface';
import { ScheduleRow, YearSummary, amortizationSchedule, summarizeByYear } from './finance';

export interface MortgageAmortizationInput {
  amount: number;
  durationYears: number;
  /** Taux nominal annuel (%) */
  ratePct: number;
  /** Taux d'assurance annuel sur le capital initial (%) */
  insuranceRatePct: number;
}

export interface MortgageAmortizationOutput {
  months: number;
  /** Mensualité hors assurance */
  monthlyPayment: number;
  monthlyInsurance: number;
  totalMonthly: number;
  totalInterest: number;
  totalInsurance: number;
  totalCost: number;
  schedule: ScheduleRow[];
  years: YearSummary[];
}

export class MortgageAmortizationCalculator
  implements CalculatorInterface<MortgageAmortizationInput, MortgageAmortizationOutput>
{
  calculate(input: MortgageAmortizationInput): MortgageAmortizationOutput {
    const amount = Math.max(0, input.amount);
    const months = Math.max(1, Math.round(input.durationYears * 12));
    const monthlyInsurance = (amount * Math.max(0, input.insuranceRatePct)) / 100 / 12;
    const schedule = amortizationSchedule(amount, Math.max(0, input.ratePct), months, monthlyInsurance);
    const monthlyPayment = schedule[0]?.payment ?? 0;
    const totalInterest = schedule.reduce((sum, row) => sum + row.interest, 0);
    const totalInsurance = monthlyInsurance * months;

    return {
      months,
      monthlyPayment,
      monthlyInsurance,
      totalMonthly: monthlyPayment + monthlyInsurance,
      totalInterest,
      totalInsurance,
      totalCost: totalInterest + totalInsurance,
      schedule,
      years: summarizeByYear(schedule),
    };
  }
}
