/**
 * Camada de dados do Portal de Gestao Fisio Care Pet.
 *
 * Regra central: a consulta ja sai estreitada pelo perfil. A franquia pede
 * um documento so; o atendimento, o seu. Se alguem adulterar o perfil no
 * navegador, o firestore.rules recusa a leitura e a consulta volta vazia.
 *
 * Convencao mantida do portal:
 *   numero  -> valor verificado na origem (inclusive 0)
 *   null    -> indisponivel, nao aplicavel ou pendente (renderiza "—")
 * Campo ausente no Firestore vira null, nunca 0.
 */
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from '@/src/services/firebase';
import type {
  AttendantRecord,
  MediaCampaignRecord,
  PortalPeriodMeta,
  UnitRecord,
  UserAccessRecord,
  VacancyTimelinePoint,
} from '@/src/types/portal';

/** Ausente ou invalido vira null. Zero continua zero. */
function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/**
 * Unidade inativa — fechada, ou que nunca chegou a operar — continua no
 * banco para nao perder historico, mas nao aparece em lugar nenhum do
 * portal. Campo ausente conta como ativa, para nao sumir com documento
 * antigo.
 */
function unidadeEstaAtiva(d: QueryDocumentSnapshot<DocumentData>): boolean {
  const a = d.data().ativa;
  return a === undefined || a === null || a === true;
}

function mapUnidade(d: QueryDocumentSnapshot<DocumentData>): UnitRecord {
  const x = d.data();
  return {
    id: d.id,
    name: x.name ?? d.id,
    cityState: x.cityState ?? '',
    region: x.region ?? 'Grande SP',
    type: x.type === 'propria' ? 'propria' : 'franquia',
    metaMensal: num(x.metaMensal),
    faturamentoRealizado: num(x.faturamentoRealizado),
    forecastFechamento: num(x.forecastFechamento),
    leadsQualificados: num(x.leadsQualificados),
    agendados: num(x.agendados),
    compareceram: num(x.compareceram),
    fecharamTratamento: num(x.fecharamTratamento),
    receitaParticularFechada: num(x.receitaParticularFechada),
    horasDisponiveisMes: num(x.horasDisponiveisMes),
    horasLivresRealizado: num(x.horasLivresRealizado),
    horasDisponiveisProx15: num(x.horasDisponiveisProx15),
    horasLivresProx15: num(x.horasLivresProx15),
    integracaoBitrix: x.integracaoBitrix ?? 'pendente',
    ultimaAtualizacao: x.ultimaAtualizacao ?? null,
    observacaoOperacional: x.observacaoOperacional,
  };
}

/**
 * Unidades visiveis para o perfil, ja sem as inativas.
 * admin e gestor: a rede. franquia: a sua. atendimento: nenhuma.
 */
export async function carregarUnidades(
  perfil: UserAccessRecord,
): Promise<UnitRecord[]> {
  if (perfil.role === 'atendimento') return [];

  if (perfil.role === 'franquia') {
    if (!perfil.unitId) return [];
    const snap = await getDoc(doc(db, 'unidades', perfil.unitId));
    if (!snap.exists()) return [];
    const d = snap as QueryDocumentSnapshot<DocumentData>;
    if (!unidadeEstaAtiva(d)) return [];
    return [mapUnidade(d)];
  }

  const snap = await getDocs(query(collection(db, 'unidades'), orderBy('name')));
  return snap.docs.filter(unidadeEstaAtiva).map(mapUnidade);
}

/** Acompanha as unidades em tempo real, com o mesmo escopo e o mesmo filtro. */
export function observarUnidades(
  perfil: UserAccessRecord,
  aoMudar: (unidades: UnitRecord[]) => void,
): () => void {
  if (perfil.role === 'atendimento') {
    aoMudar([]);
    return () => {};
  }

  if (perfil.role === 'franquia') {
    if (!perfil.unitId) {
      aoMudar([]);
      return () => {};
    }
    return onSnapshot(doc(db, 'unidades', perfil.unitId), (snap) => {
      if (!snap.exists()) {
        aoMudar([]);
        return;
      }
      const d = snap as QueryDocumentSnapshot<DocumentData>;
      aoMudar(unidadeEstaAtiva(d) ? [mapUnidade(d)] : []);
    });
  }

  return onSnapshot(query(collection(db, 'unidades'), orderBy('name')), (snap) => {
    aoMudar(snap.docs.filter(unidadeEstaAtiva).map(mapUnidade));
  });
}

function mapAtendente(d: QueryDocumentSnapshot<DocumentData>): AttendantRecord {
  const x = d.data();
  return {
    id: d.id,
    label: x.label ?? d.id,
    shift: x.shift ?? 'Integral',
    hub: x.hub ?? '',
    leadsAtendidos: num(x.leadsAtendidos),
    agendados: num(x.agendados),
    compareceram: num(x.compareceram),
    fecharamTratamento: num(x.fecharamTratamento),
    tempoRespostaMin: num(x.tempoRespostaMin),
    taxaNoShowBase: {
      faltaram: num(x.taxaNoShowBase?.faltaram),
      agendados: num(x.taxaNoShowBase?.agendados),
    },
    evolucaoDiaria: Array.isArray(x.evolucaoDiaria) ? x.evolucaoDiaria : [],
  };
}

/** Atendentes visiveis. atendimento le so o proprio; franquia, nenhum. */
export async function carregarAtendentes(
  perfil: UserAccessRecord,
): Promise<AttendantRecord[]> {
  if (perfil.role === 'franquia') return [];

  if (perfil.role === 'atendimento') {
    if (!perfil.attendantId) return [];
    const snap = await getDoc(doc(db, 'atendentes', perfil.attendantId));
    if (!snap.exists()) return [];
    return [mapAtendente(snap as QueryDocumentSnapshot<DocumentData>)];
  }

  const snap = await getDocs(query(collection(db, 'atendentes'), orderBy('label')));
  return snap.docs.map(mapAtendente);
}

/**
 * Campanhas de midia paga, alimentadas pelos extratores do Google Ads e do
 * Meta que rodam as 5h. So admin e gestor leem.
 */
export async function carregarMidia(
  perfil: UserAccessRecord,
): Promise<MediaCampaignRecord[]> {
  if (perfil.role !== 'admin' && perfil.role !== 'gestor') return [];

  const snap = await getDocs(collection(db, 'midia'));
  return snap.docs.map((d) => {
    const x = d.data();
    return {
      id: d.id,
      channel: x.channel === 'meta' ? 'meta' : 'google',
      campaignName: x.campaignName ?? d.id,
      region: x.region ?? '',
      investimento: num(x.investimento),
      leadsQualificados: num(x.leadsQualificados),
      agendados: num(x.agendados),
      vendasFechadas: num(x.vendasFechadas),
      receitaAtribuida: num(x.receitaAtribuida),
      impressoes: num(x.impressoes),
      cliques: num(x.cliques),
    };
  });
}

/** Serie de vacancia. A franquia recebe so os pontos da sua unidade. */
export async function carregarVacancia(
  perfil: UserAccessRecord,
): Promise<VacancyTimelinePoint[]> {
  if (perfil.role === 'atendimento') return [];

  const base = collection(db, 'vacancia');
  const consulta =
    perfil.role === 'franquia' && perfil.unitId
      ? query(base, where('unitId', '==', perfil.unitId), orderBy('data'))
      : query(base, orderBy('data'));

  const snap = await getDocs(consulta);
  return snap.docs.map((d) => {
    const x = d.data();
    return {
      data: x.data ?? '',
      tipo: x.tipo === 'projetado' ? 'projetado' : 'realizado',
      horasDisponiveis: x.horasDisponiveis ?? 0,
      horasLivres: x.horasLivres ?? 0,
    };
  });
}

/** Mes de referencia e data de corte. Documento unico: periodo/atual. */
export async function carregarPeriodo(): Promise<PortalPeriodMeta | null> {
  const snap = await getDoc(doc(db, 'periodo', 'atual'));
  if (!snap.exists()) return null;
  return snap.data() as PortalPeriodMeta;
}

/** Lista de acessos, para a tela de Configuracoes. */
export async function carregarUsuarios(): Promise<UserAccessRecord[]> {
  const snap = await getDocs(query(collection(db, 'usuarios'), orderBy('name')));
  return snap.docs.map((d) => ({ ...(d.data() as Omit<UserAccessRecord, 'id'>), id: d.id }));
}
