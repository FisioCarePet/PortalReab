import { AlertCircle, AlertTriangle, Database } from 'lucide-react';
import type {
  PortalPeriodMeta,
  PortalRole,
  UnitRecord,
} from '@/src/types/portal';
import {
  formatBRL,
  formatDateDDMM,
  formatHours,
  formatPercent,
  MISSING_LABEL,
} from '@/src/utils/format';
import {
  buildUnitAlerts,
  getSeverityLabel,
  safeRatio,
  sortUnitsAlphabetically,
} from '@/src/utils/metrics';
import { ConversionFunnel } from '@/src/components/ConversionFunnel';
import { SemaforoTag } from '@/src/components/SemaforoTag';

interface UnitPanelViewProps {
  role: PortalRole;
  /**
   * Em perfil 'franquia', recebe apenas o array de 1 elemento (a própria unidade)
   * ou a unidade já travada; NUNCA expõe outras unidades nem totalizadores da rede.
   */
  availableUnits: UnitRecord[];
  selectedUnitId: string;
  onSelectUnitId: (unitId: string) => void;
  periodMeta: PortalPeriodMeta;
}

export function UnitPanelView({
  role,
  availableUnits,
  selectedUnitId,
  onSelectUnitId,
  periodMeta,
}: UnitPanelViewProps) {
  const isFranchiseLocked = role === 'franquia';
  const sortedUnits = isFranchiseLocked
    ? availableUnits
    : sortUnitsAlphabetically(availableUnits);

  const unit =
    sortedUnits.find((u) => u.id === selectedUnitId) ?? sortedUnits[0];

  if (!unit) {
    return (
      <div className="bg-white border border-[#D5DDD5] rounded-lg p-8 text-center text-sm text-[#4B5D51]">
        Nenhuma unidade vinculada a este perfil. Solicite ao Administrador o vínculo na aba Configurações.
      </div>
    );
  }

  const pctReal = safeRatio(unit.faturamentoRealizado, unit.metaMensal);
  const pctFor = safeRatio(unit.forecastFechamento, unit.metaMensal);
  const ticketMedio = safeRatio(
    unit.receitaParticularFechada,
    unit.fecharamTratamento,
  );
  const vacReal = safeRatio(unit.horasLivresRealizado, unit.horasDisponiveisMes);
  const vacProx = safeRatio(unit.horasLivresProx15, unit.horasDisponiveisProx15);
  const horasOcupadasReal =
    unit.horasDisponiveisMes !== null && unit.horasLivresRealizado !== null
      ? unit.horasDisponiveisMes - unit.horasLivresRealizado
      : null;
  const horasOcupadasProx =
    unit.horasDisponiveisProx15 !== null && unit.horasLivresProx15 !== null
      ? unit.horasDisponiveisProx15 - unit.horasLivresProx15
      : null;

  // Alertas EXCLUSIVAMENTE desta unidade
  const unitAlerts = buildUnitAlerts([unit]);
  const progressWidth = Math.min(100, Math.max(0, Math.round((pctReal ?? 0) * 100)));
  const expectedPacePct = periodMeta.diaAtual / periodMeta.diasNoMes;

  return (
    <div className="space-y-6">
      {/* Cabeçalho da unidade */}
      <div className="bg-white border border-[#D5DDD5] rounded-lg p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs text-[#4B5D51]">
            {unit.type === 'propria' ? 'Unidade própria' : 'Franquia'} · {unit.cityState} · {unit.region} · Atualizado em {formatDateDDMM(unit.ultimaAtualizacao)}
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#114525] leading-tight mt-0.5 truncate">
            {unit.name}
          </h2>
          {isFranchiseLocked && (
            <p className="text-xs text-[#4B5D51] mt-1">
              Visão exclusiva da sua unidade. Nenhum dado ou totalizador de outras clínicas é exibido neste perfil.
            </p>
          )}
        </div>

        {/* Somente Admin e Gestores podem alternar entre unidades */}
        {!isFranchiseLocked && (
          <div className="shrink-0 w-full md:w-72">
            <label
              htmlFor="unit-panel-selector"
              className="block text-[11px] font-bold text-[#4B5D51] mb-1"
            >
              Inspecionar unidade ({sortedUnits.length})
            </label>
            <select
              id="unit-panel-selector"
              value={unit.id}
              onChange={(e) => onSelectUnitId(e.target.value)}
              className="w-full bg-white border border-[#C7D1C8] rounded px-3 py-2 text-sm text-[#142419] focus:border-[#FF980E] focus:outline-none min-h-[40px]"
            >
              {sortedUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.type === 'propria' ? 'Própria' : 'Franquia'})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {unit.observacaoOperacional && (
        <div className="p-4 bg-[#FFF8EE] border border-[#FF980E]/40 rounded-lg text-sm text-[#6B3800]">
          <strong>Observação operacional: </strong>
          {unit.observacaoOperacional}
        </div>
      )}

      {/* Faixa de indicadores da própria unidade */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Indicadores da unidade">
        {/* Meta e realizado */}
        <div className="sm:col-span-2 bg-[#114525] text-white rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between text-xs text-white/75">
              <span className="font-bold text-white/95">Faturamento vs meta do mês</span>
              <span className="tabular-nums">Corte {periodMeta.dataCorte}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-display font-bold text-3xl sm:text-4xl leading-none tabular-nums">
                {formatBRL(unit.faturamentoRealizado)}
              </span>
              <span className="text-sm text-white/80 tabular-nums">
                de {formatBRL(unit.metaMensal)}
              </span>
            </div>
          </div>

          <div className="mt-4">
            <div className="relative w-full h-2.5 bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#FF980E] rounded-full"
                style={{ width: `${progressWidth}%` }}
              />
              <span
                className="absolute inset-y-0 w-0.5 bg-white"
                style={{ left: `${Math.round(expectedPacePct * 100)}%` }}
                aria-hidden="true"
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs text-white/80 tabular-nums">
              <span>Atingido: <strong className="text-white">{formatPercent(pctReal)}</strong></span>
              <span>Ritmo esperado: <strong className="text-white">{formatPercent(expectedPacePct)}</strong></span>
            </div>
          </div>
        </div>

        {/* Forecast */}
        <div className="bg-white border border-[#D5DDD5] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-[#4B5D51]">Forecast de fechamento</div>
            <div className="font-display font-bold text-3xl text-[#114525] tabular-nums mt-2 leading-none">
              {formatBRL(unit.forecastFechamento)}
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#E6ECE6]">
            {unit.type === 'propria' ? (
              <SemaforoTag pctForecast={pctFor} showDescription />
            ) : (
              <div className="text-xs text-[#4B5D51] tabular-nums">
                Projeção sobre a meta:{' '}
                <strong className="text-[#114525]">{formatPercent(pctFor)}</strong>
                <div className="text-[11px] text-[#6B7E70] mt-0.5">
                  Semáforo exclusivo para unidades próprias
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Ticket médio */}
        <div className="bg-white border border-[#D5DDD5] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-[#4B5D51]">Ticket médio particular</div>
            <div className="font-display font-bold text-3xl text-[#114525] tabular-nums mt-2 leading-none">
              {formatBRL(ticketMedio)}
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#E6ECE6] text-xs text-[#4B5D51] tabular-nums">
            Receita particular fechada:{' '}
            <strong className="text-[#142419]">
              {formatBRL(unit.receitaParticularFechada)}
            </strong>
          </div>
        </div>
      </section>

      {/* Funil da unidade */}
      <ConversionFunnel
        title={`Funil do mês — ${unit.name}`}
        subtitle="Acompanhamento individual da unidade com base de cálculo explícita em cada etapa."
        leads={unit.leadsQualificados}
        agendados={unit.agendados}
        compareceram={unit.compareceram}
        fecharam={unit.fecharamTratamento}
      />

      {/* Vacância da unidade: Realizado vs Próximos 15 dias */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="Vacância da agenda da unidade">
        <div className="bg-white border border-[#D5DDD5] rounded-lg p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display font-bold text-lg text-[#114525]">
              Vacância realizada
            </h3>
            <span className="text-xs text-[#4B5D51] tabular-nums">
              {periodMeta.janelaRealizadoVacancia}
            </span>
          </div>

          <div className="mt-3 flex items-baseline gap-3">
            <span className="font-display font-bold text-4xl text-[#114525] tabular-nums leading-none">
              {formatPercent(vacReal)}
            </span>
            <span className="text-xs text-[#4B5D51]">
              {vacReal !== null && vacReal >= 0.72 ? 'Atenção: agenda muito ociosa' : 'horas livres ÷ disponíveis'}
            </span>
          </div>

          <div className="mt-4 w-full h-3 bg-[#E2E9E2] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${vacReal !== null ? Math.round((1 - vacReal) * 100) : 0}%`,
                backgroundColor: '#37691A',
              }}
            />
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-xs tabular-nums">
            <div>
              <dt className="text-[#4B5D51]">Disponíveis</dt>
              <dd className="font-bold text-[#142419]">{formatHours(unit.horasDisponiveisMes)}</dd>
            </div>
            <div>
              <dt className="text-[#4B5D51]">Ocupadas</dt>
              <dd className="font-bold text-[#37691A]">{formatHours(horasOcupadasReal)}</dd>
            </div>
            <div>
              <dt className="text-[#4B5D51]">Livres</dt>
              <dd className="font-bold text-[#A35700]">{formatHours(unit.horasLivresRealizado)}</dd>
            </div>
          </dl>
        </div>

        <div className="bg-white border border-[#D5DDD5] rounded-lg p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display font-bold text-lg text-[#114525]">
              Vacância próximos 15 dias
            </h3>
            <span className="text-xs text-[#4B5D51] tabular-nums">
              {periodMeta.janelaProx15Vacancia}
            </span>
          </div>

          <div className="mt-3 flex items-baseline gap-3">
            <span className="font-display font-bold text-4xl text-[#114525] tabular-nums leading-none">
              {formatPercent(vacProx)}
            </span>
            <span className="text-xs text-[#4B5D51]">projeção de agenda aberta</span>
          </div>

          <div className="mt-4 w-full h-3 bg-[#E2E9E2] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${vacProx !== null ? Math.round((1 - vacProx) * 100) : 0}%`,
                backgroundColor: '#FF980E',
              }}
            />
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-xs tabular-nums">
            <div>
              <dt className="text-[#4B5D51]">Disponíveis</dt>
              <dd className="font-bold text-[#142419]">{formatHours(unit.horasDisponiveisProx15)}</dd>
            </div>
            <div>
              <dt className="text-[#4B5D51]">Agendadas</dt>
              <dd className="font-bold text-[#37691A]">{formatHours(horasOcupadasProx)}</dd>
            </div>
            <div>
              <dt className="text-[#4B5D51]">Livres</dt>
              <dd className="font-bold text-[#A35700]">{formatHours(unit.horasLivresProx15)}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Alertas da própria unidade */}
      <section className="bg-white border border-[#D5DDD5] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#D5DDD5]">
          <h3 className="font-display font-bold text-base text-[#114525]">
            Pontos de atenção desta unidade
          </h3>
        </div>
        {unitAlerts.length === 0 ? (
          <div className="px-5 py-5 text-sm text-[#37691A]">
            Nenhum alerta crítico ou pendência de dados registrada para {unit.name} até {periodMeta.dataCorte}.
          </div>
        ) : (
          <div className="divide-y divide-[#E6ECE6]">
            {unitAlerts.map((alert) => {
              const Icon =
                alert.severity === 'critico'
                  ? AlertCircle
                  : alert.severity === 'dados'
                    ? Database
                    : AlertTriangle;
              return (
                <div key={alert.id} className="px-5 py-3.5 flex items-start justify-between gap-3 text-xs">
                  <div className="flex items-start gap-2.5">
                    <Icon className="w-4 h-4 text-[#A35700] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="font-bold text-[#114525]">
                        {getSeverityLabel(alert.severity)} · {alert.category}
                      </div>
                      <p className="text-[#4B5D51] mt-0.5">{alert.detail}</p>
                    </div>
                  </div>
                  <span className="font-display font-bold text-sm text-[#114525] tabular-nums">
                    {alert.metricValue ?? MISSING_LABEL}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
