// =============================================================================
// RG-10 — Livret A, LDDS, LEP (et CEL) : règle des quinzaines
// -----------------------------------------------------------------------------
// - Les intérêts courent par quinzaine (du 1er au 15, du 16 à la fin du mois) :
//   un versement porte intérêt à partir de la quinzaine suivante.
// - Intérêts = solde × taux / 24 par quinzaine, capitalisés au 31 décembre.
// - Les versements sont bloqués au-delà du plafond légal ; les intérêts capitalisés
//   peuvent, eux, porter le solde au-delà.
// - PEL / CEL : prélèvement forfaitaire unique (PFU) retenu sur les intérêts.
// - LEP : éligibilité selon le revenu fiscal de référence (RFR) et les parts.
// =============================================================================

import { CalculatorInterface } from './CalculatorInterface';

export type SavingsProduct = 'livret_a' | 'ldds' | 'lep' | 'pel' | 'cel';

export interface SavingsProductRules {
  label: string;
  /** Plafond légal des versements (€) */
  ceiling: number;
  /** Intérêts soumis au PFU */
  taxable: boolean;
}

export const SAVINGS_PRODUCTS: Record<SavingsProduct, SavingsProductRules> = {
  livret_a: { label: 'Livret A', ceiling: 22950, taxable: false },
  ldds: { label: 'LDDS', ceiling: 12000, taxable: false },
  lep: { label: 'LEP', ceiling: 10000, taxable: false },
  pel: { label: 'PEL', ceiling: 61200, taxable: true },
  cel: { label: 'CEL', ceiling: 15300, taxable: true },
};

/** Prélèvement forfaitaire unique (impôt 12,8 % + prélèvements sociaux 17,2 %) */
export const PFU_RATE = 0.3;

/** Plafonds de revenu fiscal de référence du LEP (métropole, plafonds 2025) */
export const LEP_RFR_LIMITS = { firstShare: 22823, perHalfShare: 6095 };

export interface SavingsFortnightInput {
  product: SavingsProduct;
  /** Taux annuel brut (%) */
  ratePct: number;
  initial: number;
  monthly: number;
  horizonMonths: number;
  /** Date du premier versement (le versement mensuel a lieu le même jour chaque mois) */
  startDate: Date;
  /** Revenu fiscal de référence pour l'éligibilité au LEP (0 : non vérifiée) */
  rfr?: number;
  taxShares?: number;
}

export interface SavingsPoint {
  month: number;
  deposited: number;
  total: number;
}

export interface SavingsYear {
  year: number;
  deposited: number;
  interestNet: number;
  balance: number;
}

export interface SavingsFortnightOutput {
  rules: SavingsProductRules;
  deposited: number;
  /** Versements refusés pour dépassement du plafond */
  blockedDeposits: number;
  /** Mois (1 = premier versement mensuel) où le plafond a bloqué un versement ; 0 dès le départ ; null sinon */
  ceilingReachedMonth: number | null;
  interestGross: number;
  taxes: number;
  interestNet: number;
  /** Intérêts acquis non encore capitalisés (versés au 31 décembre suivant) */
  pendingInterest: number;
  finalBalance: number;
  points: SavingsPoint[];
  years: SavingsYear[];
  /** Éligibilité au LEP (null : non vérifiée ou autre produit) */
  lepEligible: boolean | null;
  lepRfrLimit: number | null;
}

/** Index absolu de la quinzaine d'une date (2 par mois) */
const fortnightOf = (date: Date): number =>
  (date.getFullYear() * 12 + date.getMonth()) * 2 + (date.getDate() <= 15 ? 0 : 1);

/** Ajoute des mois en conservant le jour (borné à la fin du mois) */
const addMonths = (date: Date, months: number): Date => {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(date.getDate(), lastDay));
  return target;
};

/** Seconde quinzaine de décembre : capitalisation au 31/12 à sa clôture */
const isYearEnd = (fortnight: number): boolean => fortnight % 24 === 23;

export const lepRfrLimit = (taxShares: number): number =>
  LEP_RFR_LIMITS.firstShare + Math.max(0, Math.round((taxShares - 1) * 2)) * LEP_RFR_LIMITS.perHalfShare;

export class LivretFortnightCalculator implements CalculatorInterface<SavingsFortnightInput, SavingsFortnightOutput> {
  calculate(input: SavingsFortnightInput): SavingsFortnightOutput {
    const rules = SAVINGS_PRODUCTS[input.product];
    const rate = Math.max(0, input.ratePct) / 100;
    const taxRate = rules.taxable ? PFU_RATE : 0;
    const horizon = Math.max(1, Math.round(input.horizonMonths));
    const start = new Date(input.startDate.getFullYear(), input.startDate.getMonth(), input.startDate.getDate());

    // Versements datés : initial au départ, puis mensuels aux dates anniversaires
    const deposits = new Map<number, Array<{ amount: number; month: number }>>();
    const schedule = (date: Date, amount: number, month: number): void => {
      if (amount <= 0) return;
      const f = fortnightOf(date);
      deposits.set(f, [...(deposits.get(f) ?? []), { amount, month }]);
    };
    schedule(start, Math.max(0, input.initial), 0);
    for (let k = 1; k <= horizon; k++) schedule(addMonths(start, k), Math.max(0, input.monthly), k);

    const firstFortnight = fortnightOf(start);
    const endFortnight = fortnightOf(addMonths(start, horizon));
    const monthBoundaries = new Map<number, number>();
    for (let k = 1; k <= horizon; k++) monthBoundaries.set(fortnightOf(addMonths(start, k)), k);

    let deposited = 0;
    let blocked = 0;
    let ceilingReachedMonth: number | null = null;
    let capitalized = 0;
    let earning = 0;
    let accrued = 0;
    let interestGross = 0;
    let taxes = 0;

    const points: SavingsPoint[] = [];
    const years = new Map<number, SavingsYear>();
    const yearOf = (f: number): SavingsYear => {
      const year = Math.floor(f / 24);
      if (!years.has(year)) years.set(year, { year, deposited: 0, interestNet: 0, balance: 0 });
      return years.get(year) as SavingsYear;
    };

    for (let f = firstFortnight; f <= endFortnight; f++) {
      // 1. Intérêts de la quinzaine sur le solde productif (versements des quinzaines précédentes)
      if (f > firstFortnight && f < endFortnight) accrued += (earning * rate) / 24;

      // 2. Versements de la quinzaine : ils ne produiront qu'à partir de la suivante
      let pending = 0;
      for (const deposit of deposits.get(f) ?? []) {
        const allowed = Math.min(deposit.amount, Math.max(0, rules.ceiling - (deposited + capitalized)));
        if (allowed < deposit.amount) {
          blocked += deposit.amount - allowed;
          ceilingReachedMonth ??= deposit.month;
        }
        deposited += allowed;
        pending += allowed;
        yearOf(f).deposited += allowed;
      }
      earning += pending;

      // 3. Capitalisation au 31 décembre (nette du PFU pour le PEL et le CEL)
      if (isYearEnd(f) && f < endFortnight && accrued > 0) {
        const tax = accrued * taxRate;
        interestGross += accrued;
        taxes += tax;
        capitalized += accrued - tax;
        earning += accrued - tax;
        yearOf(f).interestNet += accrued - tax;
        accrued = 0;
      }

      yearOf(f).balance = deposited + capitalized;
      if (monthBoundaries.has(f) || f === firstFortnight) {
        points.push({
          month: monthBoundaries.get(f) ?? 0,
          deposited,
          total: deposited + capitalized + accrued * (1 - taxRate),
        });
      }
    }

    const pendingNet = accrued * (1 - taxRate);
    const rfr = input.rfr ?? 0;
    const limit = input.product === 'lep' ? lepRfrLimit(input.taxShares ?? 1) : null;

    return {
      rules,
      deposited,
      blockedDeposits: blocked,
      ceilingReachedMonth,
      interestGross: interestGross + accrued,
      taxes: taxes + accrued * taxRate,
      interestNet: interestGross - taxes + pendingNet,
      pendingInterest: pendingNet,
      finalBalance: deposited + capitalized + pendingNet,
      points,
      years: [...years.values()],
      lepEligible: limit !== null && rfr > 0 ? rfr <= limit : null,
      lepRfrLimit: limit,
    };
  }
}
