import { Lock } from 'lucide-react';
import type {
  AttendantRecord,
  PortalPeriodMeta,
  PortalRole,
  UnitRecord,
} from '@/src/types/portal';
import {
  formatBRL,
  formatMinutes,
  formatPercent,
  MISSING_LABEL,
} from '@/src/utils/format';
import { safeRatio, sortUnitsAlphabetically } from '@/src/utils/metrics';
import { SemaforoTag } from '@/src/components/SemaforoTag';

interface AwardsViewProps {
  role: PortalRole;
  units: UnitRecord[];
  attendants: AttendantRecord[];
  periodMeta: PortalPeriodMeta;
}

function calcUnitBonus(pctForecast: number | null, convAval: number | null, faturamento: number | null): {
  faixa: string;
  bonus: number | null;
} {
  if (pctForecast === null || faturamento === null) {
    return { faixa: 'Pendente ("—")', bonus: null };
  }
  if (pctForecast >= 1.0 && (convAval ?? 0) >= 0.62) {
    return { faixa: 'Ouro (≥100% + conv. ≥62%)', bonus: Math.round(faturamento * 0.03) };
  }
  if (pctForecast >= 0.9) {
    return { faixa: 'Prata (90% a 99,9%)', bonus: Math.round(faturamento * 0.02) };
  }
  if (pctForecast >= 0.8) {
    return { faixa: 'Bronze (80% a 89,9%)', bonus: Math.round(faturamento * 0.012) };
  }
  return { faixa: 'Não elegível (<80%)', bonus: 0 };
}

function calcAttendantBonus(taxaAg: number | null, respMin: number | null): {
  faixa: string;
  bonus: number;
} {
  if (taxaAg === null) return { faixa: 'Pendente', bonus: 0 };
  if (taxaAg >= 0.72 && (respMin ?? 99) <= 8) return { faixa: 'Faixa 1 (Top SLA)', bonus: 900 };
  if (taxaAg >= 0.68 && (respMin ?? 99) <= 12) return { faixa: 'Faixa 2 (Meta batida)', bonus: 550 };
  if (taxaAg >= 0.64) return { faixa: 'Faixa 3 (Base)', bonus: 250 };
  return { faixa: 'Abaixo do corte', bonus: 0 };
}

export function AwardsView({
  role,
  units,
  attendants,
  periodMeta,
}: AwardsViewProps) {
  if (role !== 'admin' && role !== 'gestor') {
    return (
      <div className="bg-white border border-[#D5DDD5] rounded-lg p-10 text-center space-y-2">
        <Lock className="w-8 h-8 text-[#991B1B] mx-auto" aria-hidden="true" />
        <h2 className="font-display font-bold text-xl text-[#114525]">
          Acesso restrito
        </h2>
        <p className="text-sm text-[#4B5D51] max-w-md mx-auto">
          A aba de Premiação é visível exclusivamente para os perfis Administrador e Gestores.
        </p>
      </div>
    );
  }

  const proprias = sortUnitsAlphabetically(units.filter((u) => u.type === 'propria'));
  const unitRows = proprias.map((u) => {
    const pctFor = safeRatio(u.forecastFechamento, u.metaMensal);
    const conv = safeRatio(u.fecharamTratamento, u.compareceram);
    const calc = calcUnitBonus(pctFor, conv, u.faturamentoRealizado);
    return { unit: u, pctFor, conv, ...calc };
  });

  const attRows = attendants.map((a) => {
    const taxaAg = safeRatio(a.agendados, a.leadsAtendidos);
    const calc = calcAttendantBonus(taxaAg, a.tempoRespostaMin);
    return { att: a, taxaAg, ...calc };
  });

  const totalPoolUnits = unitRows.reduce((acc, r) => acc + (r.bonus ?? 0), 0);
  const totalPoolAtt = attRows.reduce((acc, r) => acc + r.bonus, 0);
  const eligibleUnitsCount = unitRows.filter((r) => (r.bonus ?? 0) > 0).length;
  const eligibleAttCount = attRows.filter((r) => r.bonus > 0).length;

  return (
    <div className="space-y-6">
      <div className="bg-[#114525] text-white rounded-lg p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs text-[#FF980E] font-bold">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Aba restrita — visível apenas para Administrador e Gestores</span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl mt-1 leading-tight">
            Projeção de premiação mensal
          </h2>
          <p className="text-xs text-white/75 mt-1">
            Apuração preliminar com base nos resultados acumulados até {periodMeta.dataCorte}. Valores finais sujeitos à auditoria de fechamento.
          </p>
        </div>

        <div className="bg-[#0C331B] border border-white/15 rounded-lg px-5 py-3 text-right shrink-0">
          <div className="text-xs text-white/75">Projeção total do mês</div>
          <div className="font-display font-bold text-3xl text-[#FF980E] tabular-nums leading-tight">
            {formatBRL(totalPoolUnits + totalPoolAtt)}
          </div>
          <div className="text-[11px] text-white/70 tabular-nums">
            Unid. próprias + Central
          </div>
        </div>
      </div>

      {/* Resumo das bolsas */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#D5DDD5] rounded-lg p-4">
          <div className="text-xs text-[#4B5D51]">Bolsa — Unidades próprias</div>
          <div className="font-display font-bold text-2xl text-[#114525] tabular-nums mt-1">
            {formatBRL(totalPoolUnits)}
          </div>
          <div className="text-[11px] text-[#6B7E70] mt-0.5">
            {eligibleUnitsCount} de {proprias.length} elegíveis hoje
          </div>
        </div>
        <div className="bg-white border border-[#D5DDD5] rounded-lg p-4">
          <div className="text-xs text-[#4B5D51]">Bolsa — Central de atendimento</div>
          <div className="font-display font-bold text-2xl text-[#114525] tabular-nums mt-1">
            {formatBRL(totalPoolAtt)}
          </div>
          <div className="text-[11px] text-[#6B7E70] mt-0.5">
            {eligibleAttCount} de {attendants.length} elegíveis hoje
          </div>
        </div>
        <div className="bg-white border border-[#D5DDD5] rounded-lg p-4 sm:col-span-2">
          <div className="text-xs font-bold text-[#114525]">Critérios vigentes ({periodMeta.referenciaMes})</div>
          <ul className="mt-1.5 text-xs text-[#4B5D51] space-y-1">
            <li>Unidades próprias: Ouro ≥100% forecast e conv. ≥62% (3,0%) · Prata 90–99,9% (2,0%) · Bronze 80–89,9% (1,2%).</li>
            <li>Central: Faixa 1 ≥72% ag. e resposta ≤8 min (R$ 900) · Faixa 2 ≥68% e ≤12 min (R$ 550) · Faixa 3 ≥64% (R$ 250).</li>
          </ul>
        </div>
      </section>

      {/* Tabela unidades próprias */}
      <section className="bg-white border border-[#D5DDD5] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 bg-[#114525] text-white flex items-baseline justify-between">
          <h3 className="font-display font-bold text-base sm:text-lg">
            Elegibilidade — Unidades próprias
          </h3>
          <span className="text-xs text-white/75">Base: faturamento realizado até {periodMeta.dataCorte}</span>
        </div>
        <div className="overflow-x-auto fc-scroll">
          <table className="w-full text-xs border-collapse min-w-[680px]">
            <thead className="bg-[#EAEFEA] border-b border-[#CBD5CC] text-[#114525]">
              <tr>
                <th scope="col" className="text-left font-bold px-4 py-2.5">Unidade própria</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">Realizado</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">% Forecast</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">Conv. Aval.</th>
                <th scope="col" className="text-left font-bold px-3 py-2.5">Faixa atingida</th>
                <th scope="col" className="text-right font-bold px-4 py-2.5">Premiação est.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6ECE6]">
              {unitRows.map(({ unit, pctFor, conv, faixa, bonus }) => (
                <tr key={unit.id} className="hover:bg-[#F8FAF8] h-[40px]">
                  <td className="px-4 py-2 font-bold text-[#142419] whitespace-nowrap">{unit.name}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatBRL(unit.faturamentoRealizado)}</td>
                  <td className="px-3 py-2 text-right"><SemaforoTag pctForecast={pctFor} compact /></td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatPercent(conv)}</td>
                  <td className="px-3 py-2 text-[#4B5D51] whitespace-nowrap">{faixa}</td>
                  <td className={`px-4 py-2 text-right tabular-nums font-bold ${bonus && bonus > 0 ? 'text-[#37691A]' : 'text-[#4B5D51]'}`}>
                    {bonus === null ? MISSING_LABEL : formatBRL(bonus)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-[#EAEFEA] border-t-2 border-[#114525] font-bold text-[#114525]">
              <tr>
                <td colSpan={5} className="px-4 py-2.5">Total estimado — Unidades próprias</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{formatBRL(totalPoolUnits)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Tabela central */}
      <section className="bg-white border border-[#D5DDD5] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 bg-[#114525] text-white">
          <h3 className="font-display font-bold text-base sm:text-lg">
            Elegibilidade — Central de atendimento
          </h3>
        </div>
        <div className="overflow-x-auto fc-scroll">
          <table className="w-full text-xs border-collapse min-w-[600px]">
            <thead className="bg-[#EAEFEA] border-b border-[#CBD5CC] text-[#114525]">
              <tr>
                <th scope="col" className="text-left font-bold px-4 py-2.5">Atendente</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">Tx. Agendamento</th>
                <th scope="col" className="text-right font-bold px-3 py-2.5">1ª Resposta</th>
                <th scope="col" className="text-left font-bold px-3 py-2.5">Faixa</th>
                <th scope="col" className="text-right font-bold px-4 py-2.5">Premiação est.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6ECE6]">
              {attRows.map(({ att, taxaAg, faixa, bonus }) => (
                <tr key={att.id} className="hover:bg-[#F8FAF8] h-[40px]">
                  <td className="px-4 py-2 font-bold text-[#142419] whitespace-nowrap">{att.label}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatPercent(taxaAg)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMinutes(att.tempoRespostaMin)}</td>
                  <td className="px-3 py-2 text-[#4B5D51] whitespace-nowrap">{faixa}</td>
                  <td className={`px-4 py-2 text-right tabular-nums font-bold ${bonus > 0 ? 'text-[#37691A]' : 'text-[#4B5D51]'}`}>
                    {formatBRL(bonus)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-[#EAEFEA] border-t-2 border-[#114525] font-bold text-[#114525]">
              <tr>
                <td colSpan={4} className="px-4 py-2.5">Total estimado — Central de atendimento</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{formatBRL(totalPoolAtt)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
