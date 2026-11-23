// =============================================================================
// finance.ts — Primitives financières partagées par les calculateurs
// =============================================================================

/** Taux périodique mensuel proportionnel (taux nominal annuel en %) */
export const monthlyRate = (annualRatePct: number): number => annualRatePct / 100 / 12;

/** Taux mensuel équivalent (actuariel) d'un taux annuel effectif en % (TAEG, rendement) */
export const equivalentMonthlyRate = (annualEffectivePct: number): number =>
  Math.pow(1 + annualEffectivePct / 100, 1 / 12) - 1;

/**
 * Facteur d'annuité constante : M = C × facteur.
 * RG-03 : M = C × t / (1 − (1 + t)^−n), avec le cas explicite t = 0 → C / n.
 */
export const annuityFactorFromMonthlyRate = (rate: number, months: number): number => {
  if (months <= 0) return 0;
  if (rate === 0) return 1 / months;
  return rate / (1 - Math.pow(1 + rate, -months));
};

export const annuityFactor = (annualRatePct: number, months: number): number =>
  annuityFactorFromMonthlyRate(monthlyRate(annualRatePct), months);

export const monthlyPayment = (capital: number, annualRatePct: number, months: number): number =>
  capital * annuityFactor(annualRatePct, months);

/** Valeur acquise d'un capital placé n mois au taux mensuel m */
export const futureValue = (capital: number, rate: number, months: number): number =>
  capital * Math.pow(1 + rate, months);

/** Valeur acquise d'une suite de versements mensuels constants (en fin de mois) */
export const futureValueOfAnnuity = (payment: number, rate: number, months: number): number =>
  rate === 0 ? payment * months : payment * ((Math.pow(1 + rate, months) - 1) / rate);

export interface ScheduleRow {
  /** Numéro de l'échéance (1 à n) */
  period: number;
  payment: number;
  interest: number;
  principal: number;
  insurance: number;
  /** Capital restant dû après l'échéance */
  remaining: number;
}

export interface YearSummary {
  year: number;
  payment: number;
  interest: number;
  principal: number;
  insurance: number;
  remaining: number;
}

/**
 * Tableau d'amortissement à annuités constantes. L'assurance est un montant mensuel fixe
 * (taux annuel appliqué au capital initial). La dernière échéance solde le capital.
 */
export const amortizationSchedule = (
  capital: number,
  annualRatePct: number,
  months: number,
  monthlyInsurance = 0,
): ScheduleRow[] => {
  const rate = monthlyRate(annualRatePct);
  const payment = capital * annuityFactorFromMonthlyRate(rate, months);
  const rows: ScheduleRow[] = [];
  let remaining = capital;

  for (let period = 1; period <= months; period++) {
    const interest = remaining * rate;
    const principal = period === months ? remaining : payment - interest;
    remaining = Math.max(0, remaining - principal);
    rows.push({
      period,
      payment: principal + interest,
      interest,
      principal,
      insurance: monthlyInsurance,
      remaining,
    });
  }

  return rows;
};

export const summarizeByYear = (rows: ScheduleRow[]): YearSummary[] => {
  const years: YearSummary[] = [];

  rows.forEach((row) => {
    const index = Math.ceil(row.period / 12) - 1;
    const year = (years[index] ??= { year: index + 1, payment: 0, interest: 0, principal: 0, insurance: 0, remaining: 0 });
    year.payment += row.payment;
    year.interest += row.interest;
    year.principal += row.principal;
    year.insurance += row.insurance;
    year.remaining = row.remaining;
  });

  return years;
};

/**
 * Résolution numérique de f(x) = 0 sur [low, high] (f monotone) :
 * Newton-Raphson (dérivée numérique) avec repli par dichotomie (RG-04).
 */
export const solveMonotonic = (
  f: (x: number) => number,
  low: number,
  high: number,
  { tolerance = 1e-10, maxIterations = 200 }: { tolerance?: number; maxIterations?: number } = {},
): number | null => {
  let fLow = f(low);
  const fHigh = f(high);
  if (Number.isNaN(fLow) || Number.isNaN(fHigh) || fLow * fHigh > 0) return null;

  let a = low;
  let b = high;
  let x = (a + b) / 2;

  for (let i = 0; i < maxIterations; i++) {
    const fx = f(x);
    if (Math.abs(fx) < tolerance) return x;

    // Resserre l'intervalle de dichotomie
    if (fLow * fx < 0) {
      b = x;
    } else {
      a = x;
      fLow = fx;
    }

    // Pas de Newton, accepté seulement s'il reste dans l'intervalle
    const h = Math.max(1e-9, Math.abs(x) * 1e-6);
    const derivative = (f(x + h) - f(x - h)) / (2 * h);
    const newton = derivative !== 0 ? x - fx / derivative : Number.NaN;
    x = newton > a && newton < b ? newton : (a + b) / 2;

    if (b - a < tolerance) return x;
  }

  return x;
};

export const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/** Arrondi au centime (affichage, comparaisons des tests) */
export const roundCents = (value: number): number => Math.round(value * 100) / 100;
