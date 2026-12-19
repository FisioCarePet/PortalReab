import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Search } from 'lucide-react';
import type {
  PortalPeriodMeta,
  UnitRecord,
  UnitType,
  VacancyTimelinePoint,
} from '@/src/types/portal';
import {
  formatHours,
  formatPercent,
  MISSING_LABEL,
} from '@/src/utils/format';
import { consolidateUnits, safeRatio } from '@/src/utils/metrics';

interface VacancyViewProps {
  units: UnitRecord[];
  timeline: VacancyTimelinePoint[];
  periodMeta: PortalPeriodMeta;
  onSelectUnit: (unit: UnitRecord) => void;
}

export function VacancyView({
  units,
  timeline,
  periodMeta,
  onSelectUnit,
}: VacancyViewProps) {
  const [typeFilter, setTypeFilter] = useState<'todas' | UnitType>('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'vacancia_desc' | 'vacancia_asc' | 'nome'>('vacancia_desc');

  const filteredUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = units.filter((u) => {
      if (typeFilter !== 'todas' && u.type !== typeFilter) return false;
      if (q && !u.name.toLowerCase().includes(q) && !u.cityState.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    return [...base].sort((a, b) => {
      if (sortBy === 'nome') return a.name.localeCompare(b.name, 'pt-BR');
      const va = safeRatio(a.horasLivresRealizado, a.horasDisponiveisMes) ?? -1;
      const vb = safeRatio(b.horasLivresRealizado, b.horasDisponiveisMes) ?? -1;
      return sortBy === 'vacancia_desc' ? vb - va : va - vb;
    });
  }, [units, typeFilter, searchQuery, sortBy]);

  const totals = useMemo(() => consolidateUnits(filteredUnits), [filteredUnits]);

  const chartData = useMemo(
    () =>
      timeline.map((p) => ({
        data: p.data,
        tipo: p.tipo === 'realizado' ? 'Realizado' : 'Projetado',
        vacanciaPct: Number(((p.horasLivres / p.horasDisponiveis) * 100).toFixed(1)),
        horasLivres: p.horasLivres,
        horasDisp: p.horasDisponiveis,
      })),
    [timeline],
  );

  const highVacancyCount = useMemo(
    () =>
      filteredUnits.filter((u) => {
        const v = safeRatio(u.horasLivresRealizado, u.horasDisponiveisMes);
        return v !== null && v >= 0.7;
      }).length,
    [filteredUnits],
  );

  return (
    <div className="space-y-6">
      {/* KPIs consolidados */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Resumo de vacância das agendas">
        <div className="bg-[#114525] text-white rounded-lg p-5">
          <div className="text-xs text-white/75">Vacância realizada ({periodMeta.janelaRealizadoVacancia})</div>
          <div className="font-display font-bold text-3xl sm:text-4xl tabular-nums mt-1.5 leading-none">
            {formatPercent(totals.vacanciaRealizado)}
          </div>
          <div className="text-[11px] text-white/70 mt-1 tabular-nums">
            {formatHours(totals.horasLivresRealizado)} livres / {formatHours(totals.horasDispRealizado)}
          </div>
        </div>
        <div className="bg-white border border-[#D5DDD5] rounded-lg p-5">
          <div className="text-xs text-[#4B5D51]">Vacância próximos 15 dias ({periodMeta.janelaProx15Vacancia})</div>
          <div className="font-display font-bold text-3xl sm:text-4xl text-[#A35700] tabular-nums mt-1.5 leading-none">
            {formatPercent(totals.vacanciaProx15)}
          </div>
          <div className="text-[11px] text-[#6B7E70] mt-1 tabular-nums">
            {formatHours(totals.horasLivresProx15)} livres / {formatHours(totals.horasDispProx15)}
          </div>
        </div>
        <div className="bg-white border border-[#D5DDD5] rounded-lg p-5">
          <div className="text-xs text-[#4B5D51]">Horas livres (próximos 15 dias)</div>
          <div className="font-display font-bold text-3xl sm:text-4xl text-[#114525] tabular-nums mt-1.5 leading-none">
            {formatHours(totals.horasLivresProx15)}
          </div>
          <div className="text-[11px] text-[#6B7E70] mt-1">
            Capacidade aberta p/ campanhas e encaixes
          </div>
        </div>
        <div className="bg-white border border-[#D5DDD5] rounded-lg p-5">
          <div className="text-xs text-[#4B5D51]">Unidades com vacância ≥ 70%</div>
          <div className="font-display font-bold text-3xl sm:text-4xl text-[#991B1B] tabular-nums mt-1.5 leading-none">
            {highVacancyCount}
          </div>
          <div className="text-[11px] text-[#6B7E70] mt-1">
            Prioridade de preenchimento comercial
          </div>
        </div>
      </section>

      {/* Curva diária Realizado + Próximos 15 dias */}
      <section className="bg-white border border-[#D5DDD5] rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-4">
          <div>
            <h2 className="font-display font-bold text-lg text-[#114525]">
              Curva de vacância diária — realizado e próximos 15 dias
            </h2>
            <p className="text-xs text-[#4B5D51]">
              Linha vertical marca o corte de {periodMeta.dataCorte}. À esquerda: realizado; à direita: agenda aberta projetada.
            </p>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -8, bottom: 0 }}>
              <defs>
                <linearGradient id="vacFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#37691A" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#37691A" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E9E2" vertical={false} />
              <XAxis dataKey="data" tick={{ fontSize: 11, fill: '#4B5D51' }} axisLine={{ stroke: '#CBD5CC' }} tickLine={false} />
              <YAxis domain={[30, 80]} unit="%" tick={{ fontSize: 12, fill: '#4B5D51' }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(val) => [`${String(val).replace('.', ',')}%`, 'Vacância']}
                contentStyle={{ borderRadius: 6, border: '1px solid #D5DDD5', fontSize: 12 }}
              />
              <ReferenceLine
                x={periodMeta.dataCorte}
                stroke="#FF980E"
                strokeWidth={2}
                strokeDasharray="4 4"
                label={{ value: `Corte ${periodMeta.dataCorte}`, fill: '#A35700', fontSize: 11, position: 'top' }}
              />
              <Area
                type="monotone"
                dataKey="vacanciaPct"
                stroke="#114525"
                strokeWidth={2.5}
                fill="url(#vacFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Tabela por unidade */}
      <section className="bg-white border border-[#D5DDD5] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#D5DDD5] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-0.5 bg-[#EAEFEA] rounded border border-[#D5DDD5]">
              {(
                [
                  ['todas', `Todas (${units.length})`],
                  ['propria', 'Próprias'],
                  ['franquia', 'Franquias'],
                ] as Array<['todas' | UnitType, string]>
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTypeFilter(k)}
                  className={`px-2.5 py-1 text-xs font-bold rounded transition-colors whitespace-nowrap ${
                    typeFilter === k ? 'bg-[#114525] text-white' : 'text-[#3E5043] hover:text-[#114525]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <select
              aria-label="Ordenar tabela de vacância"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="bg-white border border-[#C7D1C8] rounded px-2.5 py-1.5 text-xs text-[#142419] min-h-[34px]"
            >
              <option value="vacancia_desc">Maior vacância primeiro</option>
              <option value="vacancia_asc">Menor vacância primeiro</option>
              <option value="nome">Ordem alfabética</option>
            </select>
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-4 h-4 text-[#4B5D51] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar unidade..."
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-[#C7D1C8] rounded text-xs text-[#142419] min-h-[34px]"
            />
          </div>
        </div>

        <div className="overflow-auto fc-scroll max-h-[500px]">
          <table className="w-full text-xs border-collapse min-w-[740px]">
            <thead className="sticky top-0 z-10 bg-[#EAEFEA] border-b border-[#CBD5CC] text-[#114525]">
              <tr>
                <th scope="col" className="text-left font-bold px-4 py-2.5">Unidade</th>
                <th scope="col" className="text-left font-bold px-3 py-2.5">Tipo</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">Disp. (real.)</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">Livres (real.)</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">% Vac. real.</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">Disp. (próx. 15d)</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">Livres (próx. 15d)</th>
                <th scope="col" className="text-right font-bold px-4 py-2.5">% Vac. próx. 15d</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6ECE6]">
              {filteredUnits.map((u) => {
                const vacReal = safeRatio(u.horasLivresRealizado, u.horasDisponiveisMes);
                const vacProx = safeRatio(u.horasLivresProx15, u.horasDisponiveisProx15);
                const critical = vacReal !== null && vacReal >= 0.7;

                return (
                  <tr
                    key={u.id}
                    onClick={() => onSelectUnit(u)}
                    className="hover:bg-[#F1F6F1] cursor-pointer h-[38px]"
                  >
                    <td className="px-4 py-2 font-bold text-[#142419] whitespace-nowrap">{u.name}</td>
                    <td className="px-3 py-2 text-[#4B5D51] whitespace-nowrap">
                      {u.type === 'propria' ? 'Própria' : 'Franquia'}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatHours(u.horasDisponiveisMes)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatHours(u.horasLivresRealizado)}</td>
                    <td className={`px-3 py-2 text-right tabular-nums font-bold ${critical ? 'text-[#991B1B]' : 'text-[#114525]'}`}>
                      {vacReal !== null ? formatPercent(vacReal) : MISSING_LABEL}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatHours(u.horasDisponiveisProx15)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatHours(u.horasLivresProx15)}</td>
                    <td className="px-4 py-2 text-right tabular-nums font-bold text-[#A35700]">
                      {vacProx !== null ? formatPercent(vacProx) : MISSING_LABEL}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="sticky bottom-0 z-10 bg-[#EAEFEA] border-t-2 border-[#114525] font-bold text-[#114525]">
              <tr>
                <td colSpan={2} className="px-4 py-2.5">Consolidado ({filteredUnits.length} unid.)</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatHours(totals.horasDispRealizado)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatHours(totals.horasLivresRealizado)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatPercent(totals.vacanciaRealizado)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatHours(totals.horasDispProx15)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatHours(totals.horasLivresProx15)}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{formatPercent(totals.vacanciaProx15)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
