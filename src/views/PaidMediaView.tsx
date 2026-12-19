import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  MediaCampaignRecord,
  MediaChannel,
  PortalPeriodMeta,
} from '@/src/types/portal';
import { formatBRL, formatInt } from '@/src/utils/format';
import { calcPairedRatio, safeRatio, sumAvailable } from '@/src/utils/metrics';

interface PaidMediaViewProps {
  campaigns: MediaCampaignRecord[];
  periodMeta: PortalPeriodMeta;
}

function summarizeChannel(items: MediaCampaignRecord[]) {
  const inv = sumAvailable(items, (c) => c.investimento).sum;
  const leads = sumAvailable(items, (c) => c.leadsQualificados).sum;
  const vendas = sumAvailable(items, (c) => c.vendasFechadas).sum;
  const receita = sumAvailable(items, (c) => c.receitaAtribuida).sum;

  // CPL e Custo por venda somando numeradores e denominadores em pares completos
  const cpl = calcPairedRatio(items, (c) => c.investimento, (c) => c.leadsQualificados).ratio;
  const cpv = calcPairedRatio(
    items,
    (c) => (c.vendasFechadas !== null ? c.investimento : null),
    (c) => c.vendasFechadas,
  ).ratio;
  const roas = calcPairedRatio(
    items,
    (c) => c.receitaAtribuida,
    (c) => (c.receitaAtribuida !== null ? c.investimento : null),
  ).ratio;

  return { inv, leads, vendas, receita, cpl, cpv, roas };
}

export function PaidMediaView({ campaigns, periodMeta }: PaidMediaViewProps) {
  const [channelFilter, setChannelFilter] = useState<'todos' | MediaChannel>('todos');

  const googleItems = useMemo(() => campaigns.filter((c) => c.channel === 'google'), [campaigns]);
  const metaItems = useMemo(() => campaigns.filter((c) => c.channel === 'meta'), [campaigns]);

  const googleSum = useMemo(() => summarizeChannel(googleItems), [googleItems]);
  const metaSum = useMemo(() => summarizeChannel(metaItems), [metaItems]);
  const allSum = useMemo(() => summarizeChannel(campaigns), [campaigns]);

  const filtered =
    channelFilter === 'google'
      ? googleItems
      : channelFilter === 'meta'
        ? metaItems
        : campaigns;

  const filteredSum = useMemo(() => summarizeChannel(filtered), [filtered]);

  const chartData = [
    {
      metric: 'CPL (R$/lead)',
      Google: Number((googleSum.cpl ?? 0).toFixed(2)),
      Meta: Number((metaSum.cpl ?? 0).toFixed(2)),
    },
    {
      metric: 'Custo por venda (R$)',
      Google: Number((googleSum.cpv ?? 0).toFixed(2)),
      Meta: Number((metaSum.cpv ?? 0).toFixed(2)),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Comparativo direto Google vs Meta vs Consolidado */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4" aria-label="Resumo por plataforma de mídia paga">
        {/* Google Ads */}
        <div className="bg-white border border-[#D5DDD5] rounded-lg p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-[#114525]">Google Ads</h2>
            <span className="text-xs text-[#4B5D51]">{googleItems.length} campanhas</span>
          </div>
          <div className="mt-3">
            <div className="text-xs text-[#4B5D51]">Investimento ({periodMeta.referenciaMes})</div>
            <div className="font-display font-bold text-3xl text-[#114525] tabular-nums leading-tight">
              {formatBRL(googleSum.inv)}
            </div>
          </div>
          <dl className="mt-4 pt-3 border-t border-[#E6ECE6] grid grid-cols-2 gap-3 text-xs tabular-nums">
            <div>
              <dt className="text-[#4B5D51]">Custo por lead (CPL)</dt>
              <dd className="font-display font-bold text-lg text-[#37691A]">{formatBRL(googleSum.cpl)}</dd>
            </div>
            <div>
              <dt className="text-[#4B5D51]">Custo por venda</dt>
              <dd className="font-display font-bold text-lg text-[#114525]">{formatBRL(googleSum.cpv)}</dd>
            </div>
            <div>
              <dt className="text-[#4B5D51]">Leads qualificados</dt>
              <dd className="font-bold text-[#142419]">{formatInt(googleSum.leads)}</dd>
            </div>
            <div>
              <dt className="text-[#4B5D51]">Vendas fechadas</dt>
              <dd className="font-bold text-[#142419]">{formatInt(googleSum.vendas)}</dd>
            </div>
          </dl>
        </div>

        {/* Meta Ads */}
        <div className="bg-white border border-[#D5DDD5] rounded-lg p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-[#114525]">Meta Ads</h2>
            <span className="text-xs text-[#4B5D51]">{metaItems.length} campanhas</span>
          </div>
          <div className="mt-3">
            <div className="text-xs text-[#4B5D51]">Investimento ({periodMeta.referenciaMes})</div>
            <div className="font-display font-bold text-3xl text-[#114525] tabular-nums leading-tight">
              {formatBRL(metaSum.inv)}
            </div>
          </div>
          <dl className="mt-4 pt-3 border-t border-[#E6ECE6] grid grid-cols-2 gap-3 text-xs tabular-nums">
            <div>
              <dt className="text-[#4B5D51]">Custo por lead (CPL)</dt>
              <dd className="font-display font-bold text-lg text-[#37691A]">{formatBRL(metaSum.cpl)}</dd>
            </div>
            <div>
              <dt className="text-[#4B5D51]">Custo por venda</dt>
              <dd className="font-display font-bold text-lg text-[#A35700]">{formatBRL(metaSum.cpv)}</dd>
            </div>
            <div>
              <dt className="text-[#4B5D51]">Leads qualificados</dt>
              <dd className="font-bold text-[#142419]">{formatInt(metaSum.leads)}</dd>
            </div>
            <div>
              <dt className="text-[#4B5D51]">Vendas fechadas</dt>
              <dd className="font-bold text-[#142419]">{formatInt(metaSum.vendas)}</dd>
            </div>
          </dl>
        </div>

        {/* Consolidado */}
        <div className="bg-[#114525] text-white rounded-lg p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display font-bold text-lg">Consolidado (Google + Meta)</h2>
            <span className="text-xs text-white/75">corte {periodMeta.dataCorte}</span>
          </div>
          <div className="mt-3">
            <div className="text-xs text-white/75">Investimento total</div>
            <div className="font-display font-bold text-3xl tabular-nums leading-tight">
              {formatBRL(allSum.inv)}
            </div>
          </div>
          <dl className="mt-4 pt-3 border-t border-white/15 grid grid-cols-2 gap-3 text-xs tabular-nums">
            <div>
              <dt className="text-white/75">CPL consolidado</dt>
              <dd className="font-display font-bold text-lg text-[#FF980E]">{formatBRL(allSum.cpl)}</dd>
            </div>
            <div>
              <dt className="text-white/75">Custo por venda</dt>
              <dd className="font-display font-bold text-lg text-white">{formatBRL(allSum.cpv)}</dd>
            </div>
            <div>
              <dt className="text-white/75">Total leads</dt>
              <dd className="font-bold">{formatInt(allSum.leads)}</dd>
            </div>
            <div>
              <dt className="text-white/75">Vendas apuradas</dt>
              <dd className="font-bold">{formatInt(allSum.vendas)}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Gráfico comparativo */}
      <section className="bg-white border border-[#D5DDD5] rounded-lg p-5">
        <h3 className="font-display font-bold text-lg text-[#114525]">
          Comparativo de eficiência: Google Ads vs Meta Ads
        </h3>
        <p className="text-xs text-[#4B5D51] mt-0.5 mb-4">
          Custo por venda exclui campanhas de alcance local com atribuição ainda pendente ("—").
        </p>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E9E2" vertical={false} />
              <XAxis dataKey="metric" tick={{ fontSize: 12, fill: '#4B5D51' }} axisLine={{ stroke: '#CBD5CC' }} tickLine={false} />
              <YAxis tickFormatter={(v) => `R$ ${v}`} tick={{ fontSize: 12, fill: '#4B5D51' }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(val) => [formatBRL(Number(val)), '']}
                contentStyle={{ borderRadius: 6, border: '1px solid #D5DDD5', fontSize: 12 }}
              />
              <Bar dataKey="Google" name="Google Ads" fill="#37691A" radius={[3, 3, 0, 0]} />
              <Bar dataKey="Meta" name="Meta Ads" fill="#FF980E" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Tabela por campanha */}
      <section className="bg-white border border-[#D5DDD5] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#D5DDD5] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-lg text-[#114525]">
              Campanhas ativas ({filtered.length})
            </h3>
            <p className="text-xs text-[#4B5D51]">
              Subtotais calculados pela soma dos numeradores ÷ soma dos denominadores em cada plataforma.
            </p>
          </div>
          <div className="inline-flex items-center p-0.5 bg-[#EAEFEA] rounded border border-[#D5DDD5] shrink-0">
            {(
              [
                ['todos', 'Todas'],
                ['google', 'Google Ads'],
                ['meta', 'Meta Ads'],
              ] as Array<['todos' | MediaChannel, string]>
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setChannelFilter(k)}
                className={`px-3 py-1 text-xs font-bold rounded transition-colors whitespace-nowrap ${
                  channelFilter === k
                    ? 'bg-[#114525] text-white'
                    : 'text-[#3E5043] hover:text-[#114525]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto fc-scroll">
          <table className="w-full text-xs border-collapse min-w-[780px]">
            <thead className="bg-[#EAEFEA] border-b border-[#CBD5CC] text-[#114525]">
              <tr>
                <th scope="col" className="text-left font-bold px-4 py-2.5">Plataforma</th>
                <th scope="col" className="text-left font-bold px-3 py-2.5">Campanha</th>
                <th scope="col" className="text-left font-bold px-3 py-2.5">Praça</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">Investimento</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">Leads qual.</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">CPL</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">Vendas</th>
                <th scope="col" className="text-right font-bold px-4 py-2.5">Custo / venda</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6ECE6]">
              {filtered.map((c) => {
                const cpl = safeRatio(c.investimento, c.leadsQualificados);
                const cpv = safeRatio(c.investimento, c.vendasFechadas);

                return (
                  <tr key={c.id} className="hover:bg-[#F8FAF8] h-[40px]">
                    <td className="px-4 py-2 font-bold whitespace-nowrap text-[#114525]">
                      {c.channel === 'google' ? 'Google Ads' : 'Meta Ads'}
                    </td>
                    <td className="px-3 py-2 font-bold text-[#142419] whitespace-nowrap">
                      {c.campaignName}
                    </td>
                    <td className="px-3 py-2 text-[#4B5D51] whitespace-nowrap">{c.region}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatBRL(c.investimento)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatInt(c.leadsQualificados)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-[#37691A] font-bold">{formatBRL(cpl)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatInt(c.vendasFechadas)}</td>
                    <td className="px-4 py-2 text-right tabular-nums font-bold text-[#114525]">{formatBRL(cpv)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-[#EAEFEA] border-t-2 border-[#114525] text-[#114525] font-bold">
              <tr>
                <td colSpan={3} className="px-4 py-2.5">Consolidado do filtro ({filtered.length} campanhas)</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatBRL(filteredSum.inv)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatInt(filteredSum.leads)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatBRL(filteredSum.cpl)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatInt(filteredSum.vendas)}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{formatBRL(filteredSum.cpv)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
