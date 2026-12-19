import { useEffect, useState, type ReactNode } from 'react';
import {
  Award,
  BarChart3,
  Building2,
  CalendarClock,
  Headphones,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import type {
  PortalPeriodMeta,
  PortalRole,
  PortalRoute,
  UnitRecord,
  UserAccessRecord,
} from '@/src/types/portal';
import { ROLE_METAS } from '@/src/services/dataSource';
import { BrandMark } from '@/src/components/BrandMark';

interface NavItem {
  id: PortalRoute;
  label: string;
  restricted?: boolean;
  icon: typeof LayoutDashboard;
  roles: PortalRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'resumo',
    label: 'Resumo da rede',
    icon: LayoutDashboard,
    roles: ['admin', 'gestor'],
  },
  {
    id: 'unidade',
    label: 'Painel da unidade',
    icon: Building2,
    roles: ['admin', 'gestor', 'franquia'],
  },
  {
    id: 'atendimento',
    label: 'Atendimento',
    icon: Headphones,
    roles: ['admin', 'gestor', 'atendimento'],
  },
  {
    id: 'vacancia',
    label: 'Vacância de agenda',
    icon: CalendarClock,
    roles: ['admin', 'gestor'],
  },
  {
    id: 'midia',
    label: 'Mídia paga',
    icon: BarChart3,
    roles: ['admin', 'gestor'],
  },
  {
    id: 'premiacao',
    label: 'Premiação',
    restricted: true,
    icon: Award,
    roles: ['admin', 'gestor'],
  },
  {
    id: 'configuracoes',
    label: 'Configurações',
    icon: Settings,
    roles: ['admin'],
  },
];

interface PortalShellProps {
  activeRole: PortalRole;
  activeRoute: PortalRoute;
  activeUser: UserAccessRecord;
  scopedUnit?: UnitRecord;
  periodMeta: PortalPeriodMeta;
  demoUsers: UserAccessRecord[];
  onNavigate: (route: PortalRoute) => void;
  onSwitchUser: (userId: string) => void;
  onOpenLogin: () => void;
  children: ReactNode;
}

export function getAllowedRoutesForRole(role: PortalRole): PortalRoute[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role)).map((item) => item.id);
}

export function PortalShell({
  activeRole,
  activeRoute,
  activeUser,
  scopedUnit,
  periodMeta,
  demoUsers,
  onNavigate,
  onSwitchUser,
  onOpenLogin,
  children,
}: PortalShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(activeRole));
  const currentNavLabel =
    activeRole === 'atendimento' && activeRoute === 'atendimento'
      ? 'Meu desempenho'
      : activeRole === 'franquia' && activeRoute === 'unidade'
        ? `Minha unidade · ${scopedUnit?.name ?? ''}`
        : visibleNav.find((n) => n.id === activeRoute)?.label ?? 'Portal';

  useEffect(() => {
    setDrawerOpen(false);
  }, [activeRoute, activeRole]);

  const roleMeta = ROLE_METAS[activeRole];

  const renderSidebarBody = () => (
    <div className="flex flex-col h-full bg-[#114525] text-white">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
        <BrandMark inverted />
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-2 -mr-2 text-white/80 hover:text-white rounded"
          aria-label="Fechar menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1" aria-label="Navegação principal">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const isActive = activeRoute === item.id;
          const displayLabel =
            activeRole === 'atendimento' && item.id === 'atendimento'
              ? 'Meu desempenho'
              : activeRole === 'franquia' && item.id === 'unidade'
                ? 'Painel da unidade'
                : item.label;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded text-sm text-left transition-colors whitespace-nowrap min-h-[40px] ${
                isActive
                  ? 'bg-[#37691A] text-white font-bold shadow-xs'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#FF980E]' : 'text-white/65'}`} aria-hidden="true" />
              <span className="truncate">{displayLabel}</span>
              {item.restricted && (
                <span className="ml-auto text-[10px] uppercase tracking-wider text-[#FF980E] font-bold">
                  Restrita
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Troca rápida de perfil para demonstração */}
      <div className="p-4 border-t border-white/15 bg-[#0C331B] space-y-3 shrink-0">
        <div>
          <label
            htmlFor="sidebar-profile-switch"
            className="block text-[11px] font-bold text-white/75 mb-1.5"
          >
            Trocar perfil (demonstração)
          </label>
          <select
            id="sidebar-profile-switch"
            value={activeUser.id}
            onChange={(e) => onSwitchUser(e.target.value)}
            className="w-full bg-[#114525] border border-white/25 rounded px-2.5 py-2 text-xs text-white focus:border-[#FF980E] focus:outline-none min-h-[38px]"
          >
            {demoUsers
              .filter((u) => u.active)
              .map((u) => (
                <option key={u.id} value={u.id} className="bg-[#114525] text-white">
                  {ROLE_METAS[u.role].shortLabel} — {u.name}
                </option>
              ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10 text-xs text-white/75">
          <div className="min-w-0">
            <div className="font-bold text-white truncate">{activeUser.name}</div>
            <div className="text-[11px] text-white/65 truncate">{roleMeta.label}</div>
          </div>
          <button
            type="button"
            onClick={onOpenLogin}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-bold text-white/90 hover:text-white hover:bg-white/10 whitespace-nowrap shrink-0 transition-colors"
            title="Abrir tela de login único"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sair</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F6F3] text-[#142419]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-[252px] lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30">
        {renderSidebarBody()}
      </aside>

      {/* Mobile Slide-out Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0A2013]/60"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full shadow-xl z-10">
            {renderSidebarBody()}
          </aside>
        </div>
      )}

      {/* Main workspace column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[252px]">
        {/* Mobile compact top bar (56px <= 15% of 667px viewport) */}
        <header className="sticky top-0 z-20 lg:h-16 h-14 bg-[#114525] lg:bg-white border-b border-white/10 lg:border-[#D5DDD5] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 -ml-2 text-white hover:bg-white/10 rounded shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
              aria-label="Abrir menu de navegação"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden">
              <BrandMark inverted compact />
            </div>
            <div className="hidden lg:flex items-center gap-2.5 min-w-0">
              <h1 className="font-display font-bold text-xl text-[#114525] truncate leading-none">
                {currentNavLabel}
              </h1>
              <span className="text-[#9BB0A0]" aria-hidden="true">·</span>
              <span className="text-sm text-[#4B5D51] whitespace-nowrap">
                {periodMeta.referenciaMes} (corte {periodMeta.dataCorte})
              </span>
            </div>
          </div>

          {/* Right zone: clean unboxed role label + quick switch button on mobile/desktop */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-[#E4EDE6] lg:text-[#4B5D51] whitespace-nowrap">
              <span className="font-bold text-white lg:text-[#114525]">{roleMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span>{activeUser.email}</span>
            </div>
            <select
              aria-label="Trocar perfil rapidamente"
              value={activeUser.id}
              onChange={(e) => onSwitchUser(e.target.value)}
              className="lg:hidden bg-[#0C331B] border border-white/25 rounded px-2 py-1.5 text-xs text-white max-w-[140px] truncate"
            >
              {demoUsers
                .filter((u) => u.active)
                .map((u) => (
                  <option key={u.id} value={u.id} className="bg-[#114525] text-white">
                    {ROLE_METAS[u.role].shortLabel}: {u.name}
                  </option>
                ))}
            </select>
          </div>
        </header>

        {/* Sub-header context strip on mobile only (static, not sticky!) */}
        <div className="lg:hidden px-4 pt-3 pb-1 flex items-baseline justify-between gap-2 border-b border-[#D5DDD5]/60 bg-[#F4F6F3]">
          <h1 className="font-display font-bold text-lg text-[#114525] truncate">
            {currentNavLabel}
          </h1>
          <span className="text-xs text-[#4B5D51] whitespace-nowrap shrink-0">
            {periodMeta.referenciaMes} · {periodMeta.dataCorte}
          </span>
        </div>

        {/* Content Viewport */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 sm:py-6 min-w-0">
          {children}
        </main>

        {/* Quiet footer — no telemetry, strictly operational reference */}
        <footer className="border-t border-[#D5DDD5] px-4 sm:px-6 py-3.5 text-xs text-[#4B5D51] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 bg-white/60">
          <span>
            Portal de Gestão Fisio Care Pet · Dados gerenciais consolidados (sem dados pessoais de tutores ou pacientes)
          </span>
          <span className="tabular-nums">
            Bases: Bitrix24 e planilhas operacionais · "0" = zero verificado · "—" = indisponível/pendente
          </span>
        </footer>
      </div>
    </div>
  );
}
