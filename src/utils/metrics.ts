import type {
  AlertSeverity,
  ConsolidatedTotals,
  SemaforoStatus,
  UnitAlert,
  UnitRecord,
} from '@/src/types/portal';
import { formatBRL, formatPercent, isValidNumber } from '@/src/utils/format';

/**
 * Calcula razão consolidada somando numeradores e denominadores apenas nos
 * registros onde AMBOS estão presentes (não nulos).
 * Nunca faz média simples de percentuais.
 */
export function calcPairedRatio<T>(
  items: T[],
  getNumerator: (item: T) => number | null | undefined,
  getDenominator: (item: T) => number | null | undefined,
): { ratio: number | null; numeratorSum: number | null; denominatorSum: number | null; pairCount: number } {
  let numSum = 0;
  let denSum = 0;
  let pairCount = 0;

  for (const item of items) {
    const n = getNumerator(item);
    const d = getDenominator(item);
    if (isValidNumber(n) && isValidNumber(d)) {
      numSum += n;
      denSum += d;
      pairCount += 1;
    }
  }

  if (pairCount === 0 || denSum === 0) {
    return {
      ratio: null,
      numeratorSum: pairCount > 0 ? numSum : null,
      denominatorSum: pairCount > 0 ? denSum : null,
      pairCount,
    };
  }

  return {
    ratio: numSum / denSum,
    numeratorSum: numSum,
    denominatorSum: denSum,
    pairCount,
  };
}

export function safeRatio(
  numerator: number | null | undefined,
  denominator: number | null | undefined,
): number | null {
  if (!isValidNumber(numerator) || !isValidNumber(denominator) || denominator === 0) {
    return null;
  }
  return numerator / denominator;
}

export function sumAvailable<T>(
  items: T[],
  getter: (item: T) => number | null | undefined,
): { sum: number | null; count: number } {
  let sum = 0;
  let count = 0;
  for (const item of items) {
    const v = getter(item);
    if (isValidNumber(v)) {
      sum += v;
      count += 1;
    }
  }
  return { sum: count > 0 ? sum : null, count };
}

/**
 * Semáforo do forecast:
 *   Verde: >= 80%
 *   Laranja: >= 60% e < 80%
 *   Vermelho: < 60%
 * IMPORTANTE: Regra de negócio — aplica-se exclusivamente às unidades próprias.
 */
export function getSemaforoForecast(pct: number | null): SemaforoStatus | null {
  if (!isValidNumber(pct)) return null;
  if (pct >= 0.8) return 'verde';
  if (pct >= 0.6) return 'laranja';
  return 'vermelho';
}

export function getSemaforoLabel(status: SemaforoStatus): string {
  switch (status) {
    case 'verde':
      return 'No ritmo';
    case 'laranja':
      return 'Atenção';
    case 'vermelho':
      return 'Crítico';
  }
}

export function getSemaforoDescription(status: SemaforoStatus): string {
  switch (status) {
    case 'verde':
      return 'No ritmo (≥ 80%)';
    case 'laranja':
      return 'Atenção (60% a 79,9%)';
    case 'vermelho':
      return 'Crítico (< 60%)';
  }
}

export function consolidateUnits(units: UnitRecord[]): ConsolidatedTotals {
  const metaAcc = sumAvailable(units, (u) => u.metaMensal);
  const fatAcc = sumAvailable(units, (u) => u.faturamentoRealizado);
  const forAcc = sumAvailable(units, (u) => u.forecastFechamento);

  const leadsAcc = sumAvailable(units, (u) => u.leadsQualificados);
  const agAcc = sumAvailable(units, (u) => u.agendados);
  const compAcc = sumAvailable(units, (u) => u.compareceram);
  const fechAcc = sumAvailable(units, (u) => u.fecharamTratamento);

  const pctRealizado = calcPairedRatio(
    units,
    (u) => u.faturamentoRealizado,
    (u) => u.metaMensal,
  ).ratio;

  const pctForecast = calcPairedRatio(
    units,
    (u) => u.forecastFechamento,
    (u) => u.metaMensal,
  ).ratio;

  const taxaAgendamento = calcPairedRatio(
    units,
    (u) => u.agendados,
    (u) => u.leadsQualificados,
  ).ratio;

  const taxaComparecimento = calcPairedRatio(
    units,
    (u) => u.compareceram,
    (u) => u.agendados,
  ).ratio;

  const taxaConversaoAvaliacao = calcPairedRatio(
    units,
    (u) => u.fecharamTratamento,
    (u) => u.compareceram,
  ).ratio;

  const taxaPontaAPonta = calcPairedRatio(
    units,
    (u) => u.fecharamTratamento,
    (u) => u.leadsQualificados,
  ).ratio;

  const ticketMedioParticular = calcPairedRatio(
    units,
    (u) => u.receitaParticularFechada,
    (u) => u.fecharamTratamento,
  ).ratio;

  const vacReal = calcPairedRatio(
    units,
    (u) => u.horasLivresRealizado,
    (u) => u.horasDisponiveisMes,
  );

  const vacProx = calcPairedRatio(
    units,
    (u) => u.horasLivresProx15,
    (u) => u.horasDisponiveisProx15,
  );

  return {
    unitCount: units.length,
    meta: metaAcc.sum,
    metaBaseCount: metaAcc.count,
    faturamento: fatAcc.sum,
    faturamentoBaseCount: fatAcc.count,
    forecast: forAcc.sum,
    forecastBaseCount: forAcc.count,
    pctRealizado,
    pctForecast,
    leads: leadsAcc.sum,
    agendados: agAcc.sum,
    compareceram: compAcc.sum,
    fecharam: fechAcc.sum,
    taxaAgendamento,
    taxaComparecimento,
    taxaConversaoAvaliacao,
    taxaPontaAPonta,
    ticketMedioParticular,
    horasDispRealizado: vacReal.denominatorSum,
    horasLivresRealizado: vacReal.numeratorSum,
    vacanciaRealizado: vacReal.ratio,
    horasDispProx15: vacProx.denominatorSum,
    horasLivresProx15: vacProx.numeratorSum,
    vacanciaProx15: vacProx.ratio,
  };
}

export function sortUnitsAlphabetically(units: UnitRecord[]): UnitRecord[] {
  return [...units].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

const SEVERITY_ORDER: Record<AlertSeverity, number> = {
  critico: 0,
  alto: 1,
  atencao: 2,
  dados: 3,
};

/**
 * Gera alertas operacionais reais a partir dos números de cada unidade,
 * ordenados por gravidade (crítico -> alto -> atenção -> pendência de dados).
 * Lembrete: alerta de semáforo de forecast (<60% / 60-79%) só é gerado para unidades próprias.
 */
export function buildUnitAlerts(units: UnitRecord[]): UnitAlert[] {
  const alerts: UnitAlert[] = [];

  for (const unit of units) {
    const pctForecast = safeRatio(unit.forecastFechamento, unit.metaMensal);
    const convAval = safeRatio(unit.fecharamTratamento, unit.compareceram);
    const vacancia = safeRatio(unit.horasLivresRealizado, unit.horasDisponiveisMes);

    if (unit.type === 'propria' && isValidNumber(pctForecast)) {
      if (pctForecast < 0.6) {
        alerts.push({
          id: `${unit.id}-forecast-crit`,
          unitId: unit.id,
          unitName: unit.name,
          unitType: unit.type,
          severity: 'critico',
          category: 'Forecast crítico',
          detail: `Unidade própria projetada abaixo de 60% da meta mensal (${formatBRL(unit.forecastFechamento)} de ${formatBRL(unit.metaMensal)}).`,
          metricValue: formatPercent(pctForecast),
        });
      } else if (pctForecast < 0.8) {
        alerts.push({
          id: `${unit.id}-forecast-at`,
          unitId: unit.id,
          unitName: unit.name,
          unitType: unit.type,
          severity: 'atencao',
          category: 'Forecast em atenção',
          detail: `Projeção entre 60% e 79,9% da meta (${formatBRL(unit.forecastFechamento)} de ${formatBRL(unit.metaMensal)}).`,
          metricValue: formatPercent(pctForecast),
        });
      }
    }

    if (unit.fecharamTratamento === 0 && isValidNumber(unit.compareceram) && unit.compareceram > 0) {
      alerts.push({
        id: `${unit.id}-zero-fech`,
        unitId: unit.id,
        unitName: unit.name,
        unitType: unit.type,
        severity: 'critico',
        category: 'Zero fechamentos verificados',
        detail: `${unit.compareceram} avaliações compareceram até o corte, porém nenhum tratamento particular foi fechado.`,
        metricValue: '0 fecham.',
      });
    } else if (isValidNumber(convAval) && convAval < 0.45 && (unit.compareceram ?? 0) >= 5) {
      alerts.push({
        id: `${unit.id}-conv-baixa`,
        unitId: unit.id,
        unitName: unit.name,
        unitType: unit.type,
        severity: 'alto',
        category: 'Conversão de avaliação baixa',
        detail: `Apenas ${unit.fecharamTratamento} de ${unit.compareceram} avaliações fecharam tratamento (base: compareceram).`,
        metricValue: formatPercent(convAval),
      });
    }

    if (isValidNumber(vacancia) && vacancia >= 0.72) {
      alerts.push({
        id: `${unit.id}-vac-alta`,
        unitId: unit.id,
        unitName: unit.name,
        unitType: unit.type,
        severity: 'alto',
        category: 'Vacância de agenda elevada',
        detail: `${unit.horasLivresRealizado} h livres de ${unit.horasDisponiveisMes} h disponíveis no realizado do mês.`,
        metricValue: formatPercent(vacancia),
      });
    }

    if (
      unit.integracaoBitrix === 'pendente' ||
      unit.faturamentoRealizado === null ||
      unit.metaMensal === null
    ) {
      const missingFields: string[] = [];
      if (unit.metaMensal === null) missingFields.push('meta');
      if (unit.faturamentoRealizado === null) missingFields.push('faturamento');
      if (unit.leadsQualificados === null) missingFields.push('leads Bitrix24');
      if (unit.horasLivresRealizado === null) missingFields.push('vacância');
      alerts.push({
        id: `${unit.id}-dados-pend`,
        unitId: unit.id,
        unitName: unit.name,
        unitType: unit.type,
        severity: 'dados',
        category: 'Dados pendentes ("—")',
        detail: `Integração pendente para: ${missingFields.length ? missingFields.join(', ') : 'planilha mensal'}. Não contabilizado como zero.`,
        metricValue: '—',
      });
    }
  }

  return alerts.sort((a, b) => {
    const sevDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (sevDiff !== 0) return sevDiff;
    return a.unitName.localeCompare(b.unitName, 'pt-BR');
  });
}

export function getSeverityLabel(severity: AlertSeverity): string {
  switch (severity) {
    case 'critico':
      return 'Crítico';
    case 'alto':
      return 'Alto';
    case 'atencao':
      return 'Atenção';
    case 'dados':
      return 'Pendência';
  }
}
