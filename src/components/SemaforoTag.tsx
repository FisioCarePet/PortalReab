import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import {
  formatPercent,
  MISSING_LABEL,
} from '@/src/utils/format';
import {
  getSemaforoDescription,
  getSemaforoForecast,
  getSemaforoLabel,
} from '@/src/utils/metrics';

interface SemaforoTagProps {
  pctForecast: number | null;
  showDescription?: boolean;
  compact?: boolean;
}

/**
 * Indicador de semáforo para % projetado (forecast / meta).
 * Regra de negócio: renderizar EXCLUSIVAMENTE para unidades próprias.
 * Acessibilidade: sempre combina cor + ícone + texto explícito (nunca só cor).
 */
export function SemaforoTag({
  pctForecast,
  showDescription = false,
  compact = false,
}: SemaforoTagProps) {
  const status = getSemaforoForecast(pctForecast);
  if (!status) {
    return (
      <span className="tabular-nums text-[#4B5D51]" title="Dado indisponível ou meta pendente">
        {MISSING_LABEL}
      </span>
    );
  }

  const label = showDescription
    ? getSemaforoDescription(status)
    : getSemaforoLabel(status);

  const styles = {
    verde: 'text-[#254E10] bg-[#37691A]/10 border-[#37691A]/25',
    laranja: 'text-[#8F4A00] bg-[#FF980E]/15 border-[#FF980E]/40',
    vermelho: 'text-[#991B1B] bg-[#DC2626]/10 border-[#DC2626]/30',
  }[status];

  const Icon = {
    verde: CheckCircle2,
    laranja: AlertTriangle,
    vermelho: XCircle,
  }[status];

  return (
    <span
      className={`inline-flex items-center gap-1 border rounded px-1.5 py-0.5 tabular-nums whitespace-nowrap font-bold ${
        compact ? 'text-[11px] leading-tight' : 'text-xs leading-tight'
      } ${styles}`}
      title={`Semáforo (unidade própria): ${getSemaforoDescription(status)}`}
    >
      <Icon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} aria-hidden="true" />
      <span>{formatPercent(pctForecast)}</span>
      {!compact && <span className="font-normal opacity-90">· {label}</span>}
    </span>
  );
}
