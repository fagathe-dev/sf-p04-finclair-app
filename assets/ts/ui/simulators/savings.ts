// =============================================================================
// Adaptateurs des démonstrateurs d'épargne : économies mensuelles, livrets et
// PEL/CEL (brut vs net), intérêts composés et inflation, objectif d'épargne
// =============================================================================

import { CompoundInterestCalculator, InvestmentProfile, PROFILE_RETURNS } from '@calculators/CompoundInterestCalculator';
import { LivretFortnightCalculator, PFU_RATE, SAVINGS_PRODUCTS, SavingsFortnightOutput, SavingsProduct } from '@calculators/LivretFortnightCalculator';
import { PelCelCalculator } from '@calculators/PelCelCalculator';
import { SavingsGoalCalculator } from '@calculators/SavingsGoalCalculator';
import { SavingsImpactCalculator } from '@calculators/SavingsImpactCalculator';
import { eur, months, pct, years } from '../format';
import { rateOf } from '../RatesProvider';
import { AlertView, ChartTone, KpiView } from '../view';
import { SimulatorDefinition } from './types';

const isProduct = (value: string): value is SavingsProduct => value in SAVINGS_PRODUCTS;
const isProfile = (value: string): value is InvestmentProfile => value in PROFILE_RETURNS;

const PROFILE_LABELS: Record<InvestmentProfile, string> = { prudent: 'Prudent', balanced: 'Équilibré', dynamic: 'Dynamique' };
const PROFILE_TONES: Record<InvestmentProfile, ChartTone> = { prudent: 'info', balanced: 'primary', dynamic: 'tertiary' };

/** Garde un point sur n pour un graphique lisible */
const sample = <T>(points: T[], max = 40): T[] => {
  if (points.length <= max) return points;
  const step = Math.ceil(points.length / max);
  return points.filter((_, index) => index % step === 0 || index === points.length - 1);
};

export const savingsImpact: SimulatorDefinition = {
  rateIndicator: (rates) => `Livret A : ${pct(rateOf(rates, 'livret_a'))} net`,
  compute({ values, today }) {
    const monthly = ['insurance_saving', 'energy_saving', 'telecom_saving', 'bank_fees_saving', 'other_saving']
      .map((name) => Math.max(0, values.number(name)))
      .reduce((sum, value) => sum + value, 0);
    const result = new SavingsImpactCalculator().calculate({ monthlySaving: monthly, ratePct: values.number('savings_rate'), startDate: today });
    const tenYears = result.horizons.at(-1);

    return {
      kpis: [
        { label: 'Économie mensuelle', value: eur(result.monthlySaving), sub: `soit ${eur(result.annualSaving)} par an`, highlight: true },
        {
          label: 'Placée 10 ans sur un livret',
          value: eur(tenYears?.onSavingsAccount ?? 0),
          sub: `dont ${eur(tenYears?.interest ?? 0)} d'intérêts exonérés`,
          tone: 'success',
          glossary: 'interets-composes',
        },
      ],
      choices: {
        key: 'impactHorizon',
        label: 'Ce que représente cet effort dans le temps',
        items: result.horizons.map((horizon) => ({
          value: String(horizon.years),
          title: years(horizon.years),
          amount: eur(horizon.onSavingsAccount),
          meta: [`Sur le compte courant : ${eur(horizon.onCurrentAccount)}`, `Intérêts du livret : + ${eur(horizon.interest)}`],
          selected: horizon.years === 10,
        })),
      },
      alerts: result.monthlySaving === 0
        ? [{ tone: 'info', message: 'Indiquez les économies que vous pensez réaliser sur chaque poste de dépenses : renégocier une assurance ou une box rapporte souvent 10 à 30 € par mois.' }]
        : [],
      chart: {
        kind: 'breakdown',
        title: 'Sur 10 ans : effort cumulé et intérêts du livret',
        segments: [
          { label: 'Économies cumulées', value: tenYears?.onCurrentAccount ?? 0, tone: 'primary' },
          { label: 'Intérêts du livret', value: tenYears?.interest ?? 0, tone: 'success' },
        ],
      },
      notes: ['Versements en fin de mois sur un livret réglementé (règle des quinzaines, plafond du Livret A).'],
    };
  },
};

export const savingsLivretsPel: SimulatorDefinition = {
  rateIndicator: (rates) => `Livret A ${pct(rateOf(rates, 'livret_a'))} net • PEL ${pct(rateOf(rates, 'pel'))} brut`,
  compute({ values, rates, today }) {
    const rawProduct = values.string('product', 'livret_a');
    const product: SavingsProduct = isProduct(rawProduct) ? rawProduct : 'livret_a';
    const horizon = values.number('horizon_months', 60);
    const rules = SAVINGS_PRODUCTS[product];
    const ratePct = rateOf(rates, product);
    const base = { ratePct, initial: values.number('initial'), monthly: values.number('monthly'), horizonMonths: horizon, startDate: today };

    // PEL / CEL : calculateur dédié (brut vs net, PEL au jour le jour) ; livrets : quinzaines
    const pelCel = product === 'pel' || product === 'cel' ? new PelCelCalculator().calculate({ ...base, product }) : null;
    const result: SavingsFortnightOutput =
      pelCel ?? new LivretFortnightCalculator().calculate({ ...base, product, rfr: values.number('rfr'), taxShares: values.number('tax_shares', 1) });
    const netRatePct = pelCel?.netRatePct ?? ratePct;

    const alerts: AlertView[] = (pelCel?.warnings ?? []).map((message) => ({ tone: 'warning', message }));
    if (result.ceilingReachedMonth !== null) {
      alerts.push({
        tone: 'warning',
        message:
          result.ceilingReachedMonth === 0
            ? `Plafond légal du ${rules.label} (${eur(rules.ceiling)}) atteint dès le départ : les versements supplémentaires sont bloqués, mais les intérêts continuent de se capitaliser au-delà du plafond.`
            : `Plafond de versement (${eur(rules.ceiling)}) atteint au ${result.ceilingReachedMonth}e mois : les versements s'arrêtent, les intérêts continuent de composer au-delà du plafond.`,
      });
    }
    if (result.lepEligible === false) {
      alerts.push({ tone: 'danger', message: `Revenu fiscal de référence au-dessus du plafond du LEP (${eur(result.lepRfrLimit ?? 0)} pour ce nombre de parts) : vous n'êtes pas éligible.` });
    } else if (result.lepEligible === true) {
      alerts.push({ tone: 'success', message: `Éligible au LEP : revenu fiscal de référence sous le plafond de ${eur(result.lepRfrLimit ?? 0)}.` });
    }
    if (pelCel) {
      const livretA = rateOf(rates, 'livret_a');
      alerts.push({
        tone: 'info',
        message:
          `Le taux de ${pct(ratePct)} du ${rules.label} est un taux brut : les intérêts subissent le PFU de 30 % (12,8 % d'impôt et 17,2 % de prélèvements sociaux). ` +
          `Sur 100 € d'intérêts bruts, vous percevez 70 €, soit ${pct(netRatePct)} net. Le Livret A (${pct(livretA)}) est exonéré : son taux est déjà net, ` +
          (livretA >= netRatePct ? `ici plus rémunérateur que le ${rules.label}.` : `ici moins rémunérateur que le ${rules.label}.`),
      });
    }

    const horizonLabel = horizon === 6 ? '6 mois' : months(horizon);
    const points = sample(result.points);
    const interestSub = pelCel
      ? `${eur(result.interestGross)} bruts − ${eur(result.taxes)} de PFU (30 %) • ${pelCel.method === 'daily' ? 'calculés au jour le jour, capitalisés au 31/12' : 'calculés par quinzaine, capitalisés au 31/12'}`
      : result.pendingInterest > 0
        ? 'Exonérés, calculés par quinzaine, versés au 31/12'
        : 'Exonérés, calculés par quinzaine et capitalisés';

    // Tuile Taux : brut ET net, pour ne jamais confondre avec les livrets exonérés
    const rateKpi: KpiView = pelCel
      ? { label: 'Taux', value: `${pct(ratePct)} brut`, sub: `soit ${pct(netRatePct)} net après PFU de 30 %`, glossary: 'taux-brut-net' }
      : { label: 'Taux', value: `${pct(ratePct)} net`, sub: 'Exonéré d\'impôt : taux brut = taux net', glossary: 'taux-brut-net' };

    return {
      kpis: [
        { label: `Capital projeté à ${horizonLabel}`, value: eur(result.finalBalance), sub: `dont ${eur(result.deposited)} de capital versé`, highlight: true },
        { label: 'Intérêts nets perçus', value: `+ ${eur(result.interestNet)}`, sub: interestSub, tone: 'success', glossary: pelCel ? 'pfu' : 'quinzaine' },
        rateKpi,
        { label: 'Plafond légal des versements', value: eur(rules.ceiling) },
      ],
      alerts,
      chart: {
        kind: 'area',
        title: 'Trajectoire : capital versé vs intérêts cumulés',
        startLabel: 'Départ',
        endLabel: `${horizonLabel} (${eur(result.finalBalance)})`,
        series: [
          { label: 'Capital + intérêts nets', tone: 'success', values: points.map((p) => p.total), area: true },
          { label: 'Capital versé', tone: 'primary', values: points.map((p) => p.deposited), area: true, dashed: true },
        ],
      },
      table: pelCel
        ? {
            caption: 'Projection par année civile (intérêts bruts, PFU et nets)',
            headers: ['Année', 'Versements', 'Intérêts bruts', 'PFU (30 %)', 'Intérêts nets crédités', 'Solde au 31/12'],
            numeric: [1, 2, 3, 4, 5],
            rows: result.years.map((y) => {
              const gross = y.interestNet / (1 - PFU_RATE);
              return [String(y.year), eur(y.deposited), eur(gross), eur(gross - y.interestNet), eur(y.interestNet), eur(y.balance)];
            }),
          }
        : {
            caption: 'Projection par année civile',
            headers: ['Année', 'Versements', 'Intérêts crédités (exonérés)', 'Solde au 31/12'],
            numeric: [1, 2, 3],
            rows: result.years.map((y) => [String(y.year), eur(y.deposited), eur(y.interestNet), eur(y.balance)]),
          },
    };
  },
};

export const compoundInterest: SimulatorDefinition = {
  rateIndicator: (rates) => `Inflation sur un an : ${pct(rateOf(rates, 'inflation'))}`,
  compute({ values, rates }) {
    const rawProfile = values.string('profile', 'balanced');
    const profile: InvestmentProfile = isProfile(rawProfile) ? rawProfile : 'balanced';
    const realTerms = values.bool('real_terms');
    const result = new CompoundInterestCalculator().calculate({
      initial: values.number('initial'),
      monthly: values.number('monthly'),
      years: values.number('years', 20),
      profile,
      inflationPct: rateOf(rates, 'inflation'),
      realTerms,
    });
    const final = realTerms ? result.selected.finalReal : result.selected.finalNominal;

    return {
      kpis: [
        { label: `Capital à ${years(result.years)}${realTerms ? ' (euros constants)' : ''}`, value: eur(final), sub: `profil ${PROFILE_LABELS[profile]} • ${pct(result.selected.annualReturnPct)} par an`, highlight: true },
        { label: 'Gains générés', value: `+ ${eur(result.gains)}`, tone: result.gains >= 0 ? 'success' : 'danger', glossary: 'interets-composes' },
        { label: 'Total versé', value: eur(result.totalContributions) },
        { label: realTerms ? 'Valeur en euros courants' : 'Valeur en euros constants', value: eur(realTerms ? result.selected.finalNominal : result.selected.finalReal), glossary: 'euros-constants' },
      ],
      alerts: [],
      chart: {
        kind: 'area',
        title: `Effet boule de neige sur ${years(result.years)}${realTerms ? ' (euros constants)' : ''}`,
        startLabel: 'Aujourd\'hui',
        endLabel: years(result.years),
        series: [
          ...result.profiles.map((p) => ({ label: PROFILE_LABELS[p.profile], tone: PROFILE_TONES[p.profile], values: p.values, area: p.profile === profile })),
          { label: 'Versements', tone: 'muted', values: result.contributions, dashed: true },
        ],
      },
      table: {
        caption: 'Projection annuelle',
        headers: ['Année', 'Versements cumulés', ...result.profiles.map((p) => PROFILE_LABELS[p.profile])],
        numeric: [1, 2, 3, 4],
        rows: result.contributions.map((contribution, year) => [String(year), eur(contribution), ...result.profiles.map((p) => eur(p.values[year] ?? 0))]),
      },
      notes: ['Rendements hypothétiques nets de frais, avant fiscalité. Les performances passées ne préjugent pas des performances futures ; le capital investi en unités de compte, actions ou PEA n\'est pas garanti.'],
    };
  },
};

export const savingsGoal: SimulatorDefinition = {
  rateIndicator: (rates) => `Livret A : ${pct(rateOf(rates, 'livret_a'))}`,
  compute({ values }) {
    const result = new SavingsGoalCalculator().calculate({
      target: values.number('target'),
      years: values.number('years', 3),
      initial: values.number('initial'),
      ratePct: values.number('rate'),
    });

    return {
      kpis: [
        { label: 'Effort d\'épargne mensuel', value: eur(result.monthlyEffort), sub: `pendant ${months(result.months)}`, highlight: true },
        { label: 'Intérêts générés', value: `+ ${eur(Math.max(0, result.interest))}`, tone: 'success' },
      ],
      alerts: result.alreadyReached ? [{ tone: 'success', message: 'Votre épargne actuelle atteint déjà l\'objectif à l\'échéance.' }] : [],
    };
  },
};
