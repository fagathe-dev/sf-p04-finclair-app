// =============================================================================
// Navigation — menu mobile de la barre fixe et onglets ARIA (tablist)
// =============================================================================

/** Bouton [data-nav-toggle] : ouvre / ferme #main-nav sur petit écran */
export const initNavToggle = (): void => {
  document.querySelectorAll<HTMLButtonElement>('[data-nav-toggle]').forEach((button) => {
    const nav = document.getElementById(button.getAttribute('aria-controls') ?? '');
    if (!nav) return;

    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
      nav.classList.toggle('is-open', open);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        button.setAttribute('aria-expanded', 'false');
        button.focus();
      }
    });
  });
};

/**
 * Onglets [data-tabs] : role="tablist" / "tab" / "tabpanel", tabulation itinérante,
 * flèches gauche / droite, Début / Fin (motif WAI-ARIA Tabs, activation automatique).
 */
export const initTabs = (): void => {
  document.querySelectorAll<HTMLElement>('[data-tabs]').forEach((root) => {
    const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];

    const select = (tab: HTMLButtonElement, focus = false): void => {
      tabs.forEach((item) => {
        const selected = item === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
        const panel = document.getElementById(item.getAttribute('aria-controls') ?? '');
        if (panel) panel.hidden = !selected;
      });
      if (focus) tab.focus();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => { select(tab); });
      tab.addEventListener('keydown', (event) => {
        const targets: Record<string, number> = {
          ArrowRight: (index + 1) % tabs.length,
          ArrowLeft: (index - 1 + tabs.length) % tabs.length,
          Home: 0,
          End: tabs.length - 1,
        };
        const next = targets[event.key];
        if (next === undefined) return;
        event.preventDefault();
        select(tabs[next] as HTMLButtonElement, true);
      });
    });
  });
};
