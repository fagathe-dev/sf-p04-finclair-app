// =============================================================================
// format.ts — Formatage fr-FR des montants, taux et durées (chiffres tabulaires en CSS)
// =============================================================================

const eurFormatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const eurCentsFormatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pctFormatter = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const numberFormatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

export const eur = (value: number): string => eurFormatter.format(Number.isFinite(value) ? value : 0);
export const eurCents = (value: number): string => eurCentsFormatter.format(Number.isFinite(value) ? value : 0);
export const pct = (value: number): string => `${pctFormatter.format(value)} %`;
export const num = (value: number): string => numberFormatter.format(value);

export const months = (count: number): string => {
  if (count < 12 || count % 12 !== 0) return `${count} mois`;
  const years = count / 12;
  return `${years} an${years > 1 ? 's' : ''}`;
};

export const years = (count: number): string => `${count} an${count > 1 ? 's' : ''}`;

export const date = (iso: string | null): string => {
  if (!iso) return '';
  const value = new Date(iso);
  return Number.isNaN(value.getTime())
    ? ''
    : value.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Paris' });
};
