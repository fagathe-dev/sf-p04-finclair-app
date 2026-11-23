// =============================================================================
// PEL & CEL — rendement brut contre rendement net (PFU de 30 %)
// -----------------------------------------------------------------------------
// - PFU de 30 % (12,8 % d'impôt sur le revenu + 17,2 % de prélèvements sociaux)
//   appliqué aux intérêts des PEL et CEL ouverts depuis 2018.
// - Le taux affiché par la banque est BRUT : taux net = taux brut × (1 − 30 %).
// - PEL : intérêts calculés au jour le jour, capitalisés au 31 décembre ;
//   versements minimaux de 45 €/mois (540 €/an), premier versement de 225 €.
// - CEL : intérêts calculés par quinzaine (moteur des livrets), capitalisés au 31/12.
// =============================================================================

import { CalculatorInterface } from './CalculatorInterface';
import {
  LivretFortnightCalculator,
  PFU_RATE,
  SAVINGS_PRODUCTS,
  SavingsFortnightOutput,
  SavingsPoint,
  SavingsYear,
} from './LivretFortnightCalculator';

export const PEL_MIN_MONTHLY = 45;
export const PEL_MIN_INITIAL = 225;

export type PelCelProduct = 'pel' | 'cel';

export interface PelCelInput {
  product: PelCelProduct;
  /** Taux annuel brut (%) */
  ratePct: number;
  initial: number;
  monthly: number;
  horizonMonths: number;
  startDate: Date;
  /** Taux du PFU (0,30 par défaut) */
  pfuRate?: number;
}

export interface PelCelOutput extends SavingsFortnightOutput {
  grossRatePct: number;
  netRatePct: number;
  /** Mode de calcul des intérêts */
  method: 'daily' | 'fortnight';
  /** Avertissements réglementaires (versements minimaux du PEL) */
  warnings: string[];
}


const addMonths = (date: Date, months: number): Date => {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(date.getDate(), lastDay));
  return target;
};

const dayKey = (date: Date): string => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
const daysInYear = (year: number): number => ((year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365);

export class PelCelCalculator implements CalculatorInterface<PelCelInput, PelCelOutput> {
  calculate(input: PelCelInput): PelCelOutput {
    const pfu = input.pfuRate ?? PFU_RATE;
    const grossRatePct = Math.max(0, input.ratePct);
    const netRatePct = grossRatePct * (1 - pfu);

    if (input.product === 'cel') {
      const fortnight = new LivretFortnightCalculator().calculate({ ...input, product: 'cel' });
      return { ...fortnight, grossRatePct, netRatePct, method: 'fortnight', warnings: [] };
    }

    const warnings: string[] = [];
    if (input.initial < PEL_MIN_INITIAL) {
      warnings.push(`Le premier versement sur un PEL doit être d'au moins ${PEL_MIN_INITIAL} €.`);
    }
    if (input.monthly < PEL_MIN_MONTHLY) {
      warnings.push(`Versement mensuel inférieur au minimum légal de ${PEL_MIN_MONTHLY} €/mois (540 €/an) : le PEL pourrait être clôturé.`);
    }

    return { ...this.daily(input, grossRatePct, pfu), grossRatePct, netRatePct, method: 'daily', warnings };
  }

  /**
   * PEL : intérêts au jour le jour sur le solde de la veille, capitalisés (nets de PFU) au 31/12.
   */
  private daily(input: PelCelInput, ratePct: number, pfu: number): SavingsFortnightOutput {
    const rules = SAVINGS_PRODUCTS.pel;
    const rate = ratePct / 100;
    const horizon = Math.max(1, Math.round(input.horizonMonths));
    const start = new Date(input.startDate.getFullYear(), input.startDate.getMonth(), input.startDate.getDate());
    const end = addMonths(start, horizon);

    const deposits = new Map<string, { amount: number; month: number }>();
    deposits.set(dayKey(start), { amount: Math.max(0, input.initial), month: 0 });
    const monthEnds = new Map<string, number>();
    for (let k = 1; k <= horizon; k++) {
      const date = addMonths(start, k);
      monthEnds.set(dayKey(date), k);
      if (input.monthly > 0) deposits.set(dayKey(date), { amount: input.monthly, month: k });
    }

    let deposited = 0;
    let capitalized = 0;
    let accrued = 0;
    let interestGross = 0;
    let taxes = 0;
    let blocked = 0;
    let ceilingReachedMonth: number | null = null;
    const points: SavingsPoint[] = [];
    const years = new Map<number, SavingsYear>();
    const yearOf = (year: number): SavingsYear => {
      if (!years.has(year)) years.set(year, { year, deposited: 0, interestNet: 0, balance: 0 });
      return years.get(year) as SavingsYear;
    };

    // Parcours calendaire (et non par pas de 24 h, faussé par les changements d'heure)
    for (const day = new Date(start); day.getTime() <= end.getTime(); day.setDate(day.getDate() + 1)) {
      const time = day.getTime();
      const key = dayKey(day);

      // 1. Intérêts du jour sur le solde de la veille (pas le jour du départ ni le jour final)
      if (time > start.getTime() && time < end.getTime()) {
        accrued += ((deposited + capitalized) * rate) / daysInYear(day.getFullYear());
      }

      // 2. Versement du jour, dans la limite du plafond
      const deposit = deposits.get(key);
      if (deposit && deposit.amount > 0) {
        const allowed = Math.min(deposit.amount, Math.max(0, rules.ceiling - (deposited + capitalized)));
        if (allowed < deposit.amount) {
          blocked += deposit.amount - allowed;
          ceilingReachedMonth ??= deposit.month;
        }
        deposited += allowed;
        yearOf(day.getFullYear()).deposited += allowed;
      }

      // 3. Capitalisation au 31 décembre, nette du PFU
      if (day.getMonth() === 11 && day.getDate() === 31 && time < end.getTime() && accrued > 0) {
        interestGross += accrued;
        taxes += accrued * pfu;
        capitalized += accrued * (1 - pfu);
        yearOf(day.getFullYear()).interestNet += accrued * (1 - pfu);
        accrued = 0;
      }

      yearOf(day.getFullYear()).balance = deposited + capitalized;
      if (time === start.getTime() || monthEnds.has(key)) {
        points.push({ month: monthEnds.get(key) ?? 0, deposited, total: deposited + capitalized + accrued * (1 - pfu) });
      }
    }

    const pendingNet = accrued * (1 - pfu);

    return {
      rules,
      deposited,
      blockedDeposits: blocked,
      ceilingReachedMonth,
      interestGross: interestGross + accrued,
      taxes: taxes + accrued * pfu,
      interestNet: interestGross - taxes + pendingNet,
      pendingInterest: pendingNet,
      finalBalance: deposited + capitalized + pendingNet,
      points,
      years: [...years.values()],
      lepEligible: null,
      lepRfrLimit: null,
    };
  }
}
