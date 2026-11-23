// =============================================================================
// SimulatorMount — Hydratation des conteneurs [data-simulator] (spec §4.3)
// -----------------------------------------------------------------------------
// - lit data-simulator, data-mode, data-rates-url, data-full-url ;
// - synchronise champs numériques ↔ curseurs, pilules segmentées ↔ input caché ;
// - recalcule à chaque saisie (requestAnimationFrame) et rend les résultats ;
// - persiste les paramètres dans la query string (Plein Écran) ou dans le lien
//   « Ouvrir le simulateur détaillé » (Compact) ; partage par copie (core-ts).
// =============================================================================

import { copyToClipboard } from 'core-ts';
import { date } from './format';
import { RatesSnapshot, loadRates } from './RatesProvider';
import { renderResults } from './ResultRenderer';
import { FormValues, SIMULATORS, SimulatorDefinition } from './simulators';

const MOUNTED = 'simulatorReady';

type FieldElement = HTMLInputElement;

export class SimulatorMount {
  private readonly form: HTMLFormElement;
  private readonly results: HTMLElement;
  private readonly compact: boolean;
  private readonly initial: Record<string, string>;
  private ui: Record<string, string> = {};
  private rates: RatesSnapshot | null = null;
  private frame = 0;
  private touched = false;

  constructor(
    private readonly root: HTMLElement,
    private readonly definition: SimulatorDefinition,
  ) {
    this.form = root.querySelector<HTMLFormElement>('[data-simulator-form]') as HTMLFormElement;
    this.results = root.querySelector<HTMLElement>('[data-simulator-results]') as HTMLElement;
    this.compact = root.dataset.mode === 'compact';
    this.initial = this.readRawValues();
  }

  static mountAll(scope: ParentNode = document): SimulatorMount[] {
    const mounts: SimulatorMount[] = [];
    scope.querySelectorAll<HTMLElement>('[data-simulator]').forEach((root) => {
      const definition = SIMULATORS[root.dataset.simulator ?? ''];
      if (!definition || root.dataset[MOUNTED] || !root.querySelector('[data-simulator-form]')) return;
      root.dataset[MOUNTED] = 'true';
      const mount = new SimulatorMount(root, definition);
      void mount.init();
      mounts.push(mount);
    });
    return mounts;
  }

  async init(): Promise<void> {
    this.bindFields();
    this.bindActions();
    this.rates = await loadRates(this.root.dataset.ratesUrl ?? '/api/rates');
    this.showRateIndicator();
    this.compute();
  }

  // ---------------------------------------------------------------------------
  // Champs
  // ---------------------------------------------------------------------------

  private inputs(): FieldElement[] {
    return [...this.form.querySelectorAll<FieldElement>('[data-simulator-input]')];
  }

  private readRawValues(): Record<string, string> {
    const values: Record<string, string> = {};
    this.inputs().forEach((input) => {
      values[input.name] = input.type === 'checkbox' ? (input.checked ? '1' : '0') : input.value;
    });
    return values;
  }

  private bindFields(): void {
    // Saisie numérique → curseur associé
    this.form.addEventListener('input', (event) => {
      const target = event.target as HTMLInputElement;
      if (target.matches('[data-slider-for]')) {
        const field = this.field(target.dataset.sliderFor ?? '');
        if (field) field.value = target.value;
      } else if (target.matches('input[type="number"]')) {
        this.syncSlider(target);
      }
      this.touched = true;
      this.schedule();
    });

    // À la sortie du champ : valeur bornée au min / max
    this.form.addEventListener('change', (event) => {
      const target = event.target as HTMLInputElement;
      if (target.matches('input[type="number"]')) {
        this.clampNumber(target);
        this.syncSlider(target);
      }
      this.touched = true;
      this.schedule();
    });

    // Pilules segmentées (aria-pressed) → input caché
    this.form.querySelectorAll<HTMLElement>('[data-choice-group]').forEach((group) => {
      group.addEventListener('click', (event) => {
        const pill = (event.target as Element).closest<HTMLButtonElement>('[data-choice-value]');
        if (!pill) return;
        this.selectChoice(group, pill.dataset.choiceValue ?? '');
        this.touched = true;
        this.schedule();
      });
    });

    // Pas de rechargement si la touche Entrée soumet le formulaire
    this.form.addEventListener('submit', (event) => { event.preventDefault(); });
  }

  private field(name: string): FieldElement | null {
    return this.form.querySelector<FieldElement>(`[data-simulator-input][name="${CSS.escape(name)}"]`);
  }

  private syncSlider(input: HTMLInputElement): void {
    const slider = this.form.querySelector<HTMLInputElement>(`[data-slider-for="${CSS.escape(input.name)}"]`);
    if (!slider || input.value === '') return;
    slider.value = String(Math.min(Number(slider.max), Math.max(Number(slider.min), Number(input.value))));
  }

  private clampNumber(input: HTMLInputElement): void {
    const value = Number(input.value);
    if (input.value === '' || !Number.isFinite(value)) {
      input.value = this.initial[input.name] ?? (input.min !== '' ? input.min : '0');
      return;
    }
    const min = input.min === '' ? -Infinity : Number(input.min);
    const max = input.max === '' ? Infinity : Number(input.max);
    if (value < min || value > max) input.value = String(Math.min(max, Math.max(min, value)));
  }

  private selectChoice(group: HTMLElement, value: string): void {
    group.querySelectorAll<HTMLElement>('[data-choice-value]').forEach((pill) => {
      pill.setAttribute('aria-pressed', String(pill.dataset.choiceValue === value));
    });
    const input = this.field(group.dataset.choiceGroup ?? '');
    if (input) input.value = value;
  }

  // ---------------------------------------------------------------------------
  // Actions : partage, réinitialisation
  // ---------------------------------------------------------------------------

  private bindActions(): void {
    this.root.querySelector<HTMLButtonElement>('[data-simulator-share]')?.addEventListener('click', () => void this.share());
    this.root.querySelector<HTMLButtonElement>('[data-simulator-reset]')?.addEventListener('click', () => { this.reset(); });
  }

  private async share(): Promise<void> {
    const url = `${window.location.origin}${window.location.pathname}?${this.query()}`;
    const result = await copyToClipboard(url, { showFeedback: false });
    this.feedback(result.success ? 'Lien copié dans le presse-papier !' : 'Copie impossible : copiez l\'adresse de la page.');
  }

  private reset(): void {
    this.inputs().forEach((input) => {
      const value = this.initial[input.name] ?? '';
      if (input.type === 'checkbox') input.checked = value === '1';
      else input.value = value;
      if (input.type === 'number') this.syncSlider(input);
    });
    this.form.querySelectorAll<HTMLElement>('[data-choice-group]').forEach((group) => {
      this.selectChoice(group, this.initial[group.dataset.choiceGroup ?? ''] ?? '');
    });
    this.ui = {};
    this.touched = true;
    this.compute();
    this.feedback('Paramètres réinitialisés.');
  }

  private feedback(message: string): void {
    const element = this.root.querySelector<HTMLElement>('[data-simulator-feedback]');
    if (!element) return;
    element.textContent = message;
    element.classList.add('visible');
    window.setTimeout(() => { element.classList.remove('visible'); }, 2500);
  }

  // ---------------------------------------------------------------------------
  // Calcul et rendu
  // ---------------------------------------------------------------------------

  private schedule(): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => { this.compute(); });
  }

  private compute(): void {
    if (!this.rates) return;

    const view = this.definition.compute({
      values: new FormValues(this.readRawValues()),
      rates: this.rates,
      ui: this.ui,
      compact: this.compact,
      today: new Date(),
    });

    if (this.rates.fallback) {
      view.alerts.unshift({ tone: 'warning', message: 'Taux officiels momentanément indisponibles : le calcul utilise des valeurs de repli indicatives.' });
    }

    renderResults(this.results, view, {
      compact: this.compact,
      onChoice: (key, value) => {
        this.ui = { ...this.ui, [key]: value };
        this.compute();
        this.results.querySelector<HTMLElement>(`[aria-pressed="true"]`)?.focus();
      },
    });

    this.persist();
  }

  private query(): string {
    return new URLSearchParams(this.readRawValues()).toString();
  }

  private persist(): void {
    const query = this.query();

    const open = this.root.querySelector<HTMLAnchorElement>('[data-simulator-open]');
    if (open && this.root.dataset.fullUrl) open.href = `${this.root.dataset.fullUrl}?${query}`;

    // Plein Écran : l'adresse de la page reflète le scénario (après une saisie seulement)
    if (!this.compact && this.touched) {
      window.history.replaceState(window.history.state, '', `${window.location.pathname}?${query}`);
    }
  }

  private showRateIndicator(): void {
    const pill = this.root.querySelector<HTMLElement>('[data-rate-indicator]');
    if (!pill || !this.rates || !this.definition.rateIndicator) return;

    const label = this.definition.rateIndicator(this.rates);
    pill.textContent = this.rates.fallback ? `${label} (valeur de repli)` : `Référentiel officiel : ${label}`;
    if (this.rates.updatedAt) pill.title = `Mise à jour le ${date(this.rates.updatedAt)}`;
    pill.hidden = false;
  }
}
