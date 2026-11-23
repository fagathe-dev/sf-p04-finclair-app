import { describe, expect, it } from 'vitest';
import { BorrowingCapacityCalculator, FIXED_LOAN_FEES } from './BorrowingCapacityCalculator';
import { BridgeLoanCalculator } from './BridgeLoanCalculator';
import { MortgageAmortizationCalculator } from './MortgageAmortizationCalculator';
import { MortgageBuybackCalculator } from './MortgageBuybackCalculator';
import { NotaryFeesCalculator } from './NotaryFeesCalculator';
import { TaegUsuryCalculator } from './TaegUsuryCalculator';

const usury = { fixedUnder10Years: 5.6, fixed10To20Years: 5.8, fixed20YearsAndMore: 5.9, variable: 5.5, bridge: 6.1 };

describe('BorrowingCapacityCalculator (RG-02)', () => {
  const base = {
    income: 3400,
    rentalIncome: 0,
    charges: 250,
    ratePct: 3.19,
    insuranceRatePct: 0.34,
    contribution: 25000,
    propertyType: 'old' as const,
    extended: false,
    usury,
  };
  const calculator = new BorrowingCapacityCalculator();

  it('plafonne la mensualité à 35 % des revenus, crédits en cours déduits', () => {
    const result = calculator.calculate(base);

    expect(result.maxMonthlyPayment).toBeCloseTo(940, 6);
    expect(result.livingBalance).toBeCloseTo(2210, 6);
    expect(result.debtRatio).toBeCloseTo(0.35, 6);
    expect(result.comfort).toBe('comfortable');
  });

  it('retient les loyers à 70 %', () => {
    expect(calculator.calculate({ ...base, rentalIncome: 1000 }).weightedIncome).toBe(4100);
  });

  it('calcule 15, 20 et 25 ans, et 27 ans en VEFA ou avec travaux', () => {
    expect(calculator.calculate(base).durations.map((d) => d.years)).toEqual([15, 20, 25]);
    expect(calculator.calculate({ ...base, extended: true }).durations.map((d) => d.years)).toEqual([15, 20, 25, 27]);
  });

  it('respecte la mensualité maximale, assurance comprise, et augmente le capital avec la durée', () => {
    const [d15, d20, d25] = calculator.calculate(base).durations;

    expect((d20?.monthlyLoan ?? 0) + (d20?.monthlyInsurance ?? 0)).toBeCloseTo(940, 6);
    expect(d15!.capital).toBeLessThan(d20!.capital);
    expect(d20!.capital).toBeLessThan(d25!.capital);
  });

  it('déduit les frais de notaire et forfaitaires du budget net vendeur', () => {
    const d20 = calculator.calculate(base).durations[1]!;
    expect(d20.propertyBudget).toBeCloseTo((d20.capital + 25000 - FIXED_LOAN_FEES) / 1.08, 6);

    const neuf = calculator.calculate({ ...base, propertyType: 'new' }).durations[1]!;
    expect(neuf.propertyBudget).toBeGreaterThan(d20.propertyBudget);
  });

  it('renvoie une capacité nulle si les charges dépassent 35 % des revenus', () => {
    const result = calculator.calculate({ ...base, charges: 2000 });

    expect(result.maxMonthlyPayment).toBe(0);
    expect(result.durations.every((d) => d.capital === 0)).toBe(true);
    expect(result.livingBalance).toBeCloseTo(1400, 6);
  });

  it('signale le dépassement du seuil de l\'usure de la tranche de durée', () => {
    const result = calculator.calculate({ ...base, ratePct: 5.7, insuranceRatePct: 0.3 });

    expect(result.durations[0]?.usuryThreshold).toBe(5.8);
    expect(result.durations[0]?.usuryExceeded).toBe(true);
    expect(result.durations[1]?.usuryThreshold).toBe(5.9);
    expect(result.durations[1]?.usuryExceeded).toBe(true);
  });

  it('accepte un taux nul', () => {
    expect(calculator.calculate({ ...base, ratePct: 0, insuranceRatePct: 0 }).durations[1]?.capital).toBeCloseTo(940 * 240, 6);
  });
});

describe('MortgageAmortizationCalculator (RG-03)', () => {
  const calculator = new MortgageAmortizationCalculator();

  it('ventile capital, intérêts et assurance', () => {
    const result = calculator.calculate({ amount: 200000, durationYears: 20, ratePct: 3, insuranceRatePct: 0.3 });

    expect(result.monthlyPayment).toBeCloseTo(1109.2, 1);
    expect(result.monthlyInsurance).toBeCloseTo(50, 6);
    expect(result.totalInterest).toBeCloseTo(result.monthlyPayment * 240 - 200000, 6);
    expect(result.totalInsurance).toBeCloseTo(12000, 6);
    expect(result.years).toHaveLength(20);
  });

  it('gère le taux nul et la durée extrême', () => {
    const zero = calculator.calculate({ amount: 240000, durationYears: 30, ratePct: 0, insuranceRatePct: 0 });

    expect(zero.monthlyPayment).toBeCloseTo(666.67, 2);
    expect(zero.totalInterest).toBeCloseTo(0, 6);
  });
});

describe('TaegUsuryCalculator (RG-04)', () => {
  const calculator = new TaegUsuryCalculator();
  const base = { amount: 200000, durationYears: 20, ratePct: 3, insuranceRatePct: 0, fileFees: 0, guaranteeFees: 0, loanType: 'fixed' as const, usury };

  it('sans frais ni assurance, le TAEG est le taux actuariel équivalent au nominal', () => {
    expect(calculator.calculate(base).taegPct).toBeCloseTo((Math.pow(1 + 0.03 / 12, 12) - 1) * 100, 6);
  });

  it('les frais et l\'assurance augmentent le TAEG', () => {
    const result = calculator.calculate({ ...base, insuranceRatePct: 0.3, fileFees: 1000, guaranteeFees: 2500 });

    expect(result.taegPct).toBeGreaterThan(3.6);
    expect(result.totalFees).toBe(3500);
  });

  it('compare le TAEG au seuil de la tranche de durée ou du taux variable', () => {
    const over = calculator.calculate({ ...base, ratePct: 5.8, insuranceRatePct: 0.3 });
    expect(over.usuryThreshold).toBe(5.9);
    expect(over.usuryExceeded).toBe(true);
    expect(over.usuryMargin).toBeLessThan(0);

    expect(calculator.calculate({ ...base, durationYears: 8 }).usuryThreshold).toBe(5.6);
    expect(calculator.calculate({ ...base, loanType: 'variable' }).usuryThreshold).toBe(5.5);
  });

  it('renvoie null si les frais absorbent le capital', () => {
    expect(calculator.calculate({ ...base, amount: 1000, fileFees: 1000 }).taegPct).toBeNull();
  });

  it('gère le taux nul (TAEG positif dû aux frais)', () => {
    const result = calculator.calculate({ ...base, ratePct: 0, fileFees: 2000 });

    expect(result.taegPct).toBeGreaterThan(0);
    expect(result.monthlyPayment).toBeCloseTo(200000 / 240, 6);
  });
});

describe('MortgageBuybackCalculator (RG-05)', () => {
  const calculator = new MortgageBuybackCalculator();
  const base = { remainingCapital: 100000, currentRatePct: 4, remainingYears: 15, newRatePct: 3, fileFees: 1000, guaranteeFees: 1500, iraWaived: false };

  it('plafonne les IRA à 6 mois d\'intérêts ou 3 % du CRD', () => {
    expect(calculator.calculate(base).ira).toBeCloseTo(2000, 6);
    expect(calculator.calculate({ ...base, currentRatePct: 7 }).ira).toBeCloseTo(3000, 6);
    expect(calculator.calculate({ ...base, iraWaived: true }).ira).toBe(0);
  });

  it('calcule gain net et point mort', () => {
    const result = calculator.calculate(base);

    expect(result.monthlySaving).toBeGreaterThan(0);
    expect(result.netGain).toBeCloseTo(result.interestSaving - 4500, 6);
    expect(result.breakEvenMonths).toBe(Math.ceil(4500 / result.monthlySaving));
    expect(result.worthIt).toBe(true);
  });

  it('pas de point mort sans économie mensuelle', () => {
    const result = calculator.calculate({ ...base, newRatePct: 4.5 });

    expect(result.breakEvenMonths).toBeNull();
    expect(result.worthIt).toBe(false);
  });
});

describe('BridgeLoanCalculator (RG-06)', () => {
  const calculator = new BridgeLoanCalculator();

  it('calcule l\'avance et les intérêts intercalaires', () => {
    const result = calculator.calculate({ propertyValue: 300000, quotaPct: 70, durationMonths: 12, ratePct: 3.6, outstandingLoan: 50000, usuryThreshold: 6 });

    expect(result.advance).toBe(160000);
    expect(result.monthlyInterest).toBeCloseTo(480, 6);
    expect(result.totalInterest).toBeCloseTo(5760, 6);
    expect(result.usuryExceeded).toBe(false);
  });

  it('borne la quotité (60-80 %) et la durée (12-24 mois)', () => {
    const result = calculator.calculate({ propertyValue: 100000, quotaPct: 95, durationMonths: 36, ratePct: 7, outstandingLoan: 0, usuryThreshold: 6 });

    expect(result.quotaPct).toBe(80);
    expect(result.durationMonths).toBe(24);
    expect(result.usuryExceeded).toBe(true);
  });
});

describe('NotaryFeesCalculator (RG-07)', () => {
  const calculator = new NotaryFeesCalculator();

  it('estime 7,5 à 8 % dans l\'ancien et 2,5 à 3 % dans le neuf', () => {
    const old = calculator.calculate({ price: 250000, propertyType: 'old', contribution: 25000, loanAmount: 0 });
    const neuf = calculator.calculate({ price: 250000, propertyType: 'new', contribution: 25000, loanAmount: 0 });

    expect([old.feesLow, old.feesHigh]).toEqual([18750, 20000]);
    expect([neuf.feesLow, neuf.feesHigh]).toEqual([6250, 7500]);
    expect(old.contributionCoversFees).toBe(true);
    expect(old.accessibleBudget).toBeNull();
  });

  it('calcule le budget net vendeur accessible', () => {
    const result = calculator.calculate({ price: 250000, propertyType: 'old', contribution: 30000, loanAmount: 240000 });

    expect(result.accessibleBudget).toBeCloseTo(270000 / 1.08, 6);
    expect(result.loanNeeded).toBe(240000);
  });
});
