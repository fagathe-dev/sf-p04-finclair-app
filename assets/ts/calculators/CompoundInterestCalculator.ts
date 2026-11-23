// =============================================================================
// RG-11 — Intérêts composés et inflation
// -----------------------------------------------------------------------------
// Projection sur 5 à 30 ans selon 3 profils, capitalisation mensuelle au taux
// équivalent, versements en fin de mois, option euros constants (déflatés par
// l'inflation sur un an publiée par l'INSEE).
// =============================================================================

import { CalculatorInterface } from './CalculatorInterface';
import { equivalentMonthlyRate } from './finance';

export type InvestmentProfile = 'prudent' | 'balanced' | 'dynamic';

/** Hypothèses de rendement annuel net de frais, avant fiscalité (non garanties) */
export const PROFILE_RETURNS: Record<InvestmentProfile, number> = {
  prudent: 2.5,
  balanced: 4,
  dynamic: 6,
};

export interface CompoundInterestInput {
  initial: number;
  monthly: number;
  years: number;
  profile: InvestmentProfile;
  /** Inflation annuelle (%) pour les euros constants */
  inflationPct: number;
  realTerms: boolean;
}

export interface ProfileProjection {
  profile: InvestmentProfile;
  annualReturnPct: number;
  /** Valeur en fin d'année 0 … n (en euros constants si realTerms) */
  values: number[];
  finalNominal: number;
  finalReal: number;
}

export interface CompoundInterestOutput {
  years: number;
  /** Versements cumulés en fin d'année 0 … n */
  contributions: number[];
  totalContributions: number;
  selected: ProfileProjection;
  profiles: ProfileProjection[];
  /** Gains du profil retenu (valeur finale affichée − versements) */
  gains: number;
}

export class CompoundInterestCalculator implements CalculatorInterface<CompoundInterestInput, CompoundInterestOutput> {
  calculate(input: CompoundInterestInput): CompoundInterestOutput {
    const years = Math.min(30, Math.max(1, Math.round(input.years)));
    const initial = Math.max(0, input.initial);
    const monthly = Math.max(0, input.monthly);
    const inflation = input.inflationPct / 100;

    const contributions = Array.from({ length: years + 1 }, (_, year) => initial + monthly * 12 * year);
    const profiles = (Object.keys(PROFILE_RETURNS) as InvestmentProfile[]).map((profile) =>
      this.project(profile, initial, monthly, years, inflation, input.realTerms),
    );
    const selected = profiles.find((p) => p.profile === input.profile) ?? profiles.find((p) => p.profile === 'balanced')!;
    const totalContributions = contributions[years] ?? 0;
    const displayedFinal = input.realTerms ? selected.finalReal : selected.finalNominal;

    return {
      years,
      contributions,
      totalContributions,
      selected,
      profiles,
      gains: displayedFinal - totalContributions,
    };
  }

  private project(
    profile: InvestmentProfile,
    initial: number,
    monthly: number,
    years: number,
    inflation: number,
    realTerms: boolean,
  ): ProfileProjection {
    const rate = equivalentMonthlyRate(PROFILE_RETURNS[profile]);
    const nominal: number[] = [initial];
    let balance = initial;

    for (let month = 1; month <= years * 12; month++) {
      balance = balance * (1 + rate) + monthly;
      if (month % 12 === 0) nominal.push(balance);
    }

    const deflate = (value: number, year: number): number => value / Math.pow(1 + inflation, year);
    const finalNominal = nominal[years] ?? balance;

    return {
      profile,
      annualReturnPct: PROFILE_RETURNS[profile],
      values: realTerms ? nominal.map(deflate) : nominal,
      finalNominal,
      finalReal: deflate(finalNominal, years),
    };
  }
}
