// =============================================================================
// Contrat des adaptateurs de simulateurs : valeurs du formulaire + taux → vue
// =============================================================================

import { ConsumerUsuryThresholds, MortgageUsuryThresholds } from '@calculators/CalculatorInterface';
import { RatesSnapshot, rateOf } from '../RatesProvider';
import { SimulationView } from '../view';

/** Lecture typée des champs du formulaire (noms : App\Simulator\SimulatorCatalog) */
export class FormValues {
  constructor(private readonly values: Record<string, string>) {}

  number(name: string, fallback = 0): number {
    const raw = this.values[name];
    if (raw === undefined || raw.trim() === '') return fallback;
    const value = Number(raw.replace(',', '.'));
    return Number.isFinite(value) ? value : fallback;
  }

  string(name: string, fallback = ''): string {
    return this.values[name] ?? fallback;
  }

  bool(name: string): boolean {
    const raw = this.values[name];
    return raw === '1' || raw === 'true' || raw === 'on';
  }
}

export interface SimulatorContext {
  values: FormValues;
  rates: RatesSnapshot;
  /** État d'interface propre au simulateur (ex. durée sélectionnée) */
  ui: Record<string, string>;
  compact: boolean;
  today: Date;
}

export interface SimulatorDefinition {
  compute(context: SimulatorContext): SimulationView;
  /** Taux de référence affiché dans l'en-tête du simulateur */
  rateIndicator?(rates: RatesSnapshot): string;
}

export const mortgageUsury = (rates: RatesSnapshot): MortgageUsuryThresholds => ({
  fixedUnder10Years: rateOf(rates, 'usury_mortgage_under_10y'),
  fixed10To20Years: rateOf(rates, 'usury_mortgage_10_20y'),
  fixed20YearsAndMore: rateOf(rates, 'usury_mortgage_20y_plus'),
  variable: rateOf(rates, 'usury_mortgage_variable'),
  bridge: rateOf(rates, 'usury_bridge_loan'),
});

export const consumerUsury = (rates: RatesSnapshot): ConsumerUsuryThresholds => ({
  upTo3000: rateOf(rates, 'usury_consumer_up_to_3000'),
  from3000To6000: rateOf(rates, 'usury_consumer_3000_6000'),
  over6000: rateOf(rates, 'usury_consumer_over_6000'),
});
