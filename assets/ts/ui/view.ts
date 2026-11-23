// =============================================================================
// view.ts — Modèle de vue des résultats, indépendant du simulateur
// -----------------------------------------------------------------------------
// Chaque adaptateur (ui/simulators/*.ts) transforme la sortie d'un calculateur
// en SimulationView ; ResultRenderer l'affiche de manière homogène.
// =============================================================================

export type Tone = 'neutral' | 'primary' | 'secondary' | 'info' | 'success' | 'warning' | 'danger';

export interface KpiView {
  label: string;
  value: string;
  sub?: string;
  highlight?: boolean;
  tone?: Tone;
  badge?: { label: string; tone: Tone };
  glossary?: string;
}

export interface ChoiceView {
  value: string;
  title: string;
  tag?: string;
  amount: string;
  meta: string[];
  selected: boolean;
  tone?: Tone;
}

export interface ChoiceGroupView {
  /** Clé de l'état d'interface modifiée au clic (ex. selectedYears) */
  key: string;
  label: string;
  hint?: { text: string; tone: Tone };
  items: ChoiceView[];
}

export interface AlertView {
  tone: Exclude<Tone, 'neutral' | 'primary' | 'secondary'>;
  message: string;
}

export type ChartTone = 'primary' | 'secondary' | 'info' | 'warning' | 'success' | 'tertiary' | 'muted';

export interface BreakdownChartView {
  kind: 'breakdown';
  title: string;
  segments: Array<{ label: string; value: number; tone: ChartTone }>;
}

export interface AreaChartView {
  kind: 'area';
  title: string;
  startLabel: string;
  endLabel: string;
  series: Array<{ label: string; tone: ChartTone; values: number[]; dashed?: boolean; area?: boolean }>;
}

export type ChartView = BreakdownChartView | AreaChartView;

export interface TableView {
  caption: string;
  headers: string[];
  rows: string[][];
  /** Index des colonnes numériques (alignées à droite) */
  numeric?: number[];
}

export interface SimulationView {
  kpis: KpiView[];
  choices?: ChoiceGroupView;
  alerts: AlertView[];
  chart?: ChartView;
  table?: TableView;
  notes?: string[];
}
