import { describe, expect, it } from 'vitest';
import { amortizationSchedule, monthlyPayment, solveMonotonic, summarizeByYear } from './finance';

describe('finance', () => {
  it('calcule la mensualité à annuités constantes (200 000 €, 3 %, 20 ans)', () => {
    expect(monthlyPayment(200000, 3, 240)).toBeCloseTo(1109.2, 1);
  });

  it('gère explicitement le taux nul', () => {
    expect(monthlyPayment(120000, 0, 240)).toBe(500);
  });

  it('solde exactement le capital dans le tableau d\'amortissement', () => {
    const rows = amortizationSchedule(150000, 3.5, 300, 40);
    const principal = rows.reduce((sum, row) => sum + row.principal, 0);

    expect(rows).toHaveLength(300);
    expect(principal).toBeCloseTo(150000, 6);
    expect(rows.at(-1)?.remaining).toBe(0);
    expect(rows[0]?.insurance).toBe(40);
  });

  it('regroupe les échéances par année', () => {
    const years = summarizeByYear(amortizationSchedule(100000, 2, 120));

    expect(years).toHaveLength(10);
    expect(years[0]?.year).toBe(1);
    expect(years.at(-1)?.remaining).toBe(0);
  });

  it('résout une équation monotone et renvoie null sans changement de signe', () => {
    expect(solveMonotonic((x) => x * x - 2, 0, 2)).toBeCloseTo(Math.SQRT2, 8);
    expect(solveMonotonic((x) => x + 10, 0, 1)).toBeNull();
  });
});
