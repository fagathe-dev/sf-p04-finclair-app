// =============================================================================
// ResultRenderer — Affichage d'un SimulationView (KPI, cartes de choix, alertes,
// graphique, tableau détaillé). Tout le texte passe par textContent : aucune
// donnée n'est injectée en HTML.
// =============================================================================

import { renderChart } from './ChartRenderer';
import { ChartTone, SimulationView } from './view';

type Attributes = Record<string, string | boolean | undefined>;

const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Attributes = {},
  ...children: Array<Node | string | null | undefined>
): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag);
  Object.entries(attributes).forEach(([name, value]) => {
    if (value === undefined || value === false) return;
    element.setAttribute(name, value === true ? '' : value);
  });
  children.forEach((child) => {
    if (child !== null && child !== undefined) element.append(child);
  });
  return element;
};

const ALERT_ICONS: Record<string, string> = {
  danger: 'ri-error-warning-line',
  warning: 'ri-alert-line',
  info: 'ri-information-line',
  success: 'ri-checkbox-circle-line',
};

const LEGEND_LABELS = (view: SimulationView): Array<{ label: string; tone: ChartTone; dashed?: boolean }> => {
  if (!view.chart) return [];
  return view.chart.kind === 'breakdown'
    ? view.chart.segments.map((s) => ({ label: s.label, tone: s.tone }))
    : view.chart.series.map((s) => ({ label: s.label, tone: s.tone, dashed: s.dashed }));
};

export interface RenderOptions {
  compact: boolean;
  onChoice?: (key: string, value: string) => void;
}

export const renderResults = (container: HTMLElement, view: SimulationView, options: RenderOptions): void => {
  const fragment = document.createDocumentFragment();
  const kpis = options.compact ? view.kpis.slice(0, 2) : view.kpis;

  // KPI principaux
  fragment.append(
    el(
      'div',
      { class: 'kpi-hero-grid' },
      ...kpis.map((kpi) =>
        el(
          'div',
          { class: `kpi-tile${kpi.highlight ? ' kpi-tile-highlight' : ''}${kpi.tone ? ` kpi-tone-${kpi.tone}` : ''}` },
          el(
            'span',
            { class: 'kpi-label' },
            kpi.label,
            kpi.glossary
              ? el('button', { type: 'button', class: 'fc-glossary-trigger glossary-term-icon', 'data-glossary': kpi.glossary, 'data-glossary-url': `/glossaire/${kpi.glossary}/`, 'aria-label': `Définition : ${kpi.label}` }, '?')
              : null,
          ),
          el('span', { class: 'kpi-value tabular' }, kpi.value),
          kpi.sub || kpi.badge
            ? el(
                'span',
                { class: 'kpi-sub tabular' },
                kpi.badge ? el('span', { class: `comfort-badge comfort-${kpi.badge.tone}` }, kpi.badge.label) : null,
                kpi.sub ?? null,
              )
            : null,
        ),
      ),
    ),
  );

  // Cartes de choix (ex. comparatif 15 / 20 / 25 ans)
  if (view.choices) {
    const group = view.choices;
    fragment.append(
      el(
        'div',
        { class: 'choice-block' },
        el(
          'div',
          { class: 'control-header' },
          el('span', { class: 'control-label control-label-strong' }, group.label),
          group.hint ? el('span', { class: `control-hint tabular hint-${group.hint.tone}` }, group.hint.text) : null,
        ),
        el(
          'div',
          { class: 'duration-cards-grid', role: 'group', 'aria-label': group.label },
          ...group.items.map((item) => {
            const button = el(
              'button',
              { type: 'button', class: `duration-card tabular${item.tone ? ` duration-tone-${item.tone}` : ''}`, 'aria-pressed': String(item.selected) },
              el('span', { class: 'duration-head' }, el('span', { class: 'duration-years' }, item.title), item.tag ? el('span', { class: 'duration-tag' }, item.tag) : null),
              el('span', { class: 'duration-cap' }, item.amount),
              el('span', { class: 'duration-meta' }, ...item.meta.flatMap((line, index) => (index === 0 ? [line] : [el('br'), line]))),
            );
            button.addEventListener('click', () => options.onChoice?.(group.key, item.value));
            return button;
          }),
        ),
      ),
    );
  }

  // Alertes (usure, plafonds, éligibilité…)
  view.alerts.forEach((alert) => { fragment.append(
      el(
        'div',
        { class: `fc-alert fc-alert-${alert.tone}`, role: alert.tone === 'danger' ? 'alert' : 'status' },
        el('i', { class: ALERT_ICONS[alert.tone] ?? 'ri-information-line', 'aria-hidden': 'true' }),
        el('p', {}, alert.message),
      ),
    ); },
  );

  // Graphique
  if (view.chart && !options.compact) {
    fragment.append(
      el(
        'figure',
        { class: 'chart-box' },
        el(
          'figcaption',
          { class: 'chart-header' },
          el('span', { class: 'chart-title' }, view.chart.title),
          el(
            'span',
            { class: 'chart-legend tabular' },
            ...LEGEND_LABELS(view).map((item) =>
              el('span', {}, el('i', { class: `legend-dot chart-tone-${item.tone}${item.dashed ? ' is-dashed' : ''}`, 'aria-hidden': 'true' }), item.label),
            ),
          ),
        ),
        el('div', { class: 'svg-chart-wrap' }, renderChart(view.chart)),
      ),
    );
  }

  // Tableau détaillé (amortissement, projection)
  if (view.table && !options.compact) {
    const table = view.table;
    const numeric = new Set(table.numeric ?? []);
    fragment.append(
      el(
        'details',
        { class: 'result-table' },
        el('summary', { class: 'pill-btn' }, el('i', { class: 'ri-table-line', 'aria-hidden': 'true' }), ` ${table.caption}`),
        el(
          'div',
          { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': table.caption },
          el(
            'table',
            { class: 'fc-table tabular' },
            el('caption', { class: 'visually-hidden' }, table.caption),
            el('thead', {}, el('tr', {}, ...table.headers.map((header, index) => el('th', { scope: 'col', class: numeric.has(index) ? 'is-numeric' : undefined }, header)))),
            el(
              'tbody',
              {},
              ...table.rows.map((row) =>
                el('tr', {}, ...row.map((cell, index) => (index === 0 ? el('th', { scope: 'row' }, cell) : el('td', { class: numeric.has(index) ? 'is-numeric' : undefined }, cell)))),
              ),
            ),
          ),
        ),
      ),
    );
  }

  (view.notes ?? []).forEach((note) => { fragment.append(el('p', { class: 'control-hint' }, note)); });

  container.replaceChildren(fragment);
};
