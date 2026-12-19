import { ArrowUpRight, X } from 'lucide-react';
import type { UnitRecord } from '@/src/types/portal';
import {
  formatBRL,
  formatDateDDMM,
  formatHours,
  formatInt,
  formatPercent,
} from '@/src/utils/format';
import { safeRatio } from '@/src/utils/metrics';
import { SemaforoTag } from '@/src/components/SemaforoTag';

interface UnitDetailDrawerProps {
  unit: UnitRecord | null;
  onClose: () => void;
  onOpenFullPanel: (unitId: string) => void;
}

export function UnitDetailDrawer({
  unit,
  onClose,
  onOpenFullPanel,
}: UnitDetailDrawerProps) {
  if (!unit) return null;

  const pctReal = safeRatio(unit.faturamentoRealizado, unit.metaMensal);
  const pctFor = safeRatio(unit.forecastFechamento, unit.metaMensal);
  const taxaAg = safeRatio(unit.agendados, unit.leadsQualificados);
  const taxaComp = safeRatio(unit.compareceram, unit.agendados);
  const convAval = safeRatio(unit.fecharamTratamento, unit.compareceram);
  const ticketMedio = safeRatio(unit.receitaParticularFechada, unit.fecharamTratamento);
  const vacReal = safeRatio(unit.horasLivresRealizado, unit.horasDisponiveisMes);
  const vacProx = safeRatio(unit.horasLivresProx15, unit.horasDisponiveisProx15);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`Detalhes de ${unit.name}`}>
      <div
        className="fixed inset-0 bg-[#0A2013]/50"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl border-l border-[#D5DDD5] flex flex-col">
        <div className="px-5 py-4 bg-[#114525] text-white flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-xs text-white/75">
              {unit.type === 'propria' ? 'Unidade própria' : 'Franquia'} · {unit.cityState} · {unit.region}
            </div>
            <h2 className="font-display font-bold text-xl leading-tight mt-0.5 truncate">
              {unit.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded shrink-0"
            aria-label="Fechar detalhes da unidade"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
          {unit.observacaoOperacional && (
            <div className="p-3 bg-[#FFF8EE] border border-[#FF980E]/40 rounded text-xs text-[#6B3800] leading-relaxed">
              <strong className="block mb-0.5">Observação operacional</strong>
              {unit.observacaoOperacional}
            </div>
          )}

          {/* Resultado financeiro */}
          <div className="space-y-2.5">
            <h3 className="font-display font-bold text-sm text-[#114525]">
              Faturamento e forecast
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-[#F8FAF8] border border-[#DCE3DC] rounded">
                <div className="text-xs text-[#4B5D51]">Meta mensal</div>
                <div className="font-display font-bold text-lg text-[#114525] tabular-nums mt-0.5">
                  {formatBRL(unit.metaMensal)}
                </div>
              </div>
              <div className="p-3 bg-[#F8FAF8] border border-[#DCE3DC] rounded">
                <div className="text-xs text-[#4B5D51]">Realizado</div>
                <div className="font-display font-bold text-lg text-[#114525] tabular-nums mt-0.5">
                  {formatBRL(unit.faturamentoRealizado)}
                </div>
                <div className="text-[11px] text-[#4B5D51] tabular-nums">
                  {formatPercent(pctReal)} da meta
                </div>
              </div>
              <div className="col-span-2 p-3 bg-[#F8FAF8] border border-[#DCE3DC] rounded flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[#4B5D51]">Forecast de fechamento</div>
                  <div className="font-display font-bold text-xl text-[#114525] tabular-nums mt-0.5">
                    {formatBRL(unit.forecastFechamento)}
                  </div>
                </div>
                <div className="text-right">
                  {unit.type === 'propria' ? (
                    <SemaforoTag pctForecast={pctFor} />
                  ) : (
                    <div>
                      <div className="font-display font-bold text-lg text-[#3E5043] tabular-nums">
                        {formatPercent(pctFor)}
                      </div>
                      <div className="text-[10px] text-[#4B5D51]">
                        Semáforo apenas p/ próprias
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Funil */}
          <div className="space-y-2">
            <h3 className="font-display font-bold text-sm text-[#114525]">
              Funil do mês (com base explícita)
            </h3>
            <dl className="divide-y divide-[#E6ECE6] border border-[#DCE3DC] rounded text-xs">
              <div className="flex justify-between px-3 py-2.5">
                <dt className="text-[#4B5D51]">Leads qualificados</dt>
                <dd className="font-bold text-[#142419] tabular-nums">
                  {formatInt(unit.leadsQualificados)}
                </dd>
              </div>
              <div className="flex justify-between px-3 py-2.5">
                <dt className="text-[#4B5D51]">Agendados (base: leads)</dt>
                <dd className="font-bold text-[#142419] tabular-nums">
                  {formatInt(unit.agendados)} · {formatPercent(taxaAg)}
                </dd>
              </div>
              <div className="flex justify-between px-3 py-2.5">
                <dt className="text-[#4B5D51]">Compareceram (base: agendados)</dt>
                <dd className="font-bold text-[#142419] tabular-nums">
                  {formatInt(unit.compareceram)} · {formatPercent(taxaComp)}
                </dd>
              </div>
              <div className="flex justify-between px-3 py-2.5 bg-[#F8FAF8]">
                <dt className="text-[#114525] font-bold">Fecharam (base: compareceram)</dt>
                <dd className="font-bold text-[#114525] tabular-nums">
                  {formatInt(unit.fecharamTratamento)} · {formatPercent(convAval)}
                </dd>
              </div>
              <div className="flex justify-between px-3 py-2.5">
                <dt className="text-[#4B5D51]">Ticket médio particular</dt>
                <dd className="font-bold text-[#142419] tabular-nums">
                  {formatBRL(ticketMedio)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Vacância */}
          <div className="space-y-2">
            <h3 className="font-display font-bold text-sm text-[#114525]">
              Vacância de agenda
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-[#F8FAF8] border border-[#DCE3DC] rounded">
                <div className="text-[#4B5D51]">Realizado no mês</div>
                <div className="font-display font-bold text-lg text-[#114525] tabular-nums mt-0.5">
                  {formatPercent(vacReal)}
                </div>
                <div className="text-[#4B5D51] tabular-nums">
                  {formatHours(unit.horasLivresRealizado)} livres / {formatHours(unit.horasDisponiveisMes)}
                </div>
              </div>
              <div className="p-3 bg-[#F8FAF8] border border-[#DCE3DC] rounded">
                <div className="text-[#4B5D51]">Próximos 15 dias</div>
                <div className="font-display font-bold text-lg text-[#114525] tabular-nums mt-0.5">
                  {formatPercent(vacProx)}
                </div>
                <div className="text-[#4B5D51] tabular-nums">
                  {formatHours(unit.horasLivresProx15)} livres / {formatHours(unit.horasDisponiveisProx15)}
                </div>
              </div>
            </div>
          </div>

          <div className="text-xs text-[#4B5D51] pt-2 border-t border-[#E6ECE6] flex justify-between">
            <span>Integração: {unit.integracaoBitrix === 'integrado' ? 'Bitrix24 + planilha' : unit.integracaoBitrix === 'parcial' ? 'Parcial' : 'Pendente'}</span>
            <span>Atualizado: {formatDateDDMM(unit.ultimaAtualizacao)}</span>
          </div>
        </div>

        <div className="p-4 border-t border-[#D5DDD5] bg-[#F8FAF8] shrink-0">
          <button
            type="button"
            onClick={() => onOpenFullPanel(unit.id)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#FF980E] hover:bg-[#E58709] text-[#114525] font-bold text-sm rounded transition-colors"
          >
            <span>Abrir painel completo da unidade</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
