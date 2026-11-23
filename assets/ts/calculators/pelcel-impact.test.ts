import { describe, expect, it } from 'vitest';
import { LivretFortnightCalculator } from './LivretFortnightCalculator';
import { PEL_MIN_MONTHLY, PelCelCalculator } from './PelCelCalculator';
import { IMPACT_HORIZONS, SavingsImpactCalculator } from './SavingsImpactCalculator';

describe('PelCelCalculator (brut vs net)', () => {
  const calculator = new PelCelCalculator();
  const start = new Date(2026, 0, 1);

  it('affiche le taux brut et le taux net après PFU', () => {
    const result = calculator.calculate({ product: 'pel', ratePct: 2, initial: 1000, monthly: 50, horizonMonths: 12, startDate: start });

    expect(result.grossRatePct).toBe(2);
    expect(result.netRatePct).toBeCloseTo(1.4, 10);
    expect(result.method).toBe('daily');
  });

  it('calcule les intérêts du PEL au jour le jour et les capitalise nets au 31/12', () => {
    const result = calculator.calculate({ product: 'pel', ratePct: 2, initial: 10000, monthly: 50, horizonMonths: 12, startDate: start });
    // Versé le 1er janvier : 364 jours d'intérêts sur 10 000 €, plus les versements mensuels
    expect(result.years[0]?.interestNet).toBeGreaterThan(((10000 * 0.02 * 364) / 365) * 0.7);
    expect(result.taxes).toBeCloseTo(result.interestGross * 0.3, 6);
    expect(result.interestNet).toBeCloseTo(result.interestGross * 0.7, 6);
  });

  it(`alerte sous le minimum de ${PEL_MIN_MONTHLY} €/mois et sous le premier versement de 225 €`, () => {
    const low = calculator.calculate({ product: 'pel', ratePct: 2, initial: 100, monthly: 30, horizonMonths: 12, startDate: start });
    expect(low.warnings).toHaveLength(2);

    const ok = calculator.calculate({ product: 'pel', ratePct: 2, initial: 225, monthly: 45, horizonMonths: 12, startDate: start });
    expect(ok.warnings).toHaveLength(0);
  });

  it('délègue le CEL au moteur des quinzaines, net de PFU', () => {
    const cel = calculator.calculate({ product: 'cel', ratePct: 1.5, initial: 5000, monthly: 0, horizonMonths: 12, startDate: start });
    const reference = new LivretFortnightCalculator().calculate({ product: 'cel', ratePct: 1.5, initial: 5000, monthly: 0, horizonMonths: 12, startDate: start });

    expect(cel.method).toBe('fortnight');
    expect(cel.finalBalance).toBeCloseTo(reference.finalBalance, 10);
    expect(cel.netRatePct).toBeCloseTo(1.05, 10);
  });

  it('un PEL à 2 % brut rapporte moins qu\'un Livret A à 1,70 % net (8 000 € + 200 €/mois sur 5 ans)', () => {
    const pel = calculator.calculate({ product: 'pel', ratePct: 2, initial: 8000, monthly: 200, horizonMonths: 60, startDate: start });
    const livretA = new LivretFortnightCalculator().calculate({ product: 'livret_a', ratePct: 1.7, initial: 8000, monthly: 200, horizonMonths: 60, startDate: start });

    expect(pel.deposited).toBe(livretA.deposited);
    expect(pel.interestNet).toBeLessThan(livretA.interestNet);
  });
});

describe('SavingsImpactCalculator', () => {
  const calculator = new SavingsImpactCalculator();
  const start = new Date(2026, 0, 1);

  it('projette l\'effort sur 1, 3, 5 et 10 ans', () => {
    const result = calculator.calculate({ monthlySaving: 50, ratePct: 1.7, startDate: start });

    expect(result.annualSaving).toBe(600);
    expect(result.horizons.map((h) => h.years)).toEqual([...IMPACT_HORIZONS]);
    expect(result.horizons[0]?.onCurrentAccount).toBe(600);
    expect(result.horizons.at(-1)?.onCurrentAccount).toBe(6000);
  });

  it('le livret rapporte des intérêts croissants avec la durée', () => {
    const result = calculator.calculate({ monthlySaving: 100, ratePct: 1.7, startDate: start });
    const interests = result.horizons.map((h) => h.interest);

    expect(interests.every((value, index) => index === 0 || value > (interests[index - 1] ?? 0))).toBe(true);
    expect(result.horizons.at(-1)?.onSavingsAccount).toBeGreaterThan(12000);
  });

  it('ignore une économie négative', () => {
    const result = calculator.calculate({ monthlySaving: -20, ratePct: 1.7, startDate: start });
    expect(result.monthlySaving).toBe(0);
    expect(result.horizons.every((h) => h.onSavingsAccount === 0)).toBe(true);
  });
});
