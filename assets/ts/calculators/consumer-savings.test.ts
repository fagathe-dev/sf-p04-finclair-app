import { describe, expect, it } from 'vitest';
import { CashVsCreditCalculator } from './CashVsCreditCalculator';
import { CompoundInterestCalculator } from './CompoundInterestCalculator';
import { ConsumerCreditCalculator, consumerTranche } from './ConsumerCreditCalculator';
import { LivretFortnightCalculator, lepRfrLimit } from './LivretFortnightCalculator';
import { SavingsGoalCalculator } from './SavingsGoalCalculator';

describe('ConsumerCreditCalculator (RG-08)', () => {
  const calculator = new ConsumerCreditCalculator();
  const usury = { upTo3000: 21, from3000To6000: 15, over6000: 9 };

  it('classe le montant dans les 3 tranches de l\'usure', () => {
    expect(consumerTranche(3000)).toBe('upTo3000');
    expect(consumerTranche(3001)).toBe('from3000To6000');
    expect(consumerTranche(6000)).toBe('from3000To6000');
    expect(consumerTranche(6001)).toBe('over6000');
  });

  it('calcule mensualité et coût total au TAEG', () => {
    const result = calculator.calculate({ amount: 10000, durationMonths: 48, taegPct: 5.9, insuranceMonthly: 10, usury });

    expect(result.monthlyPayment).toBeGreaterThan(10000 / 48);
    expect(result.totalInsurance).toBe(480);
    expect(result.totalRepaid).toBeCloseTo(10000 + result.totalInterest + 480, 6);
    expect(result.usuryThreshold).toBe(9);
    expect(result.usuryExceeded).toBe(false);
  });

  it('alerte au-delà du seuil de la tranche', () => {
    expect(calculator.calculate({ amount: 5000, durationMonths: 24, taegPct: 16, insuranceMonthly: 0, usury }).usuryExceeded).toBe(true);
  });

  it('gère le taux nul', () => {
    expect(calculator.calculate({ amount: 1200, durationMonths: 12, taegPct: 0, insuranceMonthly: 0 }).monthlyPayment).toBe(100);
  });
});

describe('CashVsCreditCalculator (RG-09)', () => {
  const calculator = new CashVsCreditCalculator();

  it('un crédit à 0 % est plus avantageux si l\'épargne rapporte', () => {
    const result = calculator.calculate({ price: 12000, durationMonths: 24, creditRatePct: 0, savingsRatePct: 3 });

    expect(result.creditInterest).toBeCloseTo(0, 6);
    expect(result.netAdvantageOfCredit).toBeGreaterThan(0);
    expect(result.bestOption).toBe('credit');
  });

  it('payer comptant l\'emporte quand le crédit coûte plus que l\'épargne ne rapporte', () => {
    const result = calculator.calculate({ price: 15000, durationMonths: 48, creditRatePct: 6, savingsRatePct: 1.7 });

    expect(result.creditInterest).toBeGreaterThan(result.lostSavingsInterest);
    expect(result.bestOption).toBe('cash');
  });
});

describe('LivretFortnightCalculator (RG-10)', () => {
  const calculator = new LivretFortnightCalculator();
  const start = new Date(2026, 0, 1);

  it('fait courir les intérêts à partir de la quinzaine suivant le versement', () => {
    // Versé le 1er janvier : 23 quinzaines productives jusqu'au 31 décembre
    const result = calculator.calculate({ product: 'livret_a', ratePct: 3, initial: 1000, monthly: 0, horizonMonths: 12, startDate: start });

    expect(result.interestNet).toBeCloseTo((1000 * 0.03 * 23) / 24, 6);
    expect(result.finalBalance).toBeCloseTo(1028.75, 6);
    expect(result.pendingInterest).toBe(0);
  });

  it('un versement le 15 produit dès le 16, un versement le 16 attend le 1er', () => {
    const on15 = calculator.calculate({ product: 'livret_a', ratePct: 2.4, initial: 1000, monthly: 0, horizonMonths: 1, startDate: new Date(2026, 2, 15) });
    const on16 = calculator.calculate({ product: 'livret_a', ratePct: 2.4, initial: 1000, monthly: 0, horizonMonths: 1, startDate: new Date(2026, 2, 16) });

    expect(on15.pendingInterest).toBeCloseTo(1, 6); // 16-31 mars, puis 1er-15 avril (période non close)
    expect(on16.pendingInterest).toBeCloseTo(1, 6); // 1er-15 avril
  });

  it('capitalise au 31 décembre et garde les intérêts de l\'année en cours en attente', () => {
    const result = calculator.calculate({ product: 'ldds', ratePct: 2.4, initial: 1200, monthly: 0, horizonMonths: 18, startDate: start });

    expect(result.years[0]?.interestNet).toBeCloseTo((1200 * 0.024 * 23) / 24, 6);
    expect(result.pendingInterest).toBeGreaterThan(0);
  });

  it('bloque les versements au-delà du plafond légal', () => {
    const full = calculator.calculate({ product: 'livret_a', ratePct: 1.7, initial: 30000, monthly: 100, horizonMonths: 12, startDate: start });
    expect(full.deposited).toBe(22950);
    expect(full.ceilingReachedMonth).toBe(0);

    const later = calculator.calculate({ product: 'lep', ratePct: 2.7, initial: 9500, monthly: 200, horizonMonths: 12, startDate: start });
    expect(later.deposited).toBe(10000);
    expect(later.ceilingReachedMonth).toBe(3);
    expect(later.blockedDeposits).toBeCloseTo(200 * 12 - 500, 6);
  });

  it('applique le PFU de 30 % au PEL et au CEL, pas aux livrets défiscalisés', () => {
    const pel = calculator.calculate({ product: 'pel', ratePct: 2, initial: 10000, monthly: 0, horizonMonths: 12, startDate: start });
    const ldds = calculator.calculate({ product: 'ldds', ratePct: 2, initial: 10000, monthly: 0, horizonMonths: 12, startDate: start });

    expect(pel.taxes).toBeCloseTo(pel.interestGross * 0.3, 6);
    expect(pel.interestNet).toBeCloseTo(ldds.interestNet * 0.7, 6);
    expect(ldds.taxes).toBe(0);
  });

  it('vérifie l\'éligibilité au LEP selon le RFR et les parts', () => {
    expect(lepRfrLimit(1)).toBe(22823);
    expect(lepRfrLimit(2)).toBe(22823 + 2 * 6095);

    const eligible = calculator.calculate({ product: 'lep', ratePct: 2.7, initial: 1000, monthly: 0, horizonMonths: 6, startDate: start, rfr: 20000, taxShares: 1 });
    const notEligible = calculator.calculate({ product: 'lep', ratePct: 2.7, initial: 1000, monthly: 0, horizonMonths: 6, startDate: start, rfr: 30000, taxShares: 1 });
    expect(eligible.lepEligible).toBe(true);
    expect(notEligible.lepEligible).toBe(false);
    expect(calculator.calculate({ product: 'lep', ratePct: 2.7, initial: 1000, monthly: 0, horizonMonths: 6, startDate: start }).lepEligible).toBeNull();
  });

  it('compte le capital versé comme le prototype (initial + un versement par mois)', () => {
    const result = calculator.calculate({ product: 'livret_a', ratePct: 1.7, initial: 8000, monthly: 200, horizonMonths: 36, startDate: start });

    expect(result.deposited).toBe(15200);
    expect(result.points.at(-1)?.month).toBe(36);
  });
});

describe('CompoundInterestCalculator (RG-11)', () => {
  const calculator = new CompoundInterestCalculator();

  it('capitalise au taux équivalent mensuel du profil', () => {
    const result = calculator.calculate({ initial: 10000, monthly: 0, years: 10, profile: 'balanced', inflationPct: 2, realTerms: false });

    expect(result.selected.finalNominal).toBeCloseTo(10000 * Math.pow(1.04, 10), 4);
    expect(result.selected.values).toHaveLength(11);
    expect(result.profiles.map((p) => p.profile)).toEqual(['prudent', 'balanced', 'dynamic']);
  });

  it('déflate en euros constants', () => {
    const result = calculator.calculate({ initial: 10000, monthly: 0, years: 10, profile: 'balanced', inflationPct: 2, realTerms: true });

    expect(result.selected.finalReal).toBeCloseTo((10000 * Math.pow(1.04, 10)) / Math.pow(1.02, 10), 4);
    expect(result.selected.values.at(-1)).toBeCloseTo(result.selected.finalReal, 6);
  });

  it('additionne les versements mensuels', () => {
    const result = calculator.calculate({ initial: 0, monthly: 100, years: 30, profile: 'dynamic', inflationPct: 0, realTerms: false });

    expect(result.totalContributions).toBe(36000);
    expect(result.gains).toBeGreaterThan(0);
  });
});

describe('SavingsGoalCalculator', () => {
  const calculator = new SavingsGoalCalculator();

  it('répartit l\'effort restant sans rendement', () => {
    expect(calculator.calculate({ target: 30000, years: 2, initial: 6000, ratePct: 0 }).monthlyEffort).toBeCloseTo(1000, 6);
  });

  it('réduit l\'effort grâce au rendement et détecte un objectif déjà atteint', () => {
    expect(calculator.calculate({ target: 30000, years: 2, initial: 6000, ratePct: 3 }).monthlyEffort).toBeLessThan(1000);

    const reached = calculator.calculate({ target: 5000, years: 3, initial: 6000, ratePct: 1 });
    expect(reached.alreadyReached).toBe(true);
    expect(reached.monthlyEffort).toBe(0);
  });
});
