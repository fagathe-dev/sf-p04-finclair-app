// =============================================================================
// Adaptateurs des simulateurs de crédit à la consommation (RG-08, RG-09)
// =============================================================================

import { CashVsCreditCalculator } from '@calculators/CashVsCreditCalculator';
import { ConsumerCreditCalculator, ConsumerTranche } from '@calculators/ConsumerCreditCalculator';
import { eur, pct } from '../format';
import { rateOf } from '../RatesProvider';
import { SimulatorDefinition, consumerUsury } from './types';

const TRANCHE_LABELS: Record<ConsumerTranche, string> = {
  upTo3000: 'jusqu\'à 3 000 €',
  from3000To6000: 'de 3 000 à 6 000 €',
  over6000: 'plus de 6 000 €',
};

export const consumerCredit: SimulatorDefinition = {
  rateIndicator: (rates) => `Usure conso > 6 000 € : ${pct(rateOf(rates, 'usury_consumer_over_6000'))}`,
  compute({ values, rates }) {
    const result = new ConsumerCreditCalculator().calculate({
      amount: values.number('amount'),
      durationMonths: values.number('duration', 48),
      taegPct: values.number('rate'),
      insuranceMonthly: values.number('insurance_monthly'),
      usury: consumerUsury(rates),
    });

    return {
      kpis: [
        { label: 'Mensualité', value: eur(result.totalMonthly), sub: result.totalMonthly !== result.monthlyPayment ? `dont ${eur(result.monthlyPayment)} hors assurance` : undefined, highlight: true },
        { label: 'Coût total du crédit', value: eur(result.totalCost), sub: `${eur(result.totalInterest)} d'intérêts` },
        { label: 'Montant total remboursé', value: eur(result.totalRepaid) },
        { label: `Seuil de l'usure (${TRANCHE_LABELS[result.tranche]})`, value: result.usuryThreshold === null ? '—' : pct(result.usuryThreshold), tone: result.usuryExceeded ? 'danger' : undefined, glossary: 'taux-usure' },
      ],
      alerts: result.usuryExceeded
        ? [{ tone: 'danger', message: `Le TAEG saisi dépasse le seuil de l'usure de la tranche ${TRANCHE_LABELS[result.tranche]} : il est illégal.` }]
        : [],
      chart: {
        kind: 'breakdown',
        title: 'Répartition du montant remboursé',
        segments: [
          { label: 'Capital', value: values.number('amount'), tone: 'primary' },
          { label: 'Intérêts', value: result.totalInterest, tone: 'info' },
          { label: 'Assurance', value: result.totalInsurance, tone: 'warning' },
        ],
      },
    };
  },
};

export const cashVsCredit: SimulatorDefinition = {
  rateIndicator: (rates) => `Livret A : ${pct(rateOf(rates, 'livret_a'))}`,
  compute({ values }) {
    const result = new CashVsCreditCalculator().calculate({
      price: values.number('price'),
      durationMonths: values.number('duration', 48),
      creditRatePct: values.number('credit_rate'),
      savingsRatePct: values.number('savings_rate'),
    });
    const credit = result.bestOption === 'credit';

    return {
      kpis: [
        {
          label: 'Option la plus avantageuse',
          value: credit ? 'Crédit' : 'Comptant',
          sub: `écart estimé : ${eur(Math.abs(result.netAdvantageOfCredit))}`,
          highlight: true,
          tone: credit ? 'primary' : 'success',
        },
        { label: 'Coût des intérêts du crédit', value: eur(result.creditInterest), sub: `mensualité ${eur(result.monthlyPayment)}` },
        { label: 'Intérêts d\'épargne perdus en payant comptant', value: eur(result.lostSavingsInterest), glossary: 'interets-composes' },
      ],
      alerts: [
        {
          tone: 'info',
          message: credit
            ? 'Garder votre épargne placée et rembourser le crédit avec rapporte davantage que le crédit ne coûte.'
            : 'Le crédit coûte plus cher que ce que votre épargne rapporte : payer comptant est plus économique, si vous conservez une épargne de précaution suffisante.',
        },
      ],
      chart: {
        kind: 'breakdown',
        title: 'Coût du crédit vs manque à gagner de l\'épargne',
        segments: [
          { label: 'Intérêts du crédit', value: result.creditInterest, tone: 'info' },
          { label: 'Intérêts d\'épargne perdus', value: result.lostSavingsInterest, tone: 'success' },
        ],
      },
    };
  },
};
