import { ArrowRight } from 'lucide-react';
import { formatInt, formatPercent } from '@/src/utils/format';
import { safeRatio } from '@/src/utils/metrics';

interface ConversionFunnelProps {
  title?: string;
  subtitle?: string;
  leads: number | null;
  agendados: number | null;
  compareceram: number | null;
  fecharam: number | null;
  headerRight?: React.ReactNode;
}

/**
 * Funil operacional em 3 etapas (4 marcos absolutos).
 * Deixa explícita a BASE de cálculo de cada taxa para eliminar ambiguidade de leitura.
 */
export function ConversionFunnel({
  title = 'Funil do mês em três etapas',
  subtitle,
  leads,
  agendados,
  compareceram,
  fecharam,
  headerRight,
}: ConversionFunnelProps) {
  const taxaAg = safeRatio(agendados, leads);
  const taxaComp = safeRatio(compareceram, agendados);
  const taxaFech = safeRatio(fecharam, compareceram);
  const taxaPontaAPonta = safeRatio(fecharam, leads);

  const stages = [
    {
      step: 'Marco 1',
      label: 'Leads qualificados',
      value: leads,
      barWidth: 100,
      barColor: '#114525',
      transitionNote: null as string | null,
      rateLabel: null as string | null,
      rateValue: null as number | null,
    },
    {
      step: 'Etapa 1',
      label: 'Agendados',
      value: agendados,
      barWidth: Math.max(18, Math.round((taxaAg ?? 0) * 100)),
      barColor: '#25571E',
      rateLabel: 'Taxa de agendamento',
      transitionNote: 'Base: leads qualificados (Agendados ÷ Leads)',
      rateValue: taxaAg,
    },
    {
      step: 'Etapa 2',
      label: 'Compareceram',
      value: compareceram,
      barWidth: Math.max(14, Math.round((safeRatio(compareceram, leads) ?? 0) * 100)),
      barColor: '#37691A',
      rateLabel: 'Taxa de comparecimento',
      transitionNote: 'Base: agendados (Compareceram ÷ Agendados)',
      rateValue: taxaComp,
    },
    {
      step: 'Etapa 3',
      label: 'Fecharam tratamento',
      value: fecharam,
      barWidth: Math.max(10, Math.round((taxaPontaAPonta ?? 0) * 100)),
      barColor: '#FF980E',
      rateLabel: 'Conversão de avaliação',
      transitionNote: 'Base: compareceram (Fecharam ÷ Compareceram)',
      rateValue: taxaFech,
    },
  ];

  return (
    <section
      className="bg-white border border-[#D5DDD5] rounded-lg overflow-hidden"
      aria-label={title}
    >
      <div className="px-5 py-4 border-b border-[#D5DDD5] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg text-[#114525] leading-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-[#4B5D51] mt-0.5">{subtitle}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {headerRight}
          <div className="text-xs text-[#4B5D51] whitespace-nowrap">
            Ponta a ponta:{' '}
            <strong className="text-[#114525] tabular-nums">
              {formatPercent(taxaPontaAPonta)}
            </strong>{' '}
            <span className="text-[#6B7E70]">(fecharam ÷ leads)</span>
          </div>
        </div>
      </div>

      {/* Horizontal desktop flow, vertical mobile stack */}
      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-4 gap-3 md:gap-4 items-stretch">
        {stages.map((stage, idx) => (
          <div key={stage.label} className="relative flex flex-col justify-between bg-[#F8FAF8] border border-[#DCE3DC] rounded-md p-4">
            {/* Connector arrow on desktop */}
            {idx > 0 && (
              <span
                className="hidden md:flex items-center justify-center w-6 h-6 rounded-full bg-white border border-[#D5DDD5] text-[#37691A] absolute -left-5 top-1/2 -translate-y-1/2 z-10"
                aria-hidden="true"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            )}

            <div>
              <div className="flex items-baseline justify-between gap-2 text-xs text-[#4B5D51]">
                <span className="font-bold text-[#37691A]">{stage.step}</span>
                {stage.rateLabel && <span>{stage.rateLabel}</span>}
              </div>

              <div className="mt-1 text-sm font-bold text-[#142419]">
                {stage.label}
              </div>

              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="font-display font-bold text-3xl text-[#114525] tabular-nums leading-none">
                  {formatInt(stage.value)}
                </span>
                {stage.rateValue !== null && (
                  <span
                    className={`font-display font-bold text-xl tabular-nums leading-none ${
                      idx === 3 ? 'text-[#A35700]' : 'text-[#37691A]'
                    }`}
                  >
                    {formatPercent(stage.rateValue)}
                  </span>
                )}
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-[#DCE3DC]/80">
              <div className="w-full h-1.5 bg-[#E2E9E2] rounded-full overflow-hidden mb-2">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${stage.barWidth}%`,
                    backgroundColor: stage.barColor,
                  }}
                />
              </div>
              {stage.transitionNote ? (
                <p className="text-[11px] text-[#4B5D51] leading-snug">
                  {stage.transitionNote}
                </p>
              ) : (
                <p className="text-[11px] text-[#4B5D51] leading-snug">
                  Volume de entrada no período (origem: Bitrix24)
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
