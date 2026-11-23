// =============================================================================
// ChartRenderer — Graphiques SVG légers et responsives (spec §4.2)
// -----------------------------------------------------------------------------
// - breakdown : barre de répartition (ex. capital / intérêts / assurance)
// - area      : courbes d'évolution (ex. capital versé vs intérêts cumulés)
// Les couleurs viennent du CSS (classes .chart-tone-*) : thème clair / sombre et
// impression sont gérés par les tokens, jamais par des couleurs en dur ici.
// =============================================================================

import { AreaChartView, BreakdownChartView, ChartTone } from './view';
import { eur } from './format';

const SVG_NS = 'http://www.w3.org/2000/svg';

const svgEl = <K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Record<string, string | number> = {},
): SVGElementTagNameMap[K] => {
  const element = document.createElementNS(SVG_NS, tag);
  Object.entries(attributes).forEach(([name, value]) => { element.setAttribute(name, String(value)); });
  return element;
};

const text = (content: string, attributes: Record<string, string | number>): SVGTextElement => {
  const node = svgEl('text', attributes);
  node.textContent = content;
  return node;
};

const toneClass = (tone: ChartTone): string => `chart-tone-${tone}`;

export const renderBreakdownChart = (chart: BreakdownChartView): SVGSVGElement => {
  const width = 520;
  const x0 = 20;
  const barWidth = width - 2 * x0;
  const total = Math.max(1, chart.segments.reduce((sum, segment) => sum + Math.max(0, segment.value), 0));
  const columns = Math.max(1, chart.segments.length);

  const svg = svgEl('svg', { viewBox: `0 0 ${width} 112`, role: 'img', class: 'fc-chart fc-chart-breakdown' });
  svg.setAttribute(
    'aria-label',
    `${chart.title} : ${chart.segments.map((s) => `${s.label} ${eur(s.value)} (${Math.round((s.value / total) * 100)} %)`).join(', ')}`,
  );

  const clipId = `clip-${Math.random().toString(36).slice(2, 9)}`;
  const defs = svgEl('defs');
  const clip = svgEl('clipPath', { id: clipId });
  clip.append(svgEl('rect', { x: x0, y: 14, width: barWidth, height: 28, rx: 14 }));
  defs.append(clip);
  svg.append(defs, svgEl('rect', { x: x0, y: 14, width: barWidth, height: 28, rx: 14, class: 'chart-track' }));

  const bars = svgEl('g', { 'clip-path': `url(#${clipId})` });
  let x = x0;
  chart.segments.forEach((segment) => {
    const w = (Math.max(0, segment.value) / total) * barWidth;
    bars.append(svgEl('rect', { x: x.toFixed(2), y: 14, width: w.toFixed(2), height: 28, class: `chart-fill ${toneClass(segment.tone)}` }));
    x += w;
  });
  svg.append(bars);

  const legend = svgEl('g', { transform: `translate(${x0}, 64)` });
  chart.segments.forEach((segment, index) => {
    const lx = (index * barWidth) / columns;
    const share = Math.round((Math.max(0, segment.value) / total) * 100);
    legend.append(
      text(`${eur(segment.value)} (${share} %)`, { x: lx.toFixed(1), y: 12, class: 'chart-value' }),
      text(segment.label, { x: lx.toFixed(1), y: 29, class: 'chart-label' }),
    );
  });
  svg.append(legend);

  return svg;
};

export const renderAreaChart = (chart: AreaChartView): SVGSVGElement => {
  const width = 520;
  const height = 170;
  const pad = { left: 16, right: 16, top: 18, bottom: 26 };
  const plotWidth = width - pad.left - pad.right;
  const plotHeight = height - pad.top - pad.bottom;
  const length = Math.max(...chart.series.map((s) => s.values.length), 2);
  const max = Math.max(100, ...chart.series.flatMap((s) => s.values)) * 1.06;

  const x = (index: number): number => pad.left + (index / (length - 1)) * plotWidth;
  const y = (value: number): number => pad.top + plotHeight - (Math.max(0, value) / max) * plotHeight;
  const baseline = pad.top + plotHeight;

  const svg = svgEl('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', class: 'fc-chart fc-chart-area' });
  svg.setAttribute(
    'aria-label',
    `${chart.title} : ${chart.series.map((s) => `${s.label} ${eur(s.values.at(-1) ?? 0)}`).join(', ')} (${chart.endLabel})`,
  );

  [0, 0.5].forEach((ratio) => { svg.append(svgEl('line', { x1: pad.left, x2: width - pad.right, y1: pad.top + plotHeight * ratio, y2: pad.top + plotHeight * ratio, class: 'chart-grid' })); },
  );
  svg.append(svgEl('line', { x1: pad.left, x2: width - pad.right, y1: baseline, y2: baseline, class: 'chart-axis' }));

  chart.series.forEach((serie) => {
    const coords = serie.values.map((value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`);
    if (coords.length < 2) return;

    if (serie.area) {
      const last = x(serie.values.length - 1).toFixed(1);
      svg.append(svgEl('path', { d: `M ${pad.left},${baseline} L ${coords.join(' L ')} L ${last},${baseline} Z`, class: `chart-area ${toneClass(serie.tone)}` }));
    }
    svg.append(svgEl('polyline', { points: coords.join(' '), class: `chart-line ${toneClass(serie.tone)}${serie.dashed ? ' is-dashed' : ''}` }));
  });

  const main = chart.series[0];
  if (main && main.values.length > 0) {
    const lastIndex = main.values.length - 1;
    svg.append(svgEl('circle', { cx: x(lastIndex).toFixed(1), cy: y(main.values[lastIndex] ?? 0).toFixed(1), r: 4.5, class: `chart-dot ${toneClass(main.tone)}` }));
  }

  svg.append(
    text(chart.startLabel, { x: pad.left, y: height - 6, class: 'chart-label' }),
    text(chart.endLabel, { x: width - pad.right, y: height - 6, 'text-anchor': 'end', class: 'chart-label' }),
  );

  return svg;
};

export const renderChart = (chart: BreakdownChartView | AreaChartView): SVGSVGElement =>
  chart.kind === 'breakdown' ? renderBreakdownChart(chart) : renderAreaChart(chart);
