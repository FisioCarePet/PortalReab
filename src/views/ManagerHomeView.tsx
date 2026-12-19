import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Database,
  Search,
  X,
} from 'lucide-react';
import type {
  AlertSeverity,
  PortalPeriodMeta,
  UnitRecord,
} from '@/src/types/portal';
import {
  formatBRL,
  formatBRLShort,
  formatPercent,
} from '@/src/utils/format';
import {
  buildUnitAlerts,
  consolidateUnits,
  getSemaforoForecast,
  getSeverityLabel,
  safeRatio,
} from '@/src/utils/metrics';
import { ConversionFunnel } from '@/src/components/ConversionFunnel';
import { SemaforoTag } from '@/src/components/SemaforoTag';
import { UnitsTable } from '@/src/components/UnitsTable';

interface ManagerHomeViewProps {
  units: UnitRecord[];
  periodMeta: PortalPeriodMeta;
  onSelectUnit: (unit: UnitRecord) => void;
}

type FunnelScope = 'rede' | 'proprias' | 'franquias';

export function ManagerHomeView({
  units,
  periodMeta,
  onSelectUnit,
}: ManagerHomeViewProps) {
  const [funnelScope, setFunnelScope] = useState<FunnelScope>('rede');
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'todos' | AlertSeverity>('todos');

  const proprias = useMemo(
    () => units.filter((u) => u.type === 'propria'),
    [units],
  );
  const franquias = useMemo(
    () => units.filter((u) => u.type === 'franquia'),
    [units],
  );

  const redeTotals = useMemo(() => consolidateUnits(units), [units]);
  const propriasTotals = useMemo(() => consolidateUnits(proprias), [proprias]);
  const franquiasTotals = useMemo(() => consolidateUnits(franquias), [franquias]);

  const ownSemaforoCounts = useMemo(() => {
    const counts = { verde: 0, laranja: 0, vermelho: 0 };
    for (const u of proprias) {
      const s = getSemaforoForecast(safeRatio(u.forecastFechamento, u.metaMensal));
      if (s) counts[s] += 1;
    }
    return counts;
  }, [proprias]);

  const funnelTotals =
    funnelScope === 'proprias'
      ? propriasTotals
      : funnelScope === 'franquias'
        ? franquiasTotals
        : redeTotals;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredProprias = useMemo(() => {
    if (!normalizedQuery) return proprias;
    return proprias.filter(
      (u) =>
        u.name.toLowerCase().includes(normalizedQuery) ||
        u.cityState.toLowerCase().includes(normalizedQuery),
    );
  }, [proprias, normalizedQuery]);

  const filteredFranquias = useMemo(() => {
    if (!normalizedQuery) return franquias;
    return franquias.filter(
      (u) =>
        u.name.toLowerCase().includes(normalizedQuery) ||
        u.cityState.toLowerCase().includes(normalizedQuery),
    );
  }, [franquias, normalizedQuery]);

  const allAlerts = useMemo(() => buildUnitAlerts(units), [units]);
  const filteredAlerts = useMemo(() => {
    if (severityFilter === 'todos') return allAlerts;
    return allAlerts.filter((a) => a.severity === severityFilter);
  }, [allAlerts, severityFilter]);

  const severityCounts = useMemo(() => {
    const counts: Record<AlertSeverity, number> = {
      critico: 0,
      alto: 0,
      atencao: 0,
      dados: 0,
    };
    for (const a of allAlerts) counts[a.severity] += 1;
    return counts;
  }, [allAlerts]);

  const pctRealRede = redeTotals.pctRealizado ?? 0;
  const pctForRede = redeTotals.pctForecast ?? 0;
  const progressWidth = Math.min(100, Math.max(0, Math.round(pctRealRede * 100)));
  const expectedPacePct = periodMeta.diaAtual / periodMeta.diasNoMes;
  const expectedPaceMarker = Math.round(expectedPacePct * 100);

  return (
    <div className="space-y-6">
      {/* 1. TOPO — Faixa de indicadores grandes */}
      <section
        className="bg-white border border-[#D5DDD5] rounded-lg overflow-hidden"
        aria-label="Indicadores principais do mês"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#D5DDD5]">
          {/* Faturamento vs Meta com barra de progresso */}
          <div className="lg:col-span-5 p-5 flex flex-col justify-between bg-[#114525] text-white">
            <div>
              <div className="flex items-baseline justify-between gap-2 text-xs text-white/75">
                <span className="font-bold text-white/95">
                  Faturamento da rede vs meta
                </span>
                <span className="tabular-nums">
                  {units.length} unidades · dia {periodMeta.diaAtual}/{periodMeta.diasNoMes}
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-display font-bold text-3xl sm:text-4xl leading-none tabular-nums">
                  {formatBRL(redeTotals.faturamento)}
                </span>
                <span className="text-sm text-white/80 tabular-nums">
                  de {formatBRL(redeTotals.meta)}
                </span>
              </div>
            </div>

            <div className="mt-5">
              <div className="relative w-full h-3 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#FF980E] rounded-full transition-all"
                  style={{ width: `${progressWidth}%` }}
                />
                {/* Marca de ritmo linear do mês */}
                <span
                  className="absolute inset-y-0 w-0.5 bg-white"
                  style={{ left: `${expectedPaceMarker}%` }}
                  title={`Ritmo linear esperado em ${periodMeta.dataCorte}: ${formatPercent(expectedPacePct)}`}
                  aria-hidden="true"
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-white/80 tabular-nums">
                <span>
                  Atingido: <strong className="text-white">{formatPercent(redeTotals.pctRealizado)}</strong>
                </span>
                <span>
                  Ritmo esperado: <strong className="text-white">{formatPercent(expectedPacePct)}</strong>
                </span>
              </div>
              <div className="mt-1 text-[11px] text-white/65">
                Base da soma: {redeTotals.faturamentoBaseCount} unid. com faturamento e {redeTotals.metaBaseCount} unid. com meta definida.
              </div>
            </div>
          </div>

          {/* Forecast do fechamento (Rede) */}
          <div className="lg:col-span-4 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-baseline justify-between gap-2 text-xs text-[#4B5D51]">
                <span className="font-bold text-[#114525]">Forecast de fechamento (rede)</span>
                <span className="tabular-nums">Projeção {periodMeta.referenciaMes}</span>
              </div>
              <div className="mt-2.5 flex items-baseline gap-2.5">
                <span className="font-display font-bold text-3xl sm:text-4xl text-[#114525] leading-none tabular-nums">
                  {formatBRL(redeTotals.forecast)}
                </span>
              </div>
              <div className="mt-2 text-sm text-[#4B5D51] tabular-nums">
                Percentual projetado:{' '}
                <strong className="text-[#114525] font-bold">
                  {formatPercent(pctForRede)}
                </strong>{' '}
                <span className="text-xs text-[#6B7E70]">(sem semáforo no consolidado c/ franquias)</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#E6ECE6] flex items-center justify-between text-xs gap-2">
              <span className="text-[#4B5D51]">
                Próprias ({proprias.length}): <strong className="text-[#114525] tabular-nums">{formatBRLShort(propriasTotals.forecast)}</strong>
              </span>
              <span className="text-[#4B5D51]">
                Franquias ({franquias.length}): <strong className="text-[#114525] tabular-nums">{formatBRLShort(franquiasTotals.forecast)}</strong>
              </span>
            </div>
          </div>

          {/* Semáforo exclusivo das Unidades Próprias */}
          <div className="lg:col-span-3 p-5 flex flex-col justify-between bg-[#F8FAF8]">
            <div>
              <div className="text-xs font-bold text-[#114525]">
                Percentual projetado — Próprias
              </div>
              <div className="text-[11px] text-[#4B5D51] mt-0.5">
                Semáforo exclusivo para unidades próprias
              </div>

              <div className="mt-3">
                <SemaforoTag pctForecast={propriasTotals.pctForecast} showDescription />
              </div>

              <div className="mt-1.5 text-xs text-[#4B5D51] tabular-nums">
                {formatBRL(propriasTotals.forecast)} / {formatBRL(propriasTotals.meta)}
              </div>
            </div>

            <dl className="mt-4 pt-3 border-t border-[#DCE3DC] grid grid-cols-3 gap-2 text-center text-[11px] tabular-nums">
              <div>
                <dt className="text-[#254E10] font-bold">≥ 80%</dt>
                <dd className="font-display font-bold text-lg text-[#254E10] leading-tight">
                  {ownSemaforoCounts.verde}
                </dd>
              </div>
              <div>
                <dt className="text-[#8F4A00] font-bold">60–79%</dt>
                <dd className="font-display font-bold text-lg text-[#8F4A00] leading-tight">
                  {ownSemaforoCounts.laranja}
                </dd>
              </div>
              <div>
                <dt className="text-[#991B1B] font-bold">&lt; 60%</dt>
                <dd className="font-display font-bold text-lg text-[#991B1B] leading-tight">
                  {ownSemaforoCounts.vermelho}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Faixa operacional secundária (consolidada: soma numeradores ÷ soma denominadores) */}
        <div className="border-t border-[#D5DDD5] px-5 py-3 bg-white grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="text-[#4B5D51]">Ticket médio particular</div>
            <div className="font-display font-bold text-lg text-[#114525] tabular-nums leading-snug">
              {formatBRL(redeTotals.ticketMedioParticular)}
            </div>
            <div className="text-[11px] text-[#6B7E70]">Receita fechada ÷ contratos</div>
          </div>
          <div>
            <div className="text-[#4B5D51]">Conversão de avaliação</div>
            <div className="font-display font-bold text-lg text-[#37691A] tabular-nums leading-snug">
              {formatPercent(redeTotals.taxaConversaoAvaliacao)}
            </div>
            <div className="text-[11px] text-[#6B7E70]">Fecharam ÷ compareceram</div>
          </div>
          <div>
            <div className="text-[#4B5D51]">Vacância de agenda (realizado)</div>
            <div className="font-display font-bold text-lg text-[#114525] tabular-nums leading-snug">
              {formatPercent(redeTotals.vacanciaRealizado)}
            </div>
            <div className="text-[11px] text-[#6B7E70]">Horas livres ÷ disponíveis</div>
          </div>
          <div>
            <div className="text-[#4B5D51]">Unidades em alerta / pendência</div>
            <div className="font-display font-bold text-lg text-[#A35700] tabular-nums leading-snug">
              {allAlerts.length}
            </div>
            <div className="text-[11px] text-[#6B7E70]">
              {severityCounts.critico} críticos · {severityCounts.dados} com dados "—"
            </div>
          </div>
        </div>
      </section>

      {/* 2. MEIO — Funil do mês em três etapas */}
      <ConversionFunnel
        title="Funil do mês em três etapas"
        subtitle="Percentuais consolidados calculados pela soma dos numeradores dividida pela soma dos denominadores (nunca média simples)."
        leads={funnelTotals.leads}
        agendados={funnelTotals.agendados}
        compareceram={funnelTotals.compareceram}
        fecharam={funnelTotals.fecharam}
        headerRight={
          <div className="inline-flex items-center p-0.5 bg-[#EAEFEA] rounded border border-[#D5DDD5]">
            {(
              [
                ['rede', `Rede (${units.length})`],
                ['proprias', `Próprias (${proprias.length})`],
                ['franquias', `Franquias (${franquias.length})`],
              ] as Array<[FunnelScope, string]>
            ).map(([scope, label]) => (
              <button
                key={scope}
                type="button"
                onClick={() => setFunnelScope(scope)}
                className={`px-2.5 py-1 text-xs font-bold rounded transition-colors whitespace-nowrap ${
                  funnelScope === scope
                    ? 'bg-[#114525] text-white'
                    : 'text-[#3E5043] hover:text-[#114525]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      {/* Barra de busca rápida para as duas tabelas */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg text-[#114525] leading-tight">
            Desempenho por unidade — ordem alfabética
          </h2>
          <p className="text-xs text-[#4B5D51]">
            Mesmas colunas nas duas tabelas. Semáforo de forecast aplicado somente às unidades próprias. Clique em uma unidade para ver detalhes.
          </p>
        </div>

        <div className="relative w-full sm:w-72 shrink-0">
          <Search className="w-4 h-4 text-[#4B5D51] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar cidade ou bairro..."
            aria-label="Buscar unidade por cidade ou bairro"
            className="w-full pl-9 pr-8 py-2 bg-white border border-[#C7D1C8] rounded text-sm text-[#142419] placeholder:text-[#6B7E70] focus:border-[#FF980E] focus:outline-none min-h-[40px]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4B5D51] hover:text-[#114525] p-0.5"
              aria-label="Limpar busca"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 3. ABAIXO — Duas tabelas fixas lado a lado (empilhadas no mobile) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        <UnitsTable
          title="Unidades próprias"
          subtitle="Com semáforo no % do forecast (≥80% verde · 60–79,9% laranja · <60% vermelho)"
          units={filteredProprias}
          showSemaforo
          onSelectUnit={onSelectUnit}
          maxBodyHeightClass="max-h-[540px]"
          subtotalLabel={
            normalizedQuery
              ? `Subtotal filtro (${filteredProprias.length} de ${proprias.length})`
              : `Subtotal próprias (${proprias.length})`
          }
        />

        <UnitsTable
          title="Franquias"
          subtitle="Mesmas colunas · % do forecast em texto neutro (sem semáforo)"
          units={filteredFranquias}
          showSemaforo={false}
          onSelectUnit={onSelectUnit}
          maxBodyHeightClass="max-h-[540px]"
          subtotalLabel={
            normalizedQuery
              ? `Subtotal filtro (${filteredFranquias.length} de ${franquias.length})`
              : `Subtotal franquias (${franquias.length})`
          }
        />
      </div>

      {/* 4. RODAPÉ DA TELA — Alertas ordenados por gravidade */}
      <section
        className="bg-white border border-[#D5DDD5] rounded-lg overflow-hidden"
        aria-label="Alertas das unidades que precisam de atenção"
      >
        <div className="px-5 py-4 border-b border-[#D5DDD5] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#114525] leading-tight">
              Alertas das unidades que precisam de atenção
            </h2>
            <p className="text-xs text-[#4B5D51] mt-0.5">
              Ordenados por gravidade: Crítico, Alto, Atenção e Pendência de dados ("—"). Clique para abrir o detalhe da unidade.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-0.5 bg-[#EAEFEA] rounded border border-[#D5DDD5]">
            {(
              [
                ['todos', `Todos (${allAlerts.length})`],
                ['critico', `Crítico (${severityCounts.critico})`],
                ['alto', `Alto (${severityCounts.alto})`],
                ['atencao', `Atenção (${severityCounts.atencao})`],
                ['dados', `Pendência (${severityCounts.dados})`],
              ] as Array<['todos' | AlertSeverity, string]>
            ).map(([sev, label]) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`px-2.5 py-1 text-xs font-bold rounded transition-colors whitespace-nowrap ${
                  severityFilter === sev
                    ? 'bg-[#114525] text-white'
                    : 'text-[#3E5043] hover:text-[#114525]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[#E6ECE6] max-h-[380px] overflow-y-auto fc-scroll">
          {filteredAlerts.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-[#4B5D51]">
              Nenhum alerta nesta faixa de gravidade.
            </div>
          ) : (
            filteredAlerts.map((alert) => {
              const targetUnit = units.find((u) => u.id === alert.unitId);
              const badgeStyle = {
                critico: 'text-[#991B1B] bg-[#DC2626]/10 border-[#DC2626]/25',
                alto: 'text-[#8F4A00] bg-[#FF980E]/15 border-[#FF980E]/40',
                atencao: 'text-[#8F4A00] bg-[#FFF4E0] border-[#FF980E]/30',
                dados: 'text-[#3E5043] bg-[#EAEFEA] border-[#CBD5CC]',
              }[alert.severity];
              const Icon =
                alert.severity === 'critico'
                  ? AlertCircle
                  : alert.severity === 'dados'
                    ? Database
                    : AlertTriangle;

              return (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => targetUnit && onSelectUnit(targetUnit)}
                  className="w-full text-left px-5 py-3.5 hover:bg-[#F8FAF8] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 border rounded text-[11px] font-bold whitespace-nowrap shrink-0 mt-0.5 ${badgeStyle}`}
                    >
                      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
                      {getSeverityLabel(alert.severity)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#114525] flex flex-wrap items-center gap-x-2">
                        <span>{alert.unitName}</span>
                        <span className="text-xs font-normal text-[#4B5D51]">
                          {alert.unitType === 'propria' ? 'Própria' : 'Franquia'} · {alert.category}
                        </span>
                      </div>
                      <p className="text-xs text-[#4B5D51] mt-0.5 leading-snug">
                        {alert.detail}
                      </p>
                    </div>
                  </div>
                  <div className="sm:text-right shrink-0 pl-0 sm:pl-2">
                    <span className="font-display font-bold text-base text-[#114525] tabular-nums whitespace-nowrap">
                      {alert.metricValue}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
