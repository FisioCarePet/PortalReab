export type PortalRole = 'admin' | 'gestor' | 'franquia' | 'atendimento';

export type UnitType = 'propria' | 'franquia';

export type PortalRoute =
  | 'resumo'
  | 'atendimento'
  | 'premiacao'
  | 'midia'
  | 'vacancia'
  | 'unidade'
  | 'configuracoes';

export type IntegrationStatus = 'integrado' | 'parcial' | 'pendente';

export type SemaforoStatus = 'verde' | 'laranja' | 'vermelho';

export type AlertSeverity = 'critico' | 'alto' | 'atencao' | 'dados';

/**
 * Registro operacional consolidado por unidade.
 * Campos `number | null`:
 *   - `0` significa zero verificado na origem (Bitrix24 / planilha).
 *   - `null` significa indisponível, não aplicável ou pendente (renderiza "—").
 * Nunca contém dados pessoais de tutor ou paciente.
 */
export interface UnitRecord {
  id: string;
  name: string;
  cityState: string;
  region: 'Grande SP' | 'Interior SP' | 'Sul' | 'Sudeste' | 'Centro-Oeste' | 'Nordeste';
  type: UnitType;
  metaMensal: number | null;
  faturamentoRealizado: number | null;
  forecastFechamento: number | null;
  leadsQualificados: number | null;
  agendados: number | null;
  compareceram: number | null;
  fecharamTratamento: number | null;
  receitaParticularFechada: number | null;
  horasDisponiveisMes: number | null;
  horasLivresRealizado: number | null;
  horasDisponiveisProx15: number | null;
  horasLivresProx15: number | null;
  integracaoBitrix: IntegrationStatus;
  ultimaAtualizacao: string | null; // Formato DD/MM
  observacaoOperacional?: string;
}

export interface AttendantRecord {
  id: string;
  label: string; // Identificador interno do atendente da Central (sem dados de cliente)
  shift: 'Manhã' | 'Tarde' | 'Integral';
  hub: string;
  leadsAtendidos: number | null;
  agendados: number | null;
  compareceram: number | null;
  fecharamTratamento: number | null;
  tempoRespostaMin: number | null; // Tempo médio da 1ª resposta em minutos
  taxaNoShowBase: { faltaram: number | null; agendados: number | null };
  evolucaoDiaria: Array<{
    data: string; // DD/MM
    leads: number;
    agendados: number;
    respostaMin: number;
  }>;
}

export type MediaChannel = 'google' | 'meta';

export interface MediaCampaignRecord {
  id: string;
  channel: MediaChannel;
  campaignName: string;
  region: string;
  investimento: number | null;
  leadsQualificados: number | null;
  agendados: number | null;
  vendasFechadas: number | null;
  receitaAtribuida: number | null;
  impressoes: number | null;
  cliques: number | null;
}

export interface VacancyTimelinePoint {
  data: string; // DD/MM
  tipo: 'realizado' | 'projetado';
  horasDisponiveis: number;
  horasLivres: number;
}

export interface UnitAlert {
  id: string;
  unitId: string;
  unitName: string;
  unitType: UnitType;
  severity: AlertSeverity;
  category: string;
  detail: string;
  metricValue: string;
}

export interface UserAccessRecord {
  id: string;
  name: string;
  email: string;
  role: PortalRole;
  active: boolean;
  unitId?: string; // Obrigatório quando role === 'franquia'
  attendantId?: string; // Obrigatório quando role === 'atendimento'
  lastAccess: string | null; // DD/MM
}

export interface PortalPeriodMeta {
  referenciaMes: string; // ex: "Dezembro / 2026"
  dataCorte: string; // DD/MM
  diaAtual: number;
  diasNoMes: number;
  janelaRealizadoVacancia: string; // ex: "03/12 a 18/12"
  janelaProx15Vacancia: string; // ex: "19/12 a 02/01"
}

export interface ConsolidatedTotals {
  unitCount: number;
  meta: number | null;
  metaBaseCount: number;
  faturamento: number | null;
  faturamentoBaseCount: number;
  forecast: number | null;
  forecastBaseCount: number;
  pctRealizado: number | null;
  pctForecast: number | null;
  leads: number | null;
  agendados: number | null;
  compareceram: number | null;
  fecharam: number | null;
  taxaAgendamento: number | null; // agendados / leads
  taxaComparecimento: number | null; // compareceram / agendados
  taxaConversaoAvaliacao: number | null; // fecharam / compareceram
  taxaPontaAPonta: number | null; // fecharam / leads
  ticketMedioParticular: number | null; // receitaParticularFechada / fecharam
  horasDispRealizado: number | null;
  horasLivresRealizado: number | null;
  vacanciaRealizado: number | null; // livres / disponíveis
  horasDispProx15: number | null;
  horasLivresProx15: number | null;
  vacanciaProx15: number | null; // livres / disponíveis
}
