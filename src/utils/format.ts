/**
 * Formatadores oficiais no padrão brasileiro.
 * Regra crítica:
 *   - 0 -> zero verificado ("0", "R$ 0,00", "0,0%")
 *   - null / undefined / NaN -> dado ausente/indisponível/não aplicável ("—")
 */

const currencyFullFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const currencyCompactWholeFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const integerFormatter = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 0,
});

const decimalOneFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export const MISSING_LABEL = '—';

export function isValidNumber(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function formatBRL(value: number | null | undefined): string {
  if (!isValidNumber(value)) return MISSING_LABEL;
  return currencyFullFormatter.format(value);
}

export function formatBRLWhole(value: number | null | undefined): string {
  if (!isValidNumber(value)) return MISSING_LABEL;
  return currencyCompactWholeFormatter.format(value);
}

export function formatBRLShort(value: number | null | undefined): string {
  if (!isValidNumber(value)) return MISSING_LABEL;
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    return `R$ ${decimalOneFormatter.format(value / 1_000_000)} mi`;
  }
  if (abs >= 100_000) {
    return `R$ ${decimalOneFormatter.format(value / 1_000)} mil`;
  }
  return currencyCompactWholeFormatter.format(value);
}

export function formatInt(value: number | null | undefined): string {
  if (!isValidNumber(value)) return MISSING_LABEL;
  return integerFormatter.format(Math.round(value));
}

export function formatPercent(
  ratio: number | null | undefined,
  decimals = 1,
): string {
  if (!isValidNumber(ratio)) return MISSING_LABEL;
  const formatted = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(ratio * 100);
  return `${formatted}%`;
}

export function formatMinutes(value: number | null | undefined): string {
  if (!isValidNumber(value)) return MISSING_LABEL;
  return `${decimalOneFormatter.format(value)} min`;
}

export function formatHours(value: number | null | undefined): string {
  if (!isValidNumber(value)) return MISSING_LABEL;
  return `${integerFormatter.format(Math.round(value))} h`;
}

export function formatDateDDMM(dateStr: string | null | undefined): string {
  if (!dateStr) return MISSING_LABEL;
  return dateStr;
}
