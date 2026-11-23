// =============================================================================
// RatesProvider — chargement typé des taux officiels pour les simulateurs
// -----------------------------------------------------------------------------
// Une seule requête par URL (data-rates-url, endpoint interne /api/rates : aucun
// appel externe depuis le navigateur). En cas d'échec, valeurs de repli signalées
// à l'utilisateur (snapshot.fallback = true).
// =============================================================================

export type RateKeyName =
  | 'livret_a'
  | 'ldds'
  | 'lep'
  | 'pel'
  | 'cel'
  | 'housing_loan_average'
  | 'usury_mortgage_under_10y'
  | 'usury_mortgage_10_20y'
  | 'usury_mortgage_20y_plus'
  | 'usury_mortgage_variable'
  | 'usury_bridge_loan'
  | 'usury_consumer_up_to_3000'
  | 'usury_consumer_3000_6000'
  | 'usury_consumer_over_6000'
  | 'legal_interest_rate'
  | 'inflation'
  | 'consumer_price_index';

export interface RateEntry {
  value: number;
  unit: string;
  period: string;
  source: string;
  series: string;
  label: string;
}

export interface RatesSnapshot {
  updatedAt: string | null;
  rates: Partial<Record<RateKeyName, RateEntry>>;
  /** true : taux officiels indisponibles, valeurs de repli utilisées */
  fallback: boolean;
}

/**
 * Valeurs de repli, utilisées uniquement si /api/rates est indisponible.
 * Elles ne remplacent pas les taux officiels : l'interface le signale.
 */
export const FALLBACK_RATES: Record<RateKeyName, number> = {
  livret_a: 1.7,
  ldds: 1.7,
  lep: 2.7,
  pel: 1.75,
  cel: 1.0,
  housing_loan_average: 3.2,
  usury_mortgage_under_10y: 5.0,
  usury_mortgage_10_20y: 5.5,
  usury_mortgage_20y_plus: 5.6,
  usury_mortgage_variable: 5.6,
  usury_bridge_loan: 5.9,
  usury_consumer_up_to_3000: 21,
  usury_consumer_3000_6000: 16,
  usury_consumer_over_6000: 9.5,
  legal_interest_rate: 4,
  inflation: 1,
  consumer_price_index: 100,
};

const cache = new Map<string, Promise<RatesSnapshot>>();

const isRateEntry = (value: unknown): value is RateEntry =>
  typeof value === 'object' && value !== null && typeof (value as RateEntry).value === 'number' && Number.isFinite((value as RateEntry).value);

const parse = (payload: unknown): RatesSnapshot => {
  const data = (payload ?? {}) as { updated_at?: unknown; rates?: Record<string, unknown> };
  const rates: Partial<Record<RateKeyName, RateEntry>> = {};

  for (const key of Object.keys(FALLBACK_RATES) as RateKeyName[]) {
    const entry = data.rates?.[key];
    if (isRateEntry(entry)) rates[key] = entry;
  }

  return {
    updatedAt: typeof data.updated_at === 'string' ? data.updated_at : null,
    rates,
    fallback: Object.keys(rates).length === 0,
  };
};

export const loadRates = (url: string): Promise<RatesSnapshot> => {
  const cached = cache.get(url);
  if (cached) return cached;

  const request = fetch(url, { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
    .then(parse)
    .catch((): RatesSnapshot => ({ updatedAt: null, rates: {}, fallback: true }));

  cache.set(url, request);
  return request;
};

/** Valeur d'un taux, ou sa valeur de repli */
export const rateOf = (snapshot: RatesSnapshot, key: RateKeyName): number => snapshot.rates[key]?.value ?? FALLBACK_RATES[key];

/** Vide le cache (tests) */
export const resetRatesCache = (): void => { cache.clear(); };
