// =============================================================================
// theme_switcher.ts — Mode d'affichage auto | clair | sombre (→ public/js/theme_switcher.js)
// -----------------------------------------------------------------------------
// Chargé dans le <head> en script classique BLOQUANT (pas de type="module") :
// le thème est appliqué avant le premier rendu, sans flash clair → sombre.
// Pour rester un script autonome, ce fichier n'importe et n'exporte rien.
//
// - Sombre par défaut : sans préférence enregistrée, « dark » est mémorisé.
// - Même clé (ds-theme) et mêmes valeurs ('auto' | 'light' | 'dark') que
//   services/theme.ts du design system.
// - Segmented control [data-theme-switcher] (options [data-value] role="radio") :
//   clic ou flèches (via l'événement ds:change du design system) → mode choisi.
// - En mode auto, le thème suit le réglage de l'appareil en direct.
// =============================================================================

(() => {
  const STORAGE_KEY = 'ds-theme';
  const DEFAULT_MODE: Mode = 'dark';
  const THEME_COLORS: Record<Theme, string> = { light: '#f5f5f4', dark: '#0c0a09' };

  type Mode = 'auto' | 'light' | 'dark';
  type Theme = 'light' | 'dark';

  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  const isMode = (value: unknown): value is Mode => value === 'auto' || value === 'light' || value === 'dark';

  const readMode = (): Mode => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (isMode(stored)) return stored;
      localStorage.setItem(STORAGE_KEY, DEFAULT_MODE);
    } catch {
      // Stockage indisponible (navigation privée stricte) : mode par défaut
    }
    return DEFAULT_MODE;
  };

  const resolve = (mode: Mode): Theme => (mode === 'dark' || (mode === 'auto' && systemDark.matches) ? 'dark' : 'light');

  const apply = (mode: Mode): void => {
    const theme = resolve(mode);
    document.documentElement.setAttribute('data-ui-theme', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
  };

  const syncSwitchers = (mode: Mode): void => {
    document.querySelectorAll<HTMLElement>('[data-theme-switcher] [data-value]').forEach((option) => {
      const checked = option.dataset.value === mode;
      option.setAttribute('aria-checked', String(checked));
      option.tabIndex = checked ? 0 : -1;
    });
  };

  const setMode = (mode: Mode): void => {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Préférence non mémorisée : le thème s'applique quand même à la page
    }
    apply(mode);
    syncSwitchers(mode);
    document.dispatchEvent(new CustomEvent('ds:theme-change', { detail: { mode, theme: resolve(mode) } }));
  };

  // 1. Avant le premier rendu
  apply(readMode());

  // 2. Interactions, une fois le DOM prêt (délégation : un seul écouteur par événement)
  document.addEventListener('DOMContentLoaded', () => {
    syncSwitchers(readMode());

    document.addEventListener('click', (event) => {
      const option = (event.target as Element | null)?.closest<HTMLElement>('[data-theme-switcher] [data-value]');
      if (option && isMode(option.dataset.value)) setMode(option.dataset.value);
    });

    // Navigation clavier gérée par le segmented control du design system
    document.addEventListener('ds:change', (event) => {
      const target = event.target as Element | null;
      const value = (event as CustomEvent<{ value?: string } | null>).detail?.value;
      if (target?.closest('[data-theme-switcher]') && isMode(value)) setMode(value);
    });

    // Mode auto : suit le réglage de l'appareil
    systemDark.addEventListener('change', () => {
      if (readMode() === 'auto') apply('auto');
    });

    // Synchronisation entre onglets
    window.addEventListener('storage', (event) => {
      if (event.key !== STORAGE_KEY) return;
      const mode = isMode(event.newValue) ? event.newValue : DEFAULT_MODE;
      apply(mode);
      syncSwitchers(mode);
    });
  });
})();
