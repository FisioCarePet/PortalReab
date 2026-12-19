import type {
  AttendantRecord,
  MediaCampaignRecord,
  PortalPeriodMeta,
  UnitRecord,
  UserAccessRecord,
  VacancyTimelinePoint,
} from '@/src/types/portal';

/**
 * Camada de dados desacoplada para futura integração com:
 *   - Bitrix24 CRM (leads qualificados, agendamentos, comparecimentos, fechamentos, tempo de resposta)
 *   - Planilhas operacionais (metas mensais, faturamento, disponibilidade/vacância de agenda, mídia paga)
 *
 * REGRAS:
 *   1. Exatamente 75 unidades iniciais: 14 próprias + 61 franquias.
 *   2. Faturamento mensal consolidado da rede entre R$ 1,0 e R$ 1,5 milhão.
 *   3. Ticket médio particular próximo de R$ 2.400.
 *   4. Conversão de avaliação em tratamento (fecharam ÷ compareceram) próxima de 62%.
 *   5. Vacância de agenda consolidada próxima de 53%.
 *   6. Nenhum dado pessoal de tutor ou paciente.
 */

export const PERIOD_META: PortalPeriodMeta = {
  referenciaMes: 'Dezembro / 2026',
  dataCorte: '23/12',
  diaAtual: 23,
  diasNoMes: 31,
  janelaRealizadoVacancia: '08/12 a 23/12',
  janelaProx15Vacancia: '24/12 a 07/01',
};

interface UnitSeed {
  name: string;
  cityState: string;
  region: UnitRecord['region'];
  type: UnitRecord['type'];
  metaMensal: number | null;
  fatBase: number | null; // Faturamento acumulado até 23/12
  forecastMult?: number; // Multiplicador sobre projeção linear (para variar semáforo)
  leads: number | null;
  agRatio: number;
  compRatio: number;
  convRatio: number; // fecharam / compareceram
  ticketMedio?: number;
  horasDisp: number | null;
  vacRatio: number | null;
  vacProx15Ratio?: number | null;
  integracao?: UnitRecord['integracaoBitrix'];
  dataAtualizacao?: string | null;
  forceZeroFechamentos?: boolean;
  obs?: string;
}

const PROPRIAS_SEEDS: UnitSeed[] = [
  { name: 'Alphaville', cityState: 'Barueri / SP', region: 'Grande SP', type: 'propria', metaMensal: 44000, fatBase: 31900, forecastMult: 1.01, leads: 68, agRatio: 0.72, compRatio: 0.78, convRatio: 0.65, ticketMedio: 2510, horasDisp: 260, vacRatio: 0.43, vacProx15Ratio: 0.47 },
  { name: 'Campinas — Cambuí', cityState: 'Campinas / SP', region: 'Interior SP', type: 'propria', metaMensal: 36000, fatBase: 24800, forecastMult: 0.99, leads: 56, agRatio: 0.69, compRatio: 0.76, convRatio: 0.64, ticketMedio: 2380, horasDisp: 220, vacRatio: 0.48, vacProx15Ratio: 0.51 },
  { name: 'Guarulhos', cityState: 'Guarulhos / SP', region: 'Grande SP', type: 'propria', metaMensal: 34000, fatBase: 14120, forecastMult: 0.97, leads: 48, agRatio: 0.58, compRatio: 0.67, convRatio: 0.43, ticketMedio: 2240, horasDisp: 210, vacRatio: 0.74, vacProx15Ratio: 0.77, obs: 'Queda de comparecimento nas manhãs de terça e quinta.' },
  { name: 'Itaim Bibi', cityState: 'São Paulo / SP', region: 'Grande SP', type: 'propria', metaMensal: 46000, fatBase: 34890, forecastMult: 1.02, leads: 72, agRatio: 0.74, compRatio: 0.8, convRatio: 0.67, ticketMedio: 2620, horasDisp: 280, vacRatio: 0.41, vacProx15Ratio: 0.44 },
  { name: 'Jardins', cityState: 'São Paulo / SP', region: 'Grande SP', type: 'propria', metaMensal: 46000, fatBase: 25450, forecastMult: 0.98, leads: 64, agRatio: 0.66, compRatio: 0.73, convRatio: 0.6, ticketMedio: 2560, horasDisp: 270, vacRatio: 0.51, vacProx15Ratio: 0.56 },
  { name: 'Moema', cityState: 'São Paulo / SP', region: 'Grande SP', type: 'propria', metaMensal: 44000, fatBase: 32920, forecastMult: 1.01, leads: 69, agRatio: 0.73, compRatio: 0.79, convRatio: 0.66, ticketMedio: 2490, horasDisp: 260, vacRatio: 0.42, vacProx15Ratio: 0.45 },
  { name: 'Morumbi', cityState: 'São Paulo / SP', region: 'Grande SP', type: 'propria', metaMensal: 38000, fatBase: 20160, forecastMult: 0.98, leads: 52, agRatio: 0.63, compRatio: 0.71, convRatio: 0.56, ticketMedio: 2420, horasDisp: 230, vacRatio: 0.57, vacProx15Ratio: 0.61 },
  { name: 'Perdizes', cityState: 'São Paulo / SP', region: 'Grande SP', type: 'propria', metaMensal: 34000, fatBase: 23140, forecastMult: 1.0, leads: 51, agRatio: 0.68, compRatio: 0.77, convRatio: 0.64, ticketMedio: 2410, horasDisp: 210, vacRatio: 0.47, vacProx15Ratio: 0.5 },
  { name: 'Pinheiros', cityState: 'São Paulo / SP', region: 'Grande SP', type: 'propria', metaMensal: 42000, fatBase: 30400, forecastMult: 1.01, leads: 66, agRatio: 0.71, compRatio: 0.78, convRatio: 0.66, ticketMedio: 2470, horasDisp: 250, vacRatio: 0.44, vacProx15Ratio: 0.48 },
  { name: 'Santo André', cityState: 'Santo André / SP', region: 'Grande SP', type: 'propria', metaMensal: 36000, fatBase: 19450, forecastMult: 0.98, leads: 54, agRatio: 0.65, compRatio: 0.72, convRatio: 0.57, ticketMedio: 2350, horasDisp: 215, vacRatio: 0.56, vacProx15Ratio: 0.6 },
  { name: 'Santos — Gonzaga', cityState: 'Santos / SP', region: 'Interior SP', type: 'propria', metaMensal: 32000, fatBase: 12180, forecastMult: 0.95, leads: 39, agRatio: 0.56, compRatio: 0.65, convRatio: 0.44, ticketMedio: 2280, horasDisp: 195, vacRatio: 0.73, vacProx15Ratio: 0.76, obs: 'Agenda vespertina com baixa ocupação após feriado.' },
  { name: 'São Bernardo do Campo', cityState: 'São Bernardo / SP', region: 'Grande SP', type: 'propria', metaMensal: 34000, fatBase: 22890, forecastMult: 1.01, leads: 52, agRatio: 0.7, compRatio: 0.77, convRatio: 0.63, ticketMedio: 2360, horasDisp: 205, vacRatio: 0.49, vacProx15Ratio: 0.52 },
  { name: 'Tatuapé', cityState: 'São Paulo / SP', region: 'Grande SP', type: 'propria', metaMensal: 38000, fatBase: 26900, forecastMult: 1.0, leads: 59, agRatio: 0.69, compRatio: 0.76, convRatio: 0.65, ticketMedio: 2390, horasDisp: 230, vacRatio: 0.46, vacProx15Ratio: 0.5 },
  { name: 'Vila Mariana', cityState: 'São Paulo / SP', region: 'Grande SP', type: 'propria', metaMensal: 42000, fatBase: 31410, forecastMult: 1.02, leads: 65, agRatio: 0.73, compRatio: 0.79, convRatio: 0.68, ticketMedio: 2460, horasDisp: 250, vacRatio: 0.41, vacProx15Ratio: 0.44 },
];

const FRANQUIAS_CATALOG: Array<[string, string, UnitRecord['region']]> = [
  ['Anápolis', 'Anápolis / GO', 'Centro-Oeste'],
  ['Aracaju', 'Aracaju / SE', 'Nordeste'],
  ['Araçatuba', 'Araçatuba / SP', 'Interior SP'],
  ['Araraquara', 'Araraquara / SP', 'Interior SP'],
  ['Balneário Camboriú', 'Balneário Camboriú / SC', 'Sul'],
  ['Bauru', 'Bauru / SP', 'Interior SP'],
  ['Belo Horizonte — Savassi', 'Belo Horizonte / MG', 'Sudeste'],
  ['Belo Horizonte — Pampulha', 'Belo Horizonte / MG', 'Sudeste'],
  ['Blumenau', 'Blumenau / SC', 'Sul'],
  ['Brasília — Asa Sul', 'Brasília / DF', 'Centro-Oeste'],
  ['Brasília — Águas Claras', 'Brasília / DF', 'Centro-Oeste'],
  ['Caxias do Sul', 'Caxias do Sul / RS', 'Sul'],
  ['Chapecó', 'Chapecó / SC', 'Sul'],
  ['Cuiabá', 'Cuiabá / MT', 'Centro-Oeste'],
  ['Curitiba — Batel', 'Curitiba / PR', 'Sul'],
  ['Curitiba — Água Verde', 'Curitiba / PR', 'Sul'],
  ['Campo Grande', 'Campo Grande / MS', 'Centro-Oeste'],
  ['Florianópolis — Centro', 'Florianópolis / SC', 'Sul'],
  ['Fortaleza — Aldeota', 'Fortaleza / CE', 'Nordeste'],
  ['Franca', 'Franca / SP', 'Interior SP'],
  ['Goiânia — Setor Oeste', 'Goiânia / GO', 'Centro-Oeste'],
  ['Indaiatuba', 'Indaiatuba / SP', 'Interior SP'],
  ['Itu', 'Itu / SP', 'Interior SP'],
  ['João Pessoa', 'João Pessoa / PB', 'Nordeste'],
  ['Joinville', 'Joinville / SC', 'Sul'],
  ['Juiz de Fora', 'Juiz de Fora / MG', 'Sudeste'],
  ['Jundiaí', 'Jundiaí / SP', 'Interior SP'],
  ['Limeira', 'Limeira / SP', 'Interior SP'],
  ['Londrina', 'Londrina / PR', 'Sul'],
  ['Maceió', 'Maceió / AL', 'Nordeste'],
  ['Maringá', 'Maringá / PR', 'Sul'],
  ['Mogi das Cruzes', 'Mogi das Cruzes / SP', 'Grande SP'],
  ['Natal', 'Natal / RN', 'Nordeste'],
  ['Niterói', 'Niterói / RJ', 'Sudeste'],
  ['Osasco', 'Osasco / SP', 'Grande SP'],
  ['Palmas', 'Palmas / TO', 'Centro-Oeste'],
  ['Paulínia', 'Paulínia / SP', 'Interior SP'],
  ['Piracicaba', 'Piracicaba / SP', 'Interior SP'],
  ['Porto Alegre — Moinhos', 'Porto Alegre / RS', 'Sul'],
  ['Presidente Prudente', 'Presidente Prudente / SP', 'Interior SP'],
  ['Recife — Boa Viagem', 'Recife / PE', 'Nordeste'],
  ['Ribeirão Preto', 'Ribeirão Preto / SP', 'Interior SP'],
  ['Rio de Janeiro — Barra', 'Rio de Janeiro / RJ', 'Sudeste'],
  ['Rio de Janeiro — Tijuca', 'Rio de Janeiro / RJ', 'Sudeste'],
  ['Rio de Janeiro — Botafogo', 'Rio de Janeiro / RJ', 'Sudeste'],
  ['Salvador — Pituba', 'Salvador / BA', 'Nordeste'],
  ['Santa Maria', 'Santa Maria / RS', 'Sul'],
  ['Santana', 'São Paulo / SP', 'Grande SP'],
  ['Santo Amaro', 'São Paulo / SP', 'Grande SP'],
  ['São Carlos', 'São Carlos / SP', 'Interior SP'],
  ['São José do Rio Preto', 'S. J. do Rio Preto / SP', 'Interior SP'],
  ['São José dos Campos', 'S. J. dos Campos / SP', 'Interior SP'],
  ['Sorocaba', 'Sorocaba / SP', 'Interior SP'],
  ['Taubaté', 'Taubaté / SP', 'Interior SP'],
  ['Uberaba', 'Uberaba / MG', 'Sudeste'],
  ['Uberlândia', 'Uberlândia / MG', 'Sudeste'],
  ['Valinhos', 'Valinhos / SP', 'Interior SP'],
  ['Vila Leopoldina', 'São Paulo / SP', 'Grande SP'],
  ['Vila Madalena', 'São Paulo / SP', 'Grande SP'],
  ['Vinhedo', 'Vinhedo / SP', 'Interior SP'],
  ['Vitória — Praia do Canto', 'Vitória / ES', 'Sudeste'],
];

function slugifyId(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Gerador determinístico (sem Math.random) para manter estabilidade total nos números
 * de demonstração até a conexão real com Bitrix24/planilhas.
 */
function buildSeedUnits(): UnitRecord[] {
  const result: UnitRecord[] = [];
  const ratioElapsed = PERIOD_META.diaAtual / PERIOD_META.diasNoMes; // 18/31 ≈ 0.5806

  for (const s of PROPRIAS_SEEDS) {
    const id = slugifyId(s.name);
    const forecast =
      s.fatBase !== null
        ? Math.round((s.fatBase / ratioElapsed) * (s.forecastMult ?? 1))
        : null;
    const leads = s.leads;
    const agendados = leads !== null ? Math.round(leads * s.agRatio) : null;
    const compareceram =
      agendados !== null ? Math.round(agendados * s.compRatio) : null;
    const fecharam =
      s.forceZeroFechamentos
        ? 0
        : compareceram !== null
          ? Math.round(compareceram * s.convRatio)
          : null;
    const ticket = s.ticketMedio ?? 2410;
    const receitaParticularFechada =
      fecharam !== null ? fecharam * ticket : null;
    const horasLivres =
      s.horasDisp !== null && s.vacRatio !== null
        ? Math.round(s.horasDisp * s.vacRatio)
        : null;
    const horasDispProx15 =
      s.horasDisp !== null ? Math.round(s.horasDisp * 0.48) : null;
    const horasLivresProx15 =
      horasDispProx15 !== null && s.vacProx15Ratio !== undefined && s.vacProx15Ratio !== null
        ? Math.round(horasDispProx15 * s.vacProx15Ratio)
        : null;

    result.push({
      id,
      name: s.name,
      cityState: s.cityState,
      region: s.region,
      type: s.type,
      metaMensal: s.metaMensal,
      faturamentoRealizado: s.fatBase,
      forecastFechamento: forecast,
      leadsQualificados: leads,
      agendados,
      compareceram,
      fecharamTratamento: fecharam,
      receitaParticularFechada,
      horasDisponiveisMes: s.horasDisp,
      horasLivresRealizado: horasLivres,
      horasDisponiveisProx15: horasDispProx15,
      horasLivresProx15: horasLivresProx15,
      integracaoBitrix: s.integracao ?? 'integrado',
      ultimaAtualizacao: s.dataAtualizacao ?? '23/12',
      observacaoOperacional: s.obs,
    });
  }

  // 61 franquias — total de 75 unidades exatas (14 próprias + 61 franquias)
  FRANQUIAS_CATALOG.forEach(([name, cityState, region], idx) => {
    const id = slugifyId(name);

    // Casos realistas de dado ausente ("—") e zero verificado ("0")
    const isPendingSync = idx === 15 || idx === 35 || idx === 46; // Curitiba Água Verde, Palmas, Santa Maria
    const isZeroVerified = idx === 22; // Itu — zero fechamentos verificados até 23/12
    const isMetaMissing = idx === 56; // Valinhos — unidade em implantação sem meta fechada

    // Variação determinística de porte e desempenho para realismo
    const wave = (idx * 37) % 100;
    const baseMeta = isMetaMissing
      ? null
      : 14000 + Math.round((wave / 100) * 14000); // R$ 14k a R$ 28k
    const paceFactor = 0.42 + (((idx * 23) % 36) / 100); // 0.42 a 0.77 do mês
    const faturamento = isPendingSync
      ? null
      : baseMeta !== null
        ? Math.round(baseMeta * paceFactor)
        : 9800 + (idx % 5) * 1100;

    const finalFat =
      isPendingSync
        ? null
        : faturamento !== null
          ? Math.max(4200, Math.round(faturamento * 0.94))
          : null;

    const forecast =
      finalFat !== null
        ? Math.round((finalFat / ratioElapsed) * (0.96 + ((idx % 8) * 0.01)))
        : null;

    const leads = isPendingSync ? null : 18 + (wave % 29);
    const agRatio = 0.58 + (((idx * 13) % 19) / 100); // 0.58 a 0.76
    const compRatio = 0.67 + (((idx * 17) % 16) / 100); // 0.67 a 0.82
    const convRatio = 0.51 + (((idx * 19) % 26) / 100); // 0.51 a 0.76 (média ponderada ~62%)

    const agendados = leads !== null ? Math.round(leads * agRatio) : null;
    const compareceram =
      agendados !== null ? Math.max(isZeroVerified ? 6 : 1, Math.round(agendados * compRatio)) : null;
    const fecharam = isPendingSync
      ? null
      : isZeroVerified
        ? 0
        : compareceram !== null
          ? Math.max(1, Math.round(compareceram * convRatio))
          : null;

    const ticket = 2210 + ((idx * 47) % 380); // ~R$ 2.210 a R$ 2.590 (média ~R$ 2.400)
    const receitaParticularFechada =
      fecharam !== null ? fecharam * ticket : null;

    const horasDisp = isPendingSync ? null : 120 + (wave % 75);
    // Vacância concentrada em torno de 52%–55% para rede fechar perto de 53%
    const vacRatio = isPendingSync
      ? null
      : idx === 12 || idx === 37
        ? 0.74
        : 0.42 + (((idx * 29) % 24) / 100); // 0.42 a 0.65
    const vacProx15Ratio =
      vacRatio !== null ? Math.min(0.86, vacRatio + 0.03 + ((idx % 4) * 0.01)) : null;

    const horasLivres =
      horasDisp !== null && vacRatio !== null ? Math.round(horasDisp * vacRatio) : null;
    const horasDispProx15 = horasDisp !== null ? Math.round(horasDisp * 0.48) : null;
    const horasLivresProx15 =
      horasDispProx15 !== null && vacProx15Ratio !== null
        ? Math.round(horasDispProx15 * vacProx15Ratio)
        : null;

    result.push({
      id,
      name,
      cityState,
      region,
      type: 'franquia',
      metaMensal: baseMeta,
      faturamentoRealizado: isZeroVerified ? 1850 : finalFat, // Sessões avulsas já feitas, 0 novos tratamentos fechados
      forecastFechamento: forecast,
      leadsQualificados: leads,
      agendados,
      compareceram,
      fecharamTratamento: fecharam,
      receitaParticularFechada,
      horasDisponiveisMes: horasDisp,
      horasLivresRealizado: horasLivres,
      horasDisponiveisProx15: horasDispProx15,
      horasLivresProx15: horasLivresProx15,
      integracaoBitrix: isPendingSync ? 'pendente' : isMetaMissing ? 'parcial' : 'integrado',
      ultimaAtualizacao: isPendingSync ? null : '23/12',
      observacaoOperacional: isPendingSync
        ? 'Planilha mensal ainda não enviada pelo franqueado. Campos exibidos como "—".'
        : isZeroVerified
          ? 'Zero fechamentos de pacote particular verificado até 23/12 (receita referente apenas a sessões avulsas).'
          : isMetaMissing
            ? 'Unidade em rampa de implantação; meta oficial pendente de definição.'
            : undefined,
    });
  });

  // Ordenar alfabeticamente
  return result.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export const INITIAL_UNITS: UnitRecord[] = buildSeedUnits();

export const INITIAL_ATTENDANTS: AttendantRecord[] = [
  {
    id: 'atd-01',
    label: 'Ana Paula M. · Central SP',
    shift: 'Manhã',
    hub: 'Central São Paulo',
    leadsAtendidos: 342,
    agendados: 256,
    compareceram: 198,
    fecharamTratamento: 129,
    tempoRespostaMin: 6.4,
    taxaNoShowBase: { faltaram: 58, agendados: 256 },
    evolucaoDiaria: [
      { data: '12/12', leads: 24, agendados: 18, respostaMin: 5.9 },
      { data: '13/12', leads: 19, agendados: 14, respostaMin: 6.8 },
      { data: '14/12', leads: 15, agendados: 11, respostaMin: 7.2 },
      { data: '15/12', leads: 28, agendados: 21, respostaMin: 6.1 },
      { data: '16/12', leads: 31, agendados: 24, respostaMin: 5.7 },
      { data: '17/12', leads: 29, agendados: 22, respostaMin: 6.3 },
      { data: '18/12', leads: 26, agendados: 19, respostaMin: 6.0 },
    ],
  },
  {
    id: 'atd-02',
    label: 'Bruno T. · Central SP',
    shift: 'Tarde',
    hub: 'Central São Paulo',
    leadsAtendidos: 318,
    agendados: 219,
    compareceram: 162,
    fecharamTratamento: 101,
    tempoRespostaMin: 11.2,
    taxaNoShowBase: { faltaram: 57, agendados: 219 },
    evolucaoDiaria: [
      { data: '12/12', leads: 22, agendados: 15, respostaMin: 10.4 },
      { data: '13/12', leads: 18, agendados: 12, respostaMin: 12.1 },
      { data: '14/12', leads: 14, agendados: 9, respostaMin: 13.0 },
      { data: '15/12', leads: 25, agendados: 17, respostaMin: 10.8 },
      { data: '16/12', leads: 29, agendados: 20, respostaMin: 11.5 },
      { data: '17/12', leads: 27, agendados: 19, respostaMin: 10.2 },
      { data: '18/12', leads: 23, agendados: 16, respostaMin: 9.8 },
    ],
  },
  {
    id: 'atd-03',
    label: 'Camila R. · Central Interior',
    shift: 'Integral',
    hub: 'Central Campinas',
    leadsAtendidos: 296,
    agendados: 224,
    compareceram: 171,
    fecharamTratamento: 112,
    tempoRespostaMin: 5.8,
    taxaNoShowBase: { faltaram: 53, agendados: 224 },
    evolucaoDiaria: [
      { data: '12/12', leads: 21, agendados: 16, respostaMin: 5.5 },
      { data: '13/12', leads: 17, agendados: 13, respostaMin: 6.2 },
      { data: '14/12', leads: 12, agendados: 9, respostaMin: 6.0 },
      { data: '15/12', leads: 26, agendados: 20, respostaMin: 5.4 },
      { data: '16/12', leads: 25, agendados: 19, respostaMin: 5.9 },
      { data: '17/12', leads: 24, agendados: 18, respostaMin: 5.6 },
      { data: '18/12', leads: 22, agendados: 17, respostaMin: 5.3 },
    ],
  },
  {
    id: 'atd-04',
    label: 'Diego S. · Central Sul/Sudeste',
    shift: 'Tarde',
    hub: 'Central Curitiba',
    leadsAtendidos: 284,
    agendados: 176,
    compareceram: 125,
    fecharamTratamento: 68,
    tempoRespostaMin: 19.6,
    taxaNoShowBase: { faltaram: 51, agendados: 176 },
    evolucaoDiaria: [
      { data: '12/12', leads: 20, agendados: 12, respostaMin: 21.0 },
      { data: '13/12', leads: 16, agendados: 10, respostaMin: 18.5 },
      { data: '14/12', leads: 11, agendados: 7, respostaMin: 23.2 },
      { data: '15/12', leads: 24, agendados: 15, respostaMin: 19.4 },
      { data: '16/12', leads: 25, agendados: 15, respostaMin: 18.8 },
      { data: '17/12', leads: 23, agendados: 14, respostaMin: 17.9 },
      { data: '18/12', leads: 21, agendados: 13, respostaMin: 18.4 },
    ],
  },
  {
    id: 'atd-05',
    label: 'Fernanda L. · Central SP',
    shift: 'Manhã',
    hub: 'Central São Paulo',
    leadsAtendidos: 309,
    agendados: 221,
    compareceram: 169,
    fecharamTratamento: 107,
    tempoRespostaMin: 7.9,
    taxaNoShowBase: { faltaram: 52, agendados: 221 },
    evolucaoDiaria: [
      { data: '12/12', leads: 23, agendados: 16, respostaMin: 8.1 },
      { data: '13/12', leads: 18, agendados: 13, respostaMin: 8.4 },
      { data: '14/12', leads: 13, agendados: 9, respostaMin: 9.0 },
      { data: '15/12', leads: 26, agendados: 19, respostaMin: 7.5 },
      { data: '16/12', leads: 27, agendados: 20, respostaMin: 7.2 },
      { data: '17/12', leads: 26, agendados: 19, respostaMin: 7.8 },
      { data: '18/12', leads: 24, agendados: 17, respostaMin: 7.3 },
    ],
  },
  {
    id: 'atd-06',
    label: 'Gustavo H. · Central Expansão',
    shift: 'Integral',
    hub: 'Central Brasília',
    leadsAtendidos: 212,
    agendados: 138,
    compareceram: 101,
    fecharamTratamento: 59,
    tempoRespostaMin: 14.5,
    taxaNoShowBase: { faltaram: 37, agendados: 138 },
    evolucaoDiaria: [
      { data: '12/12', leads: 16, agendados: 10, respostaMin: 15.2 },
      { data: '13/12', leads: 12, agendados: 8, respostaMin: 14.1 },
      { data: '14/12', leads: 9, agendados: 6, respostaMin: 16.4 },
      { data: '15/12', leads: 18, agendados: 12, respostaMin: 13.8 },
      { data: '16/12', leads: 19, agendados: 13, respostaMin: 13.5 },
      { data: '17/12', leads: 18, agendados: 12, respostaMin: 14.0 },
      { data: '18/12', leads: 15, agendados: 10, respostaMin: 14.2 },
    ],
  },
  {
    id: 'atd-07',
    label: 'Helena C. · Plantão Sábado',
    shift: 'Tarde',
    hub: 'Central São Paulo',
    leadsAtendidos: 84,
    agendados: 58,
    compareceram: 42,
    fecharamTratamento: 27,
    tempoRespostaMin: null, // Tempo de resposta ainda não apurado na nova fila Bitrix24
    taxaNoShowBase: { faltaram: 16, agendados: 58 },
    evolucaoDiaria: [
      { data: '12/12', leads: 6, agendados: 4, respostaMin: 0 },
      { data: '13/12', leads: 12, agendados: 9, respostaMin: 0 },
      { data: '14/12', leads: 10, agendados: 7, respostaMin: 0 },
      { data: '15/12', leads: 5, agendados: 3, respostaMin: 0 },
      { data: '16/12', leads: 6, agendados: 4, respostaMin: 0 },
      { data: '17/12', leads: 6, agendados: 4, respostaMin: 0 },
      { data: '18/12', leads: 7, agendados: 5, respostaMin: 0 },
    ],
  },
];

export const INITIAL_MEDIA_CAMPAIGNS: MediaCampaignRecord[] = [
  { id: 'med-g1', channel: 'google', campaignName: 'Google Search — Fisioterapia Veterinária SP', region: 'Grande SP', investimento: 38400, leadsQualificados: 520, agendados: 382, vendasFechadas: 186, receitaAtribuida: 451980, impressoes: 84200, cliques: 7640 },
  { id: 'med-g2', channel: 'google', campaignName: 'Google Search — Reabilitação e Hidroterapia', region: 'Interior SP', investimento: 21600, leadsQualificados: 294, agendados: 208, vendasFechadas: 97, receitaAtribuida: 230860, impressoes: 51800, cliques: 4210 },
  { id: 'med-g3', channel: 'google', campaignName: 'Google Search — Capitais Sul & Sudeste', region: 'Sul / Sudeste', investimento: 24900, leadsQualificados: 318, agendados: 219, vendasFechadas: 96, receitaAtribuida: 229440, impressoes: 62400, cliques: 4980 },
  { id: 'med-g4', channel: 'google', campaignName: 'Google Performance Max — Rede Franquias', region: 'Centro-Oeste / NE', investimento: 14200, leadsQualificados: 192, agendados: 121, vendasFechadas: 49, receitaAtribuida: 114660, impressoes: 128000, cliques: 5490 },
  { id: 'med-m1', channel: 'meta', campaignName: 'Meta Lead Ads — Dor Articular e Coluna (SP)', region: 'Grande SP', investimento: 27800, leadsQualificados: 612, agendados: 348, vendasFechadas: 118, receitaAtribuida: 282020, impressoes: 412000, cliques: 11840 },
  { id: 'med-m2', channel: 'meta', campaignName: 'Meta Lead Ads — Pós-Operatório Ortopédico', region: 'Interior SP', investimento: 15900, leadsQualificados: 368, agendados: 202, vendasFechadas: 66, receitaAtribuida: 154440, impressoes: 268000, cliques: 7220 },
  { id: 'med-m3', channel: 'meta', campaignName: 'Meta Remarketing — Avaliação Gratuita / Triagem', region: 'Todas as praças', investimento: 12400, leadsQualificados: 276, agendados: 171, vendasFechadas: 61, receitaAtribuida: 143350, impressoes: 185000, cliques: 5130 },
  { id: 'med-m4', channel: 'meta', campaignName: 'Meta Alcance Local — Novas Franquias', region: 'Centro-Oeste / NE', investimento: 9600, leadsQualificados: 148, agendados: 79, vendasFechadas: null, receitaAtribuida: null, impressoes: 318000, cliques: 4860 },
];

export const INITIAL_VACANCY_TIMELINE: VacancyTimelinePoint[] = [
  // Realizado (08/12 a 23/12)
  { data: '09/12', tipo: 'realizado', horasDisponiveis: 690, horasLivres: 352 },
  { data: '10/12', tipo: 'realizado', horasDisponiveis: 690, horasLivres: 366 },
  { data: '11/12', tipo: 'realizado', horasDisponiveis: 690, horasLivres: 359 },
  { data: '12/12', tipo: 'realizado', horasDisponiveis: 690, horasLivres: 372 },
  { data: '13/12', tipo: 'realizado', horasDisponiveis: 420, horasLivres: 248 },
  { data: '15/12', tipo: 'realizado', horasDisponiveis: 695, horasLivres: 361 },
  { data: '16/12', tipo: 'realizado', horasDisponiveis: 695, horasLivres: 368 },
  { data: '17/12', tipo: 'realizado', horasDisponiveis: 695, horasLivres: 374 },
  { data: '18/12', tipo: 'realizado', horasDisponiveis: 695, horasLivres: 362 },
  { data: '19/12', tipo: 'realizado', horasDisponiveis: 695, horasLivres: 370 },
  { data: '20/12', tipo: 'realizado', horasDisponiveis: 420, horasLivres: 252 },
  { data: '22/12', tipo: 'realizado', horasDisponiveis: 685, horasLivres: 365 },
  { data: '23/12', tipo: 'realizado', horasDisponiveis: 660, horasLivres: 351 },
  // Próximos 15 dias (24/12 a 07/01)
  { data: '24/12', tipo: 'projetado', horasDisponiveis: 420, horasLivres: 256 },
  { data: '26/12', tipo: 'projetado', horasDisponiveis: 540, horasLivres: 342 },
  { data: '27/12', tipo: 'projetado', horasDisponiveis: 380, horasLivres: 244 },
  { data: '29/12', tipo: 'projetado', horasDisponiveis: 600, horasLivres: 368 },
  { data: '30/12', tipo: 'projetado', horasDisponiveis: 580, horasLivres: 359 },
  { data: '02/01', tipo: 'projetado', horasDisponiveis: 680, horasLivres: 388 },
  { data: '03/01', tipo: 'projetado', horasDisponiveis: 410, horasLivres: 241 },
  { data: '05/01', tipo: 'projetado', horasDisponiveis: 695, horasLivres: 374 },
  { data: '06/01', tipo: 'projetado', horasDisponiveis: 695, horasLivres: 362 },
  { data: '07/01', tipo: 'projetado', horasDisponiveis: 695, horasLivres: 354 },
];

export const INITIAL_USERS: UserAccessRecord[] = [
  {
    id: 'usr-admin',
    name: 'Diretoria & Marketing',
    email: 'marketing@fisiocarepet.com.br',
    role: 'admin',
    active: true,
    lastAccess: '23/12',
  },
  {
    id: 'usr-gestor',
    name: 'Gestão de Operações',
    email: 'operacoes@fisiocarepet.com.br',
    role: 'gestor',
    active: true,
    lastAccess: '23/12',
  },
  {
    id: 'usr-franquia-rp',
    name: 'Unidade Ribeirão Preto',
    email: 'ribeiraopreto@fisiocarepet.com.br',
    role: 'franquia',
    unitId: 'ribeirao-preto',
    active: true,
    lastAccess: '23/12',
  },
  {
    id: 'usr-franquia-cwb',
    name: 'Unidade Curitiba — Batel',
    email: 'curitibabatel@fisiocarepet.com.br',
    role: 'franquia',
    unitId: 'curitiba-batel',
    active: true,
    lastAccess: '22/12',
  },
  {
    id: 'usr-atd-01',
    name: 'Ana Paula M.',
    email: 'central.sp01@fisiocarepet.com.br',
    role: 'atendimento',
    attendantId: 'atd-01',
    active: true,
    lastAccess: '23/12',
  },
  {
    id: 'usr-atd-04',
    name: 'Diego S.',
    email: 'central.sul02@fisiocarepet.com.br',
    role: 'atendimento',
    attendantId: 'atd-04',
    active: true,
    lastAccess: '22/12',
  },
];

export interface RoleMeta {
  id: UserAccessRecord['role'];
  label: string;
  shortLabel: string;
  description: string;
  homeRoute: 'resumo' | 'unidade' | 'atendimento';
}

export const ROLE_METAS: Record<UserAccessRecord['role'], RoleMeta> = {
  admin: {
    id: 'admin',
    label: 'Administrador',
    shortLabel: 'Admin',
    description: 'Acesso total, gestão de usuários, cadastro de unidades e metas.',
    homeRoute: 'resumo',
  },
  gestor: {
    id: 'gestor',
    label: 'Gestores',
    shortLabel: 'Gestor',
    description: 'Visão completa da rede e premiação (restrita), sem editar configurações.',
    homeRoute: 'resumo',
  },
  franquia: {
    id: 'franquia',
    label: 'Franquia / Parceiro',
    shortLabel: 'Franquia',
    description: 'Exclusivamente os indicadores da própria unidade (sem dados da rede).',
    homeRoute: 'unidade',
  },
  atendimento: {
    id: 'atendimento',
    label: 'Atendimento',
    shortLabel: 'Atendimento',
    description: 'Exclusivamente o próprio desempenho individual na central.',
    homeRoute: 'atendimento',
  },
};
