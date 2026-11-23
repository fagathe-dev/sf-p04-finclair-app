// =============================================================================
// CalculatorInterface — contrat commun des moteurs de calcul (spec §4.3)
// -----------------------------------------------------------------------------
// Un calculateur est pur : il ne lit ni le DOM, ni le réseau, ni l'horloge (la
// date de départ éventuelle est un paramètre). Il est donc testable unitairement
// et réutilisé tel quel en mode Compact comme en mode Plein Écran.
// =============================================================================

export interface CalculatorInterface<TInput, TOutput> {
  calculate(input: TInput): TOutput;
}

/** Seuils de l'usure immobiliers (taux fixe par tranche de durée, variable, relais), en % */
export interface MortgageUsuryThresholds {
  fixedUnder10Years: number | null;
  fixed10To20Years: number | null;
  fixed20YearsAndMore: number | null;
  variable?: number | null;
  bridge?: number | null;
}

/** Seuils de l'usure du crédit à la consommation par tranche de montant, en % */
export interface ConsumerUsuryThresholds {
  upTo3000: number | null;
  from3000To6000: number | null;
  over6000: number | null;
}

/**
 * Seuil de l'usure d'un prêt immobilier à taux fixe selon sa durée
 * (tranches Banque de France : moins de 10 ans, 10 à moins de 20 ans, 20 ans et plus).
 */
export const fixedMortgageUsuryThreshold = (
  thresholds: MortgageUsuryThresholds,
  durationYears: number,
): number | null => {
  if (durationYears < 10) return thresholds.fixedUnder10Years;
  if (durationYears < 20) return thresholds.fixed10To20Years;
  return thresholds.fixed20YearsAndMore;
};
