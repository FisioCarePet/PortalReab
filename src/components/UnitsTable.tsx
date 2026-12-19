import { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import type { UnitRecord } from '@/src/types/portal';
import {
  formatBRLWhole,
  formatPercent,
  MISSING_LABEL,
} from '@/src/utils/format';
import {
  consolidateUnits,
  safeRatio,
  sortUnitsAlphabetically,
} from '@/src/utils/metrics';
import { SemaforoTag } from '@/src/components/SemaforoTag';

interface UnitsTableProps {
  title: string;
  subtitle: string;
  units: UnitRecord[];
  /**
   * Regra obrigatória: semáforo do forecast aplica-se APENAS às unidades próprias.
   */
  showSemaforo: boolean;
  emptyMessage?: string;
  onSelectUnit?: (unit: UnitRecord) => void;
  maxBodyHeightClass?: string;
  subtotalLabel?: string;
}

export function UnitsTable({
  title,
  subtitle,
  units,
  showSemaforo,
  emptyMessage = 'Nenhuma unidade encontrada para o filtro atual.',
  onSelectUnit,
  maxBodyHeightClass = 'max-h-[480px]',
  subtotalLabel,
}: UnitsTableProps) {
  const sorted = useMemo(() => sortUnitsAlphabetically(units), [units]);
  const totals = useMemo(() => consolidateUnits(sorted), [sorted]);

  const effectiveSubtotalLabel =
    subtotalLabel ?? `Subtotal (${sorted.length} ${sorted.length === 1 ? 'unidade' : 'unidades'})`;

  return (
    <section
      className="bg-white border border-[#D5DDD5] rounded-lg flex flex-col min-w-0 overflow-hidden"
      aria-label={title}
    >
      <div className="px-4 py-3.5 border-b border-[#D5DDD5] bg-[#114525] text-white flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display font-bold text-base sm:text-lg leading-tight truncate">
            {title}
          </h2>
          <p className="text-xs text-white/75 mt-0.5 truncate">{subtitle}</p>
        </div>
        <span className="text-xs text-white/85 whitespace-nowrap tabular-nums shrink-0">
          {sorted.length} unid.
        </span>
      </div>

      <div className={`overflow-auto fc-scroll ${maxBodyHeightClass}`}>
        <table className="w-full text-xs border-collapse min-w-[610px]">
          <thead className="sticky top-0 z-10 bg-[#EAEFEA] border-b border-[#CBD5CC] text-[#114525]">
            <tr>
              <th scope="col" className="text-left font-bold px-3 py-2.5 whitespace-nowrap">
                Unidade
              </th>
              <th scope="col" className="text-right font-bold px-2.5 py-2.5 whitespace-nowrap">
                Meta
              </th>
              <th scope="col" className="text-right font-bold px-2.5 py-2.5 whitespace-nowrap">
                Faturamento
              </th>
              <th scope="col" className="text-right font-bold px-2.5 py-2.5 whitespace-nowrap">
                Forecast
              </th>
              <th
                scope="col"
                className="text-right font-bold px-2.5 py-2.5 whitespace-nowrap"
                title={
                  showSemaforo
                    ? 'Forecast ÷ Meta com semáforo (exclusivo próprias)'
                    : 'Forecast ÷ Meta (sem semáforo para franquias)'
                }
              >
                % For.
              </th>
              <th
                scope="col"
                className="text-right font-bold px-2.5 py-2.5 whitespace-nowrap"
                title="Fecharam tratamento ÷ Compareceram"
              >
                Conv. aval.
              </th>
              <th
                scope="col"
                className="text-right font-bold px-3 py-2.5 whitespace-nowrap"
                title="Horas livres ÷ Horas disponíveis (realizado)"
              >
                Vacância
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#E6ECE6]">
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[#4B5D51]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              sorted.map((unit) => {
                const pctFor = safeRatio(unit.forecastFechamento, unit.metaMensal);
                const convAval = safeRatio(unit.fecharamTratamento, unit.compareceram);
                const vacancia = safeRatio(unit.horasLivresRealizado, unit.horasDisponiveisMes);

                return (
                  <tr
                    key={unit.id}
                    onClick={() => onSelectUnit?.(unit)}
                    className={`transition-colors h-[38px] ${
                      onSelectUnit ? 'cursor-pointer hover:bg-[#F1F6F1]' : 'hover:bg-[#F8FAF8]'
                    }`}
                  >
                    <td className="px-3 py-2 font-bold text-[#142419] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <span>{unit.name}</span>
                        {unit.integracaoBitrix === 'pendente' && (
                          <span
                            className="text-[10px] font-normal text-[#8F4A00]"
                            title="Sincronização pendente"
                          >
                            (pend.)
                          </span>
                        )}
                        {onSelectUnit && (
                          <ChevronRight className="w-3 h-3 text-[#7D9181] opacity-60 shrink-0" aria-hidden="true" />
                        )}
                      </span>
                    </td>
                    <td className="px-2.5 py-2 text-right tabular-nums text-[#3E5043] whitespace-nowrap">
                      {formatBRLWhole(unit.metaMensal)}
                    </td>
                    <td className="px-2.5 py-2 text-right tabular-nums font-bold text-[#114525] whitespace-nowrap">
                      {formatBRLWhole(unit.faturamentoRealizado)}
                    </td>
                    <td className="px-2.5 py-2 text-right tabular-nums text-[#142419] whitespace-nowrap">
                      {formatBRLWhole(unit.forecastFechamento)}
                    </td>
                    <td className="px-2.5 py-2 text-right tabular-nums whitespace-nowrap">
                      {showSemaforo ? (
                        <SemaforoTag pctForecast={pctFor} compact />
                      ) : (
                        <span className="text-[#3E5043]">
                          {pctFor !== null ? formatPercent(pctFor) : MISSING_LABEL}
                        </span>
                      )}
                    </td>
                    <td
                      className="px-2.5 py-2 text-right tabular-nums whitespace-nowrap"
                      title={
                        unit.fecharamTratamento === 0
                          ? 'Zero fechamentos verificado'
                          : unit.fecharamTratamento === null
                            ? 'Dado indisponível / pendente'
                            : `${unit.fecharamTratamento} fecharam de ${unit.compareceram} compareceram`
                      }
                    >
                      {unit.fecharamTratamento === 0 ? (
                        <span className="text-[#991B1B] font-bold">0,0%</span>
                      ) : (
                        <span className="text-[#142419]">{formatPercent(convAval)}</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap text-[#3E5043]">
                      {vacancia !== null ? formatPercent(vacancia) : MISSING_LABEL}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>

          <tfoot className="sticky bottom-0 z-10 bg-[#EAEFEA] border-t-2 border-[#114525] text-[#114525] font-bold">
            <tr>
              <td className="px-3 py-2.5 whitespace-nowrap">
                {effectiveSubtotalLabel}
              </td>
              <td
                className="px-2.5 py-2.5 text-right tabular-nums whitespace-nowrap"
                title={`Soma das ${totals.metaBaseCount} unidades com meta definida`}
              >
                {formatBRLWhole(totals.meta)}
              </td>
              <td
                className="px-2.5 py-2.5 text-right tabular-nums whitespace-nowrap"
                title={`Soma das ${totals.faturamentoBaseCount} unidades com faturamento apurado`}
              >
                {formatBRLWhole(totals.faturamento)}
              </td>
              <td
                className="px-2.5 py-2.5 text-right tabular-nums whitespace-nowrap"
                title={`Soma das ${totals.forecastBaseCount} unidades com forecast`}
              >
                {formatBRLWhole(totals.forecast)}
              </td>
              <td className="px-2.5 py-2.5 text-right tabular-nums whitespace-nowrap">
                {showSemaforo ? (
                  <SemaforoTag pctForecast={totals.pctForecast} compact />
                ) : (
                  <span>{formatPercent(totals.pctForecast)}</span>
                )}
              </td>
              <td
                className="px-2.5 py-2.5 text-right tabular-nums whitespace-nowrap"
                title="Consolidado: soma(fecharam) ÷ soma(compareceram)"
              >
                {formatPercent(totals.taxaConversaoAvaliacao)}
              </td>
              <td
                className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap"
                title="Consolidado: soma(horas livres) ÷ soma(horas disponíveis)"
              >
                {formatPercent(totals.vacanciaRealizado)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
