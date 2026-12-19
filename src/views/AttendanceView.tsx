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
  AttendantRecord,
  PortalPeriodMeta,
  PortalRole,
} from '@/src/types/portal';
import {
  formatInt,
  formatMinutes,
  formatPercent,
  MISSING_LABEL,
} from '@/src/utils/format';
import { calcPairedRatio, safeRatio, sumAvailable } from '@/src/utils/metrics';
import { ConversionFunnel } from '@/src/components/ConversionFunnel';

interface AttendanceViewProps {
  role: PortalRole;
  /**
   * Em perfil 'atendimento', recebe EXCLUSIVAMENTE o registro do operador logado.
   * Nunca expõe números de outros atendentes.
   */
  attendants: AttendantRecord[];
  periodMeta: PortalPeriodMeta;
}

export function AttendanceView({
  role,
  attendants,
  periodMeta,
}: AttendanceViewProps) {
  const isIndividual = role === 'atendimento';

  if (isIndividual) {
    const me = attendants[0];
    if (!me) {
      return (
        <div className="bg-white border border-[#D5DDD5] rounded-lg p-8 text-center text-sm text-[#4B5D51]">
          Nenhum operador vinculado a este perfil de atendimento.
        </div>
      );
    }

    const taxaAg = safeRatio(me.agendados, me.leadsAtendidos);
    const convAval = safeRatio(me.fecharamTratamento, me.compareceram);
    const taxaNoShow = safeRatio(
      me.taxaNoShowBase.faltaram,
      me.taxaNoShowBase.agendados,
    );

    return (
      <div className="space-y-6">
        <div className="bg-[#114525] text-white rounded-lg p-5">
          <div className="text-xs text-white/75">
            Visão individual exclusiva · {me.hub} · Turno: {me.shift} · Corte {periodMeta.dataCorte}
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl mt-0.5 leading-tight">
            {me.label}
          </h2>
          <p className="text-xs text-white/75 mt-1">
            Indicadores individuais consolidados da central. Nenhum dado de outros atendentes ou de clientes é exibido.
          </p>
        </div>

        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Meus indicadores">
          <div className="bg-white border border-[#D5DDD5] rounded-lg p-4">
            <div className="text-xs text-[#4B5D51]">Leads atendidos</div>
            <div className="font-display font-bold text-3xl text-[#114525] tabular-nums mt-1 leading-none">
              {formatInt(me.leadsAtendidos)}
            </div>
            <div className="text-[11px] text-[#6B7E70] mt-1">Acumulado até {periodMeta.dataCorte}</div>
          </div>
          <div className="bg-white border border-[#D5DDD5] rounded-lg p-4">
            <div className="text-xs text-[#4B5D51]">Tempo 1ª resposta</div>
            <div className="font-display font-bold text-3xl text-[#114525] tabular-nums mt-1 leading-none">
              {formatMinutes(me.tempoRespostaMin)}
            </div>
            <div className="text-[11px] text-[#6B7E70] mt-1">Meta interna: até 10,0 min</div>
          </div>
          <div className="bg-white border border-[#D5DDD5] rounded-lg p-4">
            <div className="text-xs text-[#4B5D51]">Taxa de agendamento</div>
            <div className="font-display font-bold text-3xl text-[#37691A] tabular-nums mt-1 leading-none">
              {formatPercent(taxaAg)}
            </div>
            <div className="text-[11px] text-[#6B7E70] mt-1">Base: leads atendidos</div>
          </div>
          <div className="bg-white border border-[#D5DDD5] rounded-lg p-4">
            <div className="text-xs text-[#4B5D51]">No-show (faltas)</div>
            <div className="font-display font-bold text-3xl text-[#A35700] tabular-nums mt-1 leading-none">
              {formatPercent(taxaNoShow)}
            </div>
            <div className="text-[11px] text-[#6B7E70] mt-1">Base: agendados</div>
          </div>
        </section>

        <ConversionFunnel
          title="Meu funil individual do mês"
          subtitle={`Conversão de avaliação: ${formatPercent(convAval)} (fecharam ÷ compareceram).`}
          leads={me.leadsAtendidos}
          agendados={me.agendados}
          compareceram={me.compareceram}
          fecharam={me.fecharamTratamento}
        />

        <section className="bg-white border border-[#D5DDD5] rounded-lg p-5">
          <h3 className="font-display font-bold text-lg text-[#114525]">
            Evolução dos últimos 7 dias
          </h3>
          <p className="text-xs text-[#4B5D51] mt-0.5 mb-4">
            Leads atendidos versus avaliações agendadas por dia (datas DD/MM).
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={me.evolucaoDiaria} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E9E2" vertical={false} />
                <XAxis dataKey="data" tick={{ fontSize: 12, fill: '#4B5D51' }} axisLine={{ stroke: '#CBD5CC' }} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#4B5D51' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 6,
                    border: '1px solid #D5DDD5',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="leads" name="Leads atendidos" fill="#114525" radius={[3, 3, 0, 0]} />
                <Bar dataKey="agendados" name="Agendados" fill="#FF980E" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    );
  }

  // Visão da gestão / administração (time completo)
  const totalLeads = sumAvailable(attendants, (a) => a.leadsAtendidos).sum;
  const totalAgendados = sumAvailable(attendants, (a) => a.agendados).sum;
  const totalComp = sumAvailable(attendants, (a) => a.compareceram).sum;
  const totalFech = sumAvailable(attendants, (a) => a.fecharamTratamento).sum;

  const taxaAgConsolidada = calcPairedRatio(
    attendants,
    (a) => a.agendados,
    (a) => a.leadsAtendidos,
  ).ratio;
  const taxaCompConsolidada = calcPairedRatio(
    attendants,
    (a) => a.compareceram,
    (a) => a.agendados,
  ).ratio;
  const convAvalConsolidada = calcPairedRatio(
    attendants,
    (a) => a.fecharamTratamento,
    (a) => a.compareceram,
  ).ratio;
  const noShowConsolidado = calcPairedRatio(
    attendants,
    (a) => a.taxaNoShowBase.faltaram,
    (a) => a.taxaNoShowBase.agendados,
  ).ratio;

  // Tempo de resposta ponderado pelos leads atendidos dos operadores com tempo apurado
  const respPonderada = calcPairedRatio(
    attendants,
    (a) =>
      a.tempoRespostaMin !== null && a.leadsAtendidos !== null
        ? a.tempoRespostaMin * a.leadsAtendidos
        : null,
    (a) => (a.tempoRespostaMin !== null ? a.leadsAtendidos : null),
  ).ratio;

  const chartData = attendants.map((a) => ({
    name: a.label.split(' · ')[0],
    agendamentoPct: Number(((safeRatio(a.agendados, a.leadsAtendidos) ?? 0) * 100).toFixed(1)),
    conversaoPct: Number(((safeRatio(a.fecharamTratamento, a.compareceram) ?? 0) * 100).toFixed(1)),
  }));

  return (
    <div className="space-y-6">
      {/* KPIs do time */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Resumo do atendimento">
        <div className="bg-[#114525] text-white rounded-lg p-5">
          <div className="text-xs text-white/75">Leads atendidos (Central)</div>
          <div className="font-display font-bold text-3xl tabular-nums mt-1.5 leading-none">
            {formatInt(totalLeads)}
          </div>
          <div className="text-[11px] text-white/70 mt-1">
            {attendants.length} operadores ativos · corte {periodMeta.dataCorte}
          </div>
        </div>
        <div className="bg-white border border-[#D5DDD5] rounded-lg p-5">
          <div className="text-xs text-[#4B5D51]">Tempo médio 1ª resposta</div>
          <div className="font-display font-bold text-3xl text-[#114525] tabular-nums mt-1.5 leading-none">
            {formatMinutes(respPonderada)}
          </div>
          <div className="text-[11px] text-[#6B7E70] mt-1">
            Ponderado por leads (exclui "—")
          </div>
        </div>
        <div className="bg-white border border-[#D5DDD5] rounded-lg p-5">
          <div className="text-xs text-[#4B5D51]">Taxa de agendamento</div>
          <div className="font-display font-bold text-3xl text-[#37691A] tabular-nums mt-1.5 leading-none">
            {formatPercent(taxaAgConsolidada)}
          </div>
          <div className="text-[11px] text-[#6B7E70] mt-1">
            Agendados ÷ leads ({formatInt(totalAgendados)} ÷ {formatInt(totalLeads)})
          </div>
        </div>
        <div className="bg-white border border-[#D5DDD5] rounded-lg p-5">
          <div className="text-xs text-[#4B5D51]">Conversão de avaliação</div>
          <div className="font-display font-bold text-3xl text-[#A35700] tabular-nums mt-1.5 leading-none">
            {formatPercent(convAvalConsolidada)}
          </div>
          <div className="text-[11px] text-[#6B7E70] mt-1">
            Fecharam ÷ compareceram ({formatInt(totalFech)} ÷ {formatInt(totalComp)})
          </div>
        </div>
      </section>

      {/* Gráfico comparativo */}
      <section className="bg-white border border-[#D5DDD5] rounded-lg p-5">
        <h2 className="font-display font-bold text-lg text-[#114525]">
          Taxas de agendamento e conversão por atendente (%)
        </h2>
        <p className="text-xs text-[#4B5D51] mt-0.5 mb-4">
          Agendamento tem base em leads atendidos; conversão tem base em avaliações que compareceram.
        </p>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E9E2" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#4B5D51' }} axisLine={{ stroke: '#CBD5CC' }} tickLine={false} />
              <YAxis unit="%" tick={{ fontSize: 12, fill: '#4B5D51' }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(val) => [`${String(val).replace('.', ',')}%`, '']}
                contentStyle={{ borderRadius: 6, border: '1px solid #D5DDD5', fontSize: 12 }}
              />
              <Bar dataKey="agendamentoPct" name="Agendamento (÷ leads)" fill="#37691A" radius={[3, 3, 0, 0]} />
              <Bar dataKey="conversaoPct" name="Conv. avaliação (÷ comp.)" fill="#FF980E" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Tabela densa por atendente */}
      <section className="bg-white border border-[#D5DDD5] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 bg-[#114525] text-white flex items-baseline justify-between">
          <h2 className="font-display font-bold text-base sm:text-lg">
            Monitoria detalhada do time de atendimento
          </h2>
          <span className="text-xs text-white/75">Sem dados pessoais de clientes</span>
        </div>

        <div className="overflow-x-auto fc-scroll">
          <table className="w-full text-xs border-collapse min-w-[760px]">
            <thead className="bg-[#EAEFEA] border-b border-[#CBD5CC] text-[#114525]">
              <tr>
                <th scope="col" className="text-left font-bold px-4 py-2.5">Atendente (Central)</th>
                <th scope="col" className="text-left font-bold px-3 py-2.5">Turno</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">Leads</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">Agend.</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5" title="Agendados ÷ Leads">Tx. Agend.</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">Comparec.</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5" title="Faltaram ÷ Agendados">No-show</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">Fecharam</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5" title="Fecharam ÷ Compareceram">Conv. Aval.</th>
                <th scope="col" className="text-right font-bold px-4 py-2.5">1ª Resposta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6ECE6]">
              {attendants.map((a) => {
                const txAg = safeRatio(a.agendados, a.leadsAtendidos);
                const noShow = safeRatio(a.taxaNoShowBase.faltaram, a.taxaNoShowBase.agendados);
                const conv = safeRatio(a.fecharamTratamento, a.compareceram);
                const slowResp = a.tempoRespostaMin !== null && a.tempoRespostaMin > 15;

                return (
                  <tr key={a.id} className="hover:bg-[#F8FAF8] h-[40px]">
                    <td className="px-4 py-2 font-bold text-[#142419] whitespace-nowrap">{a.label}</td>
                    <td className="px-3 py-2 text-[#4B5D51] whitespace-nowrap">{a.shift}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatInt(a.leadsAtendidos)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatInt(a.agendados)}</td>
                    <td className="px-3 py-2 text-right tabular-nums font-bold text-[#114525]">{formatPercent(txAg)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatInt(a.compareceram)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-[#4B5D51]">{formatPercent(noShow)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatInt(a.fecharamTratamento)}</td>
                    <td className="px-3 py-2 text-right tabular-nums font-bold text-[#37691A]">{formatPercent(conv)}</td>
                    <td className={`px-4 py-2 text-right tabular-nums whitespace-nowrap font-bold ${slowResp ? 'text-[#991B1B]' : 'text-[#142419]'}`}>
                      {a.tempoRespostaMin !== null ? formatMinutes(a.tempoRespostaMin) : MISSING_LABEL}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-[#EAEFEA] border-t-2 border-[#114525] text-[#114525] font-bold">
              <tr>
                <td className="px-4 py-2.5" colSpan={2}>Consolidado do time (soma numerador ÷ denominador)</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatInt(totalLeads)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatInt(totalAgendados)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatPercent(taxaAgConsolidada)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatInt(totalComp)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatPercent(noShowConsolidado)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatInt(totalFech)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatPercent(convAvalConsolidada)}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{formatMinutes(respPonderada)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="px-5 py-2.5 bg-[#F8FAF8] border-t border-[#E6ECE6] text-[11px] text-[#4B5D51]">
          Taxa de comparecimento consolidada: {formatPercent(taxaCompConsolidada)} (base: agendados). Operadores com tempo de resposta "—" estão em migração de fila no Bitrix24 e não entram no cálculo ponderado.
        </div>
      </section>
    </div>
  );
}
