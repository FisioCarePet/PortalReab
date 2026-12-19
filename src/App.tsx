import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type {
  AttendantRecord,
  MediaCampaignRecord,
  PortalPeriodMeta,
  PortalRoute,
  UnitRecord,
  UserAccessRecord,
  VacancyTimelinePoint,
} from '@/src/types/portal';
import { ROLE_METAS } from '@/src/services/dataSource';
import { observarSessao, sair, type SessaoPortal } from '@/src/services/auth';
import {
  carregarAtendentes,
  carregarMidia,
  carregarPeriodo,
  carregarUsuarios,
  carregarVacancia,
  observarUnidades,
} from '@/src/services/portalData';
import {
  getAllowedRoutesForRole,
  PortalShell,
} from '@/src/components/PortalShell';
import { UnitDetailDrawer } from '@/src/components/UnitDetailDrawer';
import { ManagerHomeView } from '@/src/views/ManagerHomeView';
import { UnitPanelView } from '@/src/views/UnitPanelView';
import { AttendanceView } from '@/src/views/AttendanceView';
import { AwardsView } from '@/src/views/AwardsView';
import { PaidMediaView } from '@/src/views/PaidMediaView';
import { VacancyView } from '@/src/views/VacancyView';
import { AdminSettingsView } from '@/src/views/AdminSettingsView';
import { LoginView } from '@/src/views/LoginView';

/** Periodo usado enquanto o documento periodo/atual nao foi criado. */
const PERIODO_VAZIO: PortalPeriodMeta = {
  referenciaMes: '—',
  dataCorte: '—',
  diaAtual: 0,
  diasNoMes: 30,
  janelaRealizadoVacancia: '—',
  janelaProx15Vacancia: '—',
};

function TelaCarregando({ texto }: { texto: string }) {
  return (
    <div className="min-h-screen bg-[#114525] flex flex-col items-center justify-center gap-3 text-white">
      <Loader2 className="w-7 h-7 animate-spin" aria-hidden="true" />
      <p className="text-sm text-white/80">{texto}</p>
    </div>
  );
}

export default function App() {
  const [sessao, setSessao] = useState<SessaoPortal | null>(null);
  const [verificandoSessao, setVerificandoSessao] = useState(true);
  const [erroSessao, setErroSessao] = useState<string | null>(null);

  const [units, setUnits] = useState<UnitRecord[]>([]);
  const [attendants, setAttendants] = useState<AttendantRecord[]>([]);
  const [campaigns, setCampaigns] = useState<MediaCampaignRecord[]>([]);
  const [vacancia, setVacancia] = useState<VacancyTimelinePoint[]>([]);
  const [users, setUsers] = useState<UserAccessRecord[]>([]);
  const [periodo, setPeriodo] = useState<PortalPeriodMeta>(PERIODO_VAZIO);
  const [carregandoDados, setCarregandoDados] = useState(false);

  const [activeRoute, setActiveRoute] = useState<PortalRoute>('resumo');
  const [selectedUnitIdForPanel, setSelectedUnitIdForPanel] = useState('');
  const [drawerUnitId, setDrawerUnitId] = useState<string | null>(null);

  // 1. Sessao. Enquanto nao resolve, nada do portal aparece.
  useEffect(() => {
    const cancelar = observarSessao(
      (s) => {
        setSessao(s);
        setVerificandoSessao(false);
        if (s) setActiveRoute(ROLE_METAS[s.perfil.role].homeRoute);
      },
      (mensagem) => {
        setErroSessao(mensagem);
        setVerificandoSessao(false);
      },
    );
    return cancelar;
  }, []);

  // 2. Dados, sempre no escopo do perfil. O servidor entrega so o permitido.
  useEffect(() => {
    if (!sessao) {
      setUnits([]);
      setAttendants([]);
      setCampaigns([]);
      setVacancia([]);
      setUsers([]);
      setPeriodo(PERIODO_VAZIO);
      return;
    }

    const perfil = sessao.perfil;
    let vivo = true;
    setCarregandoDados(true);

    const cancelarUnidades = observarUnidades(perfil, (lista) => {
      if (!vivo) return;
      setUnits(lista);
      setSelectedUnitIdForPanel((atual) =>
        atual && lista.some((u) => u.id === atual) ? atual : lista[0]?.id ?? '',
      );
    });

    (async () => {
      try {
        const [at, mid, vac, per] = await Promise.all([
          carregarAtendentes(perfil),
          carregarMidia(perfil),
          carregarVacancia(perfil),
          carregarPeriodo(),
        ]);
        if (!vivo) return;
        setAttendants(at);
        setCampaigns(mid);
        setVacancia(vac);
        if (per) setPeriodo(per);

        if (perfil.role === 'admin' || perfil.role === 'gestor') {
          const us = await carregarUsuarios();
          if (vivo) setUsers(us);
        }
      } catch {
        // Uma colecao ainda vazia nao e erro: as telas mostram "—".
      } finally {
        if (vivo) setCarregandoDados(false);
      }
    })();

    return () => {
      vivo = false;
      cancelarUnidades();
    };
  }, [sessao]);

  const activeRole = sessao?.perfil.role;

  const allowedRoutes = useMemo(
    () => (activeRole ? getAllowedRoutesForRole(activeRole) : []),
    [activeRole],
  );

  const effectiveRoute: PortalRoute = activeRole
    ? allowedRoutes.includes(activeRoute)
      ? activeRoute
      : ROLE_METAS[activeRole].homeRoute
    : 'resumo';

  const handleNavigate = useCallback(
    (route: PortalRoute) => {
      if (!allowedRoutes.includes(route)) return;
      setActiveRoute(route);
      setDrawerUnitId(null);
    },
    [allowedRoutes],
  );

  const handleOpenFullPanel = (unitId: string) => {
    setSelectedUnitIdForPanel(unitId);
    setDrawerUnitId(null);
    setActiveRoute('unidade');
  };

  const handleSair = async () => {
    await sair();
    setDrawerUnitId(null);
  };

  if (verificandoSessao) {
    return <TelaCarregando texto="Verificando seu acesso…" />;
  }

  if (!sessao) {
    return (
      <>
        {erroSessao && (
          <div
            role="alert"
            className="fixed top-0 inset-x-0 z-50 bg-[#991B1B] text-white text-xs text-center px-4 py-2"
          >
            {erroSessao}
          </div>
        )}
        <LoginView onEntrou={() => setErroSessao(null)} />
      </>
    );
  }

  const perfil = sessao.perfil;
  const scopedUnit =
    perfil.role === 'franquia'
      ? units.find((u) => u.id === perfil.unitId)
      : undefined;

  const drawerUnit =
    drawerUnitId && (perfil.role === 'admin' || perfil.role === 'gestor')
      ? units.find((u) => u.id === drawerUnitId) ?? null
      : null;

  return (
    <PortalShell
      activeRole={perfil.role}
      activeRoute={effectiveRoute}
      activeUser={perfil}
      scopedUnit={scopedUnit}
      periodMeta={periodo}
      onNavigate={handleNavigate}
      onSair={handleSair}
    >
      {carregandoDados && units.length === 0 && (
        <div className="flex items-center gap-2 text-sm text-[#4B5D51] py-10 justify-center">
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          <span>Carregando os dados da rede…</span>
        </div>
      )}

      {effectiveRoute === 'resumo' && (
        <ManagerHomeView
          units={units}
          periodMeta={periodo}
          onSelectUnit={(u) => setDrawerUnitId(u.id)}
        />
      )}

      {effectiveRoute === 'unidade' && (
        <UnitPanelView
          role={perfil.role}
          availableUnits={units}
          selectedUnitId={selectedUnitIdForPanel}
          onSelectUnitId={setSelectedUnitIdForPanel}
          periodMeta={periodo}
        />
      )}

      {effectiveRoute === 'atendimento' && (
        <AttendanceView
          role={perfil.role}
          attendants={attendants}
          periodMeta={periodo}
        />
      )}

      {effectiveRoute === 'vacancia' && (
        <VacancyView
          units={units}
          timeline={vacancia}
          periodMeta={periodo}
          onSelectUnit={(u) => setDrawerUnitId(u.id)}
        />
      )}

      {effectiveRoute === 'midia' && (
        <PaidMediaView campaigns={campaigns} periodMeta={periodo} />
      )}

      {effectiveRoute === 'premiacao' && (
        <AwardsView
          role={perfil.role}
          units={units}
          attendants={attendants}
          periodMeta={periodo}
        />
      )}

      {effectiveRoute === 'configuracoes' && (
        <AdminSettingsView
          role={perfil.role}
          units={units}
          users={users}
          attendants={attendants}
          periodMeta={periodo}
        />
      )}

      <UnitDetailDrawer
        unit={drawerUnit}
        onClose={() => setDrawerUnitId(null)}
        onOpenFullPanel={handleOpenFullPanel}
      />
    </PortalShell>
  );
}
