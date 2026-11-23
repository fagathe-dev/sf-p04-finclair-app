// =============================================================================
// RG-02 — Capacité d'emprunt (norme HCSF)
// -----------------------------------------------------------------------------
// Taux d'endettement plafonné à 35 % (assurance incluse), loyers retenus à 70 %,
// calcul simultané sur 15, 20 et 25 ans (27 ans en VEFA ou ancien avec ≥ 10 % de
// travaux), budget net vendeur après frais de notaire et contrôle de l'usure.
// =============================================================================

import {
  CalculatorInterface,
  MortgageUsuryThresholds,
  fixedMortgageUsuryThreshold,
} from './CalculatorInterface';
import { annuityFactor } from './finance';

export const HCSF_MAX_DEBT_RATIO = 0.35;
export const RENTAL_INCOME_WEIGHT = 0.7;
export const STANDARD_DURATIONS = [15, 20, 25] as const;
export const EXTENDED_DURATION = 27;
/** Frais de notaire forfaitaires retenus pour le budget (bornes hautes, prudentes) */
export const NOTARY_RATE: Record<PropertyType, number> = { old: 0.08, new: 0.025 };
/** Frais de dossier et de garantie forfaitaires déduits du budget */
export const FIXED_LOAN_FEES = 1500;
/** Seuils indicatifs de reste à vivre (€/mois) */
export const LIVING_BALANCE_COMFORT = 1200;
export const LIVING_BALANCE_BALANCED = 800;

export type PropertyType = 'old' | 'new';
export type Comfort = 'comfortable' | 'balanced' | 'tight';

export interface BorrowingCapacityInput {
  /** Revenus nets mensuels du foyer (€) */
  income: number;
  /** Loyers bruts mensuels perçus (€), retenus à 70 % */
  rentalIncome: number;
  /** Mensualités de crédits en cours (€) */
  charges: number;
  /** Taux nominal annuel (%) */
  ratePct: number;
  /** Taux d'assurance annuel sur le capital initial (%) */
  insuranceRatePct: number;
  /** Apport personnel (€) */
  contribution: number;
  propertyType: PropertyType;
  /** Durée portée à 27 ans (VEFA, ancien avec ≥ 10 % de travaux) */
  extended: boolean;
  usury?: MortgageUsuryThresholds;
}

export interface DurationResult {
  years: number;
  capital: number;
  monthlyLoan: number;
  monthlyInsurance: number;
  totalInterest: number;
  totalInsurance: number;
  totalCost: number;
  propertyBudget: number;
  /** Seuil de l'usure de la tranche de durée (null si inconnu) */
  usuryThreshold: number | null;
  /** Approximation : taux nominal + taux d'assurance comparé au seuil */
  usuryExceeded: boolean;
}

export interface BorrowingCapacityOutput {
  weightedIncome: number;
  maxMonthlyPayment: number;
  livingBalance: number;
  debtRatio: number;
  comfort: Comfort;
  durations: DurationResult[];
}

export class BorrowingCapacityCalculator
  implements CalculatorInterface<BorrowingCapacityInput, BorrowingCapacityOutput>
{
  calculate(input: BorrowingCapacityInput): BorrowingCapacityOutput {
    const weightedIncome = Math.max(0, input.income) + Math.max(0, input.rentalIncome) * RENTAL_INCOME_WEIGHT;
    const charges = Math.max(0, input.charges);
    const maxMonthlyPayment = Math.max(0, weightedIncome * HCSF_MAX_DEBT_RATIO - charges);
    const livingBalance = Math.max(0, weightedIncome - charges - maxMonthlyPayment);
    const debtRatio = weightedIncome > 0 ? (charges + maxMonthlyPayment) / weightedIncome : 0;

    const durations: number[] = [...STANDARD_DURATIONS];
    if (input.extended) durations.push(EXTENDED_DURATION);

    return {
      weightedIncome,
      maxMonthlyPayment,
      livingBalance,
      debtRatio,
      comfort:
        livingBalance >= LIVING_BALANCE_COMFORT ? 'comfortable' : livingBalance >= LIVING_BALANCE_BALANCED ? 'balanced' : 'tight',
      durations: durations.map((years) => this.forDuration(input, maxMonthlyPayment, years)),
    };
  }

  private forDuration(input: BorrowingCapacityInput, maxMonthlyPayment: number, years: number): DurationResult {
    const months = years * 12;
    const insuranceMonthlyRate = Math.max(0, input.insuranceRatePct) / 100 / 12;
    const factor = annuityFactor(Math.max(0, input.ratePct), months);
    const usuryThreshold = input.usury ? fixedMortgageUsuryThreshold(input.usury, years) : null;
    const usuryExceeded = usuryThreshold !== null && input.ratePct + input.insuranceRatePct > usuryThreshold;

    // Mensualité totale = C × (facteur d'annuité + taux d'assurance mensuel) ≤ mensualité HCSF
    const capital = maxMonthlyPayment > 0 ? maxMonthlyPayment / (factor + insuranceMonthlyRate) : 0;
    const monthlyLoan = capital * factor;
    const monthlyInsurance = capital * insuranceMonthlyRate;
    const totalInterest = Math.max(0, monthlyLoan * months - capital);
    const totalInsurance = monthlyInsurance * months;
    const contribution = Math.max(0, input.contribution);
    const fees = capital > 0 ? FIXED_LOAN_FEES : 0;

    return {
      years,
      capital,
      monthlyLoan,
      monthlyInsurance,
      totalInterest,
      totalInsurance,
      totalCost: totalInterest + totalInsurance,
      propertyBudget: Math.max(0, (capital + contribution - fees) / (1 + NOTARY_RATE[input.propertyType])),
      usuryThreshold,
      usuryExceeded,
    };
  }
}
