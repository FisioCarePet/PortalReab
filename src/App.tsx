import { useEffect, useMemo, useState } from 'react';
import type { PortalRoute, UnitRecord, UserAccessRecord } from '@/src/types/portal';
import {
  INITIAL_ATTENDANTS,
  INITIAL_MEDIA_CAMPAIGNS,
  INITIAL_UNITS,
  INITIAL_USERS,
  INITIAL_VACANCY_TIMELINE,
  PERIOD_META,
  ROLE_METAS,
} from '@/src/services/dataSource';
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

const STORAGE_UNITS_KEY = 'fisiocarepet_portal_units_v1';
const STORAGE_USERS_KEY = 'fisiocarepet_portal_users_v1';

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [units, setUnits] = useState<UnitRecord[]>(() =>
    loadStored(STORAGE_UNITS_KEY, INITIAL_UNITS),
  );
  const [users, setUsers] = useState<UserAccessRecord[]>(() =>
    loadStored(STORAGE_USERS_KEY, INITIAL_USERS),
  );

  // Inicia direto na tela inicial dos Gestores (conforme solicitado), com opção de abrir o login único.
  const [showLogin, setShowLogin] = useState(false);
  const [activeUserId, setActiveUserId] = useState<string>('usr-gestor');
  const [activeRoute, setActiveRoute] = useState<PortalRoute>('resumo');
  const [selectedUnitIdForPanel, setSelectedUnitIdForPanel] = useState<string>(
    'alphaville',
  );
  const [drawerUnitId, setDrawerUnitId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_UNITS_KEY, JSON.stringify(units));
    } catch {
      // ignore storage quota errors
    }
  }, [units]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
    } catch {
      // ignore storage quota errors
    }
  }, [users]);

  const activeUser = useMemo(
    () => users.find((u) => u.id === activeUserId && u.active) ?? users[0],
    [users, activeUserId],
  );
  const activeRole = activeUser.role;

  // Isolamento estrito de unidade para o perfil 'franquia'
  const scopedUnit = useMemo(() => {
    if (activeRole !== 'franquia') return undefined;
    return units.find((u) => u.id === activeUser.unitId);
  }, [activeRole, activeUser.unitId, units]);

  // Garante que cada perfil só navegue dentro de suas telas permitidas
  const allowedRoutes = useMemo(
    () => getAllowedRoutesForRole(activeRole),
    [activeRole],
  );
  const effectiveRoute: PortalRoute = allowedRoutes.includes(activeRoute)
    ? activeRoute
    : ROLE_METAS[activeRole].homeRoute;

  const handleSwitchUser = (userId: string) => {
    const target = users.find((u) => u.id === userId && u.active);
    if (!target) return;
    setActiveUserId(target.id);
    setDrawerUnitId(null);
    setShowLogin(false);
    // Cada perfil cai direto na sua tela inicial ao entrar
    setActiveRoute(ROLE_METAS[target.role].homeRoute);
  };

  const handleNavigate = (route: PortalRoute) => {
    if (!allowedRoutes.includes(route)) return;
    setActiveRoute(route);
    setDrawerUnitId(null);
  };

  const handleOpenFullPanel = (unitId: string) => {
    setSelectedUnitIdForPanel(unitId);
    setDrawerUnitId(null);
    setActiveRoute('unidade');
  };

  const handleUpdateUnitGoal = (
    unitId: string,
    metaMensal: number | null,
    horasDisponiveisMes: number | null,
  ) => {
    setUnits((prev) =>
      prev.map((u) =>
        u.id === unitId
          ? {
              ...u,
              metaMensal,
              horasDisponiveisMes,
              ultimaAtualizacao: PERIOD_META.dataCorte,
            }
          : u,
      ),
    );
  };

  const handleAddUnit = (unit: UnitRecord) => {
    setUnits((prev) => [...prev, unit]);
  };

  const handleToggleUserActive = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, active: !u.active } : u)),
    );
  };

  const handleAddUser = (user: UserAccessRecord) => {
    setUsers((prev) => [...prev, user]);
  };

  const handleResetDemoData = () => {
    setUnits(INITIAL_UNITS);
    setUsers(INITIAL_USERS);
    try {
      localStorage.removeItem(STORAGE_UNITS_KEY);
      localStorage.removeItem(STORAGE_USERS_KEY);
    } catch {
      // ignore
    }
  };

  if (showLogin) {
    return <LoginView users={users} onLoginUser={handleSwitchUser} />;
  }

  const drawerUnit =
    drawerUnitId && (activeRole === 'admin' || activeRole === 'gestor')
      ? units.find((u) => u.id === drawerUnitId) ?? null
      : null;

  // Dados estritamente isolados conforme o perfil ativo
  const panelUnits =
    activeRole === 'franquia'
      ? scopedUnit
        ? [scopedUnit]
        : []
      : units;

  const panelSelectedUnitId =
    activeRole === 'franquia'
      ? scopedUnit?.id ?? ''
      : selectedUnitIdForPanel;

  const attendanceScope =
    activeRole === 'atendimento'
      ? INITIAL_ATTENDANTS.filter((a) => a.id === activeUser.attendantId)
      : INITIAL_ATTENDANTS;

  return (
    <PortalShell
      activeRole={activeRole}
      activeRoute={effectiveRoute}
      activeUser={activeUser}
      scopedUnit={scopedUnit}
      periodMeta={PERIOD_META}
      demoUsers={users}
      onNavigate={handleNavigate}
      onSwitchUser={handleSwitchUser}
      onOpenLogin={() => setShowLogin(true)}
    >
      {effectiveRoute === 'resumo' && (
        <ManagerHomeView
          units={units}
          periodMeta={PERIOD_META}
          onSelectUnit={(u) => setDrawerUnitId(u.id)}
        />
      )}

      {effectiveRoute === 'unidade' && (
        <UnitPanelView
          role={activeRole}
          availableUnits={panelUnits}
          selectedUnitId={panelSelectedUnitId}
          onSelectUnitId={setSelectedUnitIdForPanel}
          periodMeta={PERIOD_META}
        />
      )}

      {effectiveRoute === 'atendimento' && (
        <AttendanceView
          role={activeRole}
          attendants={attendanceScope}
          periodMeta={PERIOD_META}
        />
      )}

      {effectiveRoute === 'vacancia' && (
        <VacancyView
          units={units}
          timeline={INITIAL_VACANCY_TIMELINE}
          periodMeta={PERIOD_META}
          onSelectUnit={(u) => setDrawerUnitId(u.id)}
        />
      )}

      {effectiveRoute === 'midia' && (
        <PaidMediaView
          campaigns={INITIAL_MEDIA_CAMPAIGNS}
          periodMeta={PERIOD_META}
        />
      )}

      {effectiveRoute === 'premiacao' && (
        <AwardsView
          role={activeRole}
          units={units}
          attendants={INITIAL_ATTENDANTS}
          periodMeta={PERIOD_META}
        />
      )}

      {effectiveRoute === 'configuracoes' && (
        <AdminSettingsView
          role={activeRole}
          units={units}
          users={users}
          attendants={INITIAL_ATTENDANTS}
          periodMeta={PERIOD_META}
          onUpdateUnitGoal={handleUpdateUnitGoal}
          onAddUnit={handleAddUnit}
          onToggleUserActive={handleToggleUserActive}
          onAddUser={handleAddUser}
          onResetDemoData={handleResetDemoData}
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
