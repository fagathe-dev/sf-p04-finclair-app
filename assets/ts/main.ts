// =============================================================================
// main.ts — Point d'entrée de l'application (→ public/js/main.js)
// -----------------------------------------------------------------------------
// Chargé après le main.js du design system (CDN), qui gère les interactions
// génériques (data-ds-toggle, data-ds-dismiss, accordéons…). Le thème est géré
// par theme_switcher.ts (script du <head>).
//
// calculators/  moteurs de calcul purs (CalculatorInterface<TInput, TOutput>, zéro DOM)
// ui/           hydratation des simulateurs, graphiques SVG, glossaire, contact, navigation
// =============================================================================

import { QuizModalController } from './quiz/QuizModalController';
import { initContactForm } from './ui/ContactFormUI';
import { initGlossaryModal } from './ui/GlossaryModal';
import { initNavToggle, initTabs } from './ui/Navigation';
import { SimulatorMount } from './ui/SimulatorMount';

const initApp = (): void => {
  initNavToggle();
  initTabs();
  initGlossaryModal();
  initContactForm();
  SimulatorMount.mountAll();
  QuizModalController.initAll();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
