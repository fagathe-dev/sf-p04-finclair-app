// =============================================================================
// Adaptateurs des simulateurs de crédit immobilier (RG-02 à RG-07)
// =============================================================================

import { BorrowingCapacityCalculator, PropertyType } from '@calculators/BorrowingCapacityCalculator';
import { BridgeLoanCalculator } from '@calculators/BridgeLoanCalculator';
import { MortgageAmortizationCalculator } from '@calculators/MortgageAmortizationCalculator';
import { MortgageBuybackCalculator } from '@calculators/MortgageBuybackCalculator';
import { NotaryFeesCalculator } from '@calculators/NotaryFeesCalculator';
import { LoanRateType, TaegUsuryCalculator } from '@calculators/TaegUsuryCalculator';
import { eur, months, pct } from '../format';
import { rateOf } from '../RatesProvider';
import { AlertView } from '../view';
import { SimulatorDefinition, mortgageUsury } from './types';

const housingRateIndicator = (rates: Parameters<typeof rateOf>[0]): string =>
  `Taux moyen habitat ${pct(rateOf(rates, 'housing_loan_average'))}`;

const propertyType = (value: string): PropertyType => (value === 'new' ? 'new' : 'old');

const COMFORT_BADGES = {
  comfortable: { label: 'Confortable', tone: 'success' },
  balanced: { label: 'Équilibré', tone: 'warning' },
  tight: { label: 'Reste à vivre serré', tone: 'danger' },
} as const;

const DURATION_TAGS: Record<number, string> = { 15: 'Coût réduit', 20: 'Standard', 25: 'Max HCSF', 27: 'VEFA / travaux' };

export const borrowingCapacity: SimulatorDefinition = {
  rateIndicator: housingRateIndicator,
  compute({ values, rates, ui }) {
    const result = new BorrowingCapacityCalculator().calculate({
      income: values.number('income'),
      rentalIncome: values.number('rental_income'),
      charges: values.number('charges'),
      ratePct: values.number('rate'),
      insuranceRatePct: values.number('insurance_rate'),
      contribution: values.number('contribution'),
      propertyType: propertyType(values.string('property_type')),
      extended: values.bool('extended'),
      usury: mortgageUsury(rates),
    });

    const selectedYears = Number(ui.selectedYears ?? 20);
    const active = result.durations.find((d) => d.years === selectedYears) ?? result.durations[1] ?? result.durations[0];
    const alerts: AlertView[] = [];

    if (result.maxMonthlyPayment === 0) {
      alerts.push({ tone: 'danger', message: 'Vos charges dépassent déjà 35 % de vos revenus : aucune nouvelle mensualité n\'est finançable selon la norme HCSF.' });
    }
    if (active?.usuryExceeded) {
      alerts.push({ tone: 'danger', message: `Taux nominal + assurance au-dessus du seuil de l'usure (${pct(active.usuryThreshold ?? 0)}) : un tel prêt ne peut pas être accordé. Vérifiez le TAEG exact avec le simulateur dédié.` });
    }

    return {
      kpis: [
        {
          label: 'Mensualité max HCSF (35 %)',
          value: eur(result.maxMonthlyPayment),
          sub: active ? `dont ${eur(active.monthlyLoan)} crédit + ${eur(active.monthlyInsurance)} assurance` : undefined,
          highlight: true,
          glossary: 'hcsf',
        },
        {
          label: 'Reste à vivre mensuel',
          value: eur(result.livingBalance),
          sub: `Revenus retenus : ${eur(result.weightedIncome)}`,
          badge: COMFORT_BADGES[result.comfort],
          glossary: 'reste-a-vivre',
        },
        ...(active
          ? [
              { label: `Capital empruntable sur ${active.years} ans`, value: eur(active.capital) },
              { label: 'Budget d\'achat net vendeur', value: eur(active.propertyBudget), sub: 'apport inclus, frais de notaire et de garantie déduits' },
            ]
          : []),
      ],
      choices: {
        key: 'selectedYears',
        label: 'Comparatif par durée (choisissez pour inspecter le coût)',
        hint: active?.usuryThreshold
          ? { text: `Plafond usure ${active.years} ans : ${pct(active.usuryThreshold)}`, tone: active.usuryExceeded ? 'danger' : 'neutral' }
          : undefined,
        items: result.durations.map((d) => ({
          value: String(d.years),
          title: `${d.years} ans`,
          tag: DURATION_TAGS[d.years],
          amount: eur(d.capital),
          meta: [`Bien net vendeur : ${eur(d.propertyBudget)}`, `Coût du crédit : ${eur(d.totalCost)}`],
          selected: d.years === active?.years,
          tone: d.usuryExceeded ? 'danger' : undefined,
        })),
      },
      alerts,
      chart: active
        ? {
            kind: 'breakdown',
            title: `Répartition financière sur ${active.years} ans`,
            segments: [
              { label: 'Capital emprunté', value: active.capital, tone: 'primary' },
              { label: 'Intérêts bancaires', value: active.totalInterest, tone: 'info' },
              { label: 'Assurance emprunteur', value: active.totalInsurance, tone: 'warning' },
            ],
          }
        : undefined,
      notes: ['Approximation pédagogique : chaque banque applique ses propres critères (reste à vivre, épargne résiduelle, stabilité des revenus).'],
    };
  },
};

export const mortgageAmortization: SimulatorDefinition = {
  rateIndicator: housingRateIndicator,
  compute({ values }) {
    const result = new MortgageAmortizationCalculator().calculate({
      amount: values.number('amount'),
      durationYears: values.number('duration', 20),
      ratePct: values.number('rate'),
      insuranceRatePct: values.number('insurance_rate'),
    });
    const capital = values.number('amount');

    return {
      kpis: [
        { label: 'Mensualité assurance comprise', value: eur(result.totalMonthly), sub: `dont ${eur(result.monthlyPayment)} crédit + ${eur(result.monthlyInsurance)} assurance`, highlight: true },
        { label: 'Coût total du crédit', value: eur(result.totalCost), sub: `${eur(result.totalInterest)} d'intérêts + ${eur(result.totalInsurance)} d'assurance` },
        { label: 'Montant total remboursé', value: eur(capital + result.totalCost) },
      ],
      alerts: [],
      chart: {
        kind: 'breakdown',
        title: `Répartition financière sur ${months(result.months)}`,
        segments: [
          { label: 'Capital emprunté', value: capital, tone: 'primary' },
          { label: 'Intérêts bancaires', value: result.totalInterest, tone: 'info' },
          { label: 'Assurance emprunteur', value: result.totalInsurance, tone: 'warning' },
        ],
      },
      table: {
        caption: 'Tableau d\'amortissement annuel',
        headers: ['Année', 'Capital amorti', 'Intérêts', 'Assurance', 'Capital restant dû'],
        numeric: [1, 2, 3, 4],
        rows: result.years.map((year) => [String(year.year), eur(year.principal), eur(year.interest), eur(year.insurance), eur(year.remaining)]),
      },
    };
  },
};

export const taegUsury: SimulatorDefinition = {
  rateIndicator: (rates) => `Usure 20 ans et + : ${pct(rateOf(rates, 'usury_mortgage_20y_plus'))}`,
  compute({ values, rates }) {
    const loanType: LoanRateType = values.string('loan_type') === 'variable' ? 'variable' : 'fixed';
    const result = new TaegUsuryCalculator().calculate({
      amount: values.number('amount'),
      durationYears: values.number('duration', 20),
      ratePct: values.number('rate'),
      insuranceRatePct: values.number('insurance_rate'),
      fileFees: values.number('file_fees'),
      guaranteeFees: values.number('guarantee_fees'),
      loanType,
      usury: mortgageUsury(rates),
    });

    const alerts: AlertView[] = [];
    if (result.taegPct === null) {
      alerts.push({ tone: 'warning', message: 'TAEG non calculable : les frais dépassent le montant emprunté.' });
    } else if (result.usuryExceeded) {
      alerts.push({ tone: 'danger', message: `Le TAEG dépasse le seuil de l'usure (${pct(result.usuryThreshold ?? 0)}) : ce prêt ne peut légalement pas être accordé.` });
    } else if (result.usuryMargin !== null && result.usuryMargin < 0.25) {
      alerts.push({ tone: 'warning', message: `Le TAEG est très proche du seuil de l'usure (${pct(result.usuryThreshold ?? 0)}) : une hausse de l'assurance ou des frais pourrait bloquer le dossier.` });
    } else if (result.usuryThreshold !== null) {
      alerts.push({ tone: 'success', message: `TAEG conforme : ${pct(result.usuryMargin ?? 0)} de marge sous le seuil de l'usure (${pct(result.usuryThreshold)}).` });
    }

    return {
      kpis: [
        { label: 'TAEG', value: result.taegPct === null ? '—' : pct(result.taegPct), sub: `Taux nominal ${pct(values.number('rate'))}`, highlight: true, tone: result.usuryExceeded ? 'danger' : undefined, glossary: 'taeg' },
        { label: 'Seuil de l\'usure applicable', value: result.usuryThreshold === null ? '—' : pct(result.usuryThreshold), glossary: 'taux-usure' },
        { label: 'Mensualité assurance comprise', value: eur(result.monthlyPayment + result.monthlyInsurance) },
        { label: 'Coût total du crédit', value: eur(result.totalCost), sub: `dont ${eur(result.totalFees)} de frais` },
      ],
      alerts,
      chart: {
        kind: 'breakdown',
        title: 'Composantes du coût du crédit',
        segments: [
          { label: 'Intérêts', value: result.totalInterest, tone: 'info' },
          { label: 'Assurance', value: result.totalInsurance, tone: 'warning' },
          { label: 'Frais', value: result.totalFees, tone: 'tertiary' },
        ],
      },
    };
  },
};

export const mortgageBuyback: SimulatorDefinition = {
  rateIndicator: housingRateIndicator,
  compute({ values }) {
    const result = new MortgageBuybackCalculator().calculate({
      remainingCapital: values.number('remaining_capital'),
      currentRatePct: values.number('current_rate'),
      remainingYears: values.number('remaining_years', 15),
      newRatePct: values.number('new_rate'),
      fileFees: values.number('file_fees'),
      guaranteeFees: values.number('guarantee_fees'),
      iraWaived: values.bool('ira_waived'),
    });

    return {
      kpis: [
        { label: 'Gain net estimé', value: eur(result.netGain), sub: result.worthIt ? 'Opération rentable' : 'Opération non rentable', highlight: true, tone: result.worthIt ? 'success' : 'danger' },
        { label: 'Point mort', value: result.breakEvenMonths === null ? '—' : months(result.breakEvenMonths), sub: 'avant que les économies couvrent les frais' },
        { label: 'Nouvelle mensualité', value: eur(result.newPayment), sub: `au lieu de ${eur(result.currentPayment)} (${eur(result.monthlySaving)} d'économie)` },
        { label: 'Coûts de l\'opération', value: eur(result.totalCosts), sub: `IRA ${eur(result.ira)} + frais ${eur(result.fees)}`, glossary: 'ira' },
      ],
      alerts: result.worthIt
        ? []
        : [{ tone: 'warning', message: 'Les économies d\'intérêts ne couvrent pas les indemnités et les frais : négociez les IRA ou un écart de taux plus important.' }],
      chart: {
        kind: 'breakdown',
        title: 'Économie d\'intérêts et coûts de l\'opération',
        segments: [
          { label: 'Gain net', value: Math.max(0, result.netGain), tone: 'success' },
          { label: 'Indemnités (IRA)', value: result.ira, tone: 'warning' },
          { label: 'Frais', value: result.fees, tone: 'tertiary' },
        ],
      },
    };
  },
};

export const bridgeLoan: SimulatorDefinition = {
  rateIndicator: (rates) => `Usure prêt relais : ${pct(rateOf(rates, 'usury_bridge_loan'))}`,
  compute({ values, rates }) {
    const result = new BridgeLoanCalculator().calculate({
      propertyValue: values.number('property_value'),
      quotaPct: values.number('quota', 70),
      durationMonths: values.number('duration', 12),
      ratePct: values.number('rate'),
      outstandingLoan: values.number('outstanding_loan'),
      usuryThreshold: rateOf(rates, 'usury_bridge_loan'),
    });

    return {
      kpis: [
        { label: 'Avance sur la vente', value: eur(result.advance), sub: `${result.quotaPct} % de la valeur, capital restant dû déduit`, highlight: true },
        { label: 'Intérêts intercalaires', value: eur(result.totalInterest), sub: `${eur(result.monthlyInterest)} par mois pendant ${months(result.durationMonths)}`, glossary: 'interets-intercalaires' },
      ],
      alerts: result.usuryExceeded
        ? [{ tone: 'danger', message: `Le taux dépasse le seuil de l'usure des prêts relais (${pct(result.usuryThreshold ?? 0)}).` }]
        : [],
    };
  },
};

export const notaryFees: SimulatorDefinition = {
  compute({ values }) {
    const result = new NotaryFeesCalculator().calculate({
      price: values.number('price'),
      propertyType: propertyType(values.string('property_type')),
      contribution: values.number('contribution'),
      loanAmount: values.number('loan_amount'),
    });

    return {
      kpis: [
        { label: 'Frais de notaire estimés', value: `${eur(result.feesLow)} – ${eur(result.feesHigh)}`, sub: 'droits de mutation, émoluments et débours', highlight: true, glossary: 'frais-de-notaire' },
        { label: 'Coût total d\'acquisition', value: eur(result.totalCostHigh), sub: 'prix + frais (fourchette haute)' },
        { label: 'Montant à emprunter', value: eur(result.loanNeeded), sub: 'si l\'apport couvre d\'abord les frais' },
        ...(result.accessibleBudget !== null ? [{ label: 'Budget net vendeur accessible', value: eur(result.accessibleBudget) }] : []),
      ],
      alerts: result.contributionCoversFees
        ? [{ tone: 'success', message: 'Votre apport couvre les frais de notaire : c\'est le minimum généralement attendu par les banques.' }]
        : [{ tone: 'warning', message: `Apport conseillé d'au moins ${eur(result.minimumContribution)} pour couvrir les frais de notaire, rarement financés par les banques.` }],
      chart: {
        kind: 'breakdown',
        title: 'Prix du bien et frais (fourchette haute)',
        segments: [
          { label: 'Prix du bien', value: values.number('price'), tone: 'primary' },
          { label: 'Frais de notaire', value: result.feesHigh, tone: 'warning' },
        ],
      },
    };
  },
};
