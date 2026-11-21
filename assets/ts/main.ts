// =============================================================================
// main.ts — Point d'entrée de l'application (→ public/js/main.js)
// -----------------------------------------------------------------------------
// Chargé après le main.js du design system (CDN), qui gère déjà les interactions
// génériques (data-ds-toggle, data-ds-dismiss, <dialog>, thème, presse-papier) :
// ne pas les réinitialiser ici.
//
// calculators/  moteurs de calcul purs (CalculatorInterface<TInput, TOutput>, zéro DOM)
// ui/           contrôleurs DOM (SimulatorMount, ChartRenderer, GlossaryModal, ContactFormUI)
// pages/*.ts    un point d'entrée par page qui a besoin de JS spécifique (→ public/js/pages/)
// =============================================================================

const initApp = (): void => {
  // Initialisations à brancher au fil des features (montage des simulateurs…)
};

document.addEventListener('DOMContentLoaded', initApp);
