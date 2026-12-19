import { useState, type FormEvent } from 'react';
import { Info, Lock, Plus, Save } from 'lucide-react';
import type {
  AttendantRecord,
  IntegrationStatus,
  PortalPeriodMeta,
  PortalRole,
  UnitRecord,
  UnitType,
  UserAccessRecord,
} from '@/src/types/portal';
import { ROLE_METAS } from '@/src/services/dataSource';
import { formatBRL, formatHours, MISSING_LABEL } from '@/src/utils/format';
import { sortUnitsAlphabetically } from '@/src/utils/metrics';
import {
  criarUnidade,
  definirUsuarioAtivo,
  ErroDeGravacao,
  salvarMetaUnidade,
} from '@/src/services/portalWrite';

interface AdminSettingsViewProps {
  role: PortalRole;
  units: UnitRecord[];
  users: UserAccessRecord[];
  attendants: AttendantRecord[];
  periodMeta: PortalPeriodMeta;
}

type SettingsTab = 'metas' | 'unidades' | 'acessos';

export function AdminSettingsView({
  role,
  units,
  users,
  attendants,
  periodMeta,
}: AdminSettingsViewProps) {
  const [tab, setTab] = useState<SettingsTab>('metas');
  const [searchMeta, setSearchMeta] = useState('');
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [draftMeta, setDraftMeta] = useState('');
  const [draftHours, setDraftHours] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Novo cadastro de unidade
  const [newName, setNewName] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newRegion, setNewRegion] = useState<UnitRecord['region']>('Interior SP');
  const [newType, setNewType] = useState<UnitType>('franquia');
  const [newMeta, setNewMeta] = useState('');
  const [newInteg, setNewInteg] = useState<IntegrationStatus>('pendente');

  if (role !== 'admin') {
    return (
      <div className="bg-white border border-[#D5DDD5] rounded-lg p-10 text-center space-y-2">
        <Lock className="w-8 h-8 text-[#991B1B] mx-auto" aria-hidden="true" />
        <h2 className="font-display font-bold text-xl text-[#114525]">
          Exclusivo do Administrador
        </h2>
        <p className="text-sm text-[#4B5D51] max-w-md mx-auto">
          Apenas o perfil Administrador pode gerenciar acessos, cadastrar unidades e alterar metas.
        </p>
      </div>
    );
  }

  const sortedUnits = sortUnitsAlphabetically(units);
  const filteredUnits = searchMeta.trim()
    ? sortedUnits.filter((u) =>
        u.name.toLowerCase().includes(searchMeta.trim().toLowerCase()),
      )
    : sortedUnits;

  const flash = (msg: string) => {
    setErro(null);
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const falhou = (e: unknown) => {
    setFeedback(null);
    setErro(e instanceof ErroDeGravacao ? e.message : 'Nao foi possivel salvar.');
  };

  const startEdit = (unit: UnitRecord) => {
    setEditingUnitId(unit.id);
    setDraftMeta(unit.metaMensal !== null ? String(unit.metaMensal) : '');
    setDraftHours(
      unit.horasDisponiveisMes !== null ? String(unit.horasDisponiveisMes) : '',
    );
  };

  const commitEdit = async (unitId: string) => {
    const parsedMeta = draftMeta.trim() === '' ? null : Number(draftMeta.replace(',', '.'));
    const parsedHours = draftHours.trim() === '' ? null : Number(draftHours.replace(',', '.'));
    if (parsedMeta !== null && (!Number.isFinite(parsedMeta) || parsedMeta < 0)) return;
    if (parsedHours !== null && (!Number.isFinite(parsedHours) || parsedHours < 0)) return;

    setSalvando(true);
    try {
      await salvarMetaUnidade(unitId, parsedMeta, parsedHours);
      setEditingUnitId(null);
      flash('Meta salva. Todos os painéis recalculam na hora, para todo mundo.');
    } catch (e) {
      falhou(e);
    } finally {
      setSalvando(false);
    }
  };

  const handleCreateUnit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    const trimmedCity = newCity.trim();
    if (!trimmedName || !trimmedCity) return;

    const id = trimmedName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (units.some((u) => u.id === id)) {
      setErro('Já existe uma unidade com esse nome.');
      return;
    }

    const parsedMeta = newMeta.trim() === '' ? null : Number(newMeta.replace(',', '.'));

    setSalvando(true);
    try {
      await criarUnidade({
        id,
        name: trimmedName,
        cityState: trimmedCity,
        region: newRegion,
        type: newType,
        metaMensal: parsedMeta !== null && Number.isFinite(parsedMeta) ? parsedMeta : null,
        faturamentoRealizado: null,
        forecastFechamento: null,
        leadsQualificados: null,
        agendados: null,
        compareceram: null,
        fecharamTratamento: null,
        receitaParticularFechada: null,
        horasDisponiveisMes: null,
        horasLivresRealizado: null,
        horasDisponiveisProx15: null,
        horasLivresProx15: null,
        integracaoBitrix: newInteg,
        ultimaAtualizacao: null,
        observacaoOperacional:
          'Unidade recém-cadastrada. Campos sem envio do Bitrix24 ou da planilha aparecem como "—".',
      });
      setNewName('');
      setNewCity('');
      setNewMeta('');
      flash(`Unidade "${trimmedName}" cadastrada.`);
    } catch (err) {
      falhou(err);
    } finally {
      setSalvando(false);
    }
  };

  const alternarAtivo = async (u: UserAccessRecord) => {
    setSalvando(true);
    try {
      await definirUsuarioAtivo(u.id, !u.active);
      flash(
        !u.active
          ? `Acesso de ${u.name} reativado.`
          : `Acesso de ${u.name} desativado. Ele não entra mais no portal.`,
      );
    } catch (e) {
      falhou(e);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#D5DDD5] rounded-lg p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-[#114525]">
            Configurações do portal
          </h2>
          <p className="text-xs text-[#4B5D51] mt-0.5">
            Alterações valem para toda a rede, na hora. Referência: {periodMeta.referenciaMes}.
          </p>
        </div>

        <div className="inline-flex items-center p-0.5 bg-[#EAEFEA] rounded border border-[#D5DDD5]">
          {(
            [
              ['metas', 'Metas do mês'],
              ['unidades', `Unidades (${units.length})`],
              ['acessos', `Acessos (${users.length})`],
            ] as Array<[SettingsTab, string]>
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-3 py-1.5 text-xs font-bold rounded transition-colors whitespace-nowrap ${
                tab === k ? 'bg-[#114525] text-white' : 'text-[#3E5043] hover:text-[#114525]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="px-4 py-2.5 bg-[#37691A]/10 border border-[#37691A]/30 rounded text-xs font-bold text-[#254E10]"
        >
          {feedback}
        </div>
      )}
      {erro && (
        <div
          role="alert"
          className="px-4 py-2.5 bg-[#FEF2F2] border border-[#DC2626]/30 rounded text-xs font-bold text-[#991B1B]"
        >
          {erro}
        </div>
      )}

      {/* ABA 1: METAS */}
      {tab === 'metas' && (
        <section className="bg-white border border-[#D5DDD5] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#D5DDD5] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="text-xs text-[#4B5D51]">
              Deixe em branco para registrar como indisponível (<strong>"—"</strong>). Digite <strong>0</strong> apenas para zero verificado.
            </div>
            <input
              type="search"
              value={searchMeta}
              onChange={(e) => setSearchMeta(e.target.value)}
              placeholder="Filtrar unidade..."
              className="px-3 py-1.5 border border-[#C7D1C8] rounded text-xs w-full sm:w-56"
            />
          </div>
          <div className="overflow-auto fc-scroll max-h-[520px]">
            <table className="w-full text-xs border-collapse min-w-[640px]">
              <thead className="sticky top-0 z-10 bg-[#EAEFEA] border-b border-[#CBD5CC] text-[#114525]">
                <tr>
                  <th scope="col" className="text-left font-bold px-4 py-2.5">Unidade</th>
                  <th scope="col" className="text-left font-bold px-3 py-2.5">Tipo</th>
                  <th scope="col" className="text-right font-bold px-3 py-2.5">Meta mensal (R$)</th>
                  <th scope="col" className="text-right font-bold px-3 py-2.5">Horas disponíveis</th>
                  <th scope="col" className="text-right font-bold px-4 py-2.5">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6ECE6]">
                {filteredUnits.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[#4B5D51]">
                      Nenhuma unidade cadastrada ainda.
                    </td>
                  </tr>
                )}
                {filteredUnits.map((u) => {
                  const isEditing = editingUnitId === u.id;
                  return (
                    <tr key={u.id} className="hover:bg-[#F8FAF8] h-[44px]">
                      <td className="px-4 py-2 font-bold text-[#142419]">{u.name}</td>
                      <td className="px-3 py-2 text-[#4B5D51]">
                        {u.type === 'propria' ? 'Própria' : 'Franquia'}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            min={0}
                            step="100"
                            value={draftMeta}
                            onChange={(e) => setDraftMeta(e.target.value)}
                            placeholder="— (vazio)"
                            className="w-28 text-right px-2 py-1 border border-[#FF980E] rounded bg-white"
                          />
                        ) : (
                          formatBRL(u.metaMensal)
                        )}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            min={0}
                            step="1"
                            value={draftHours}
                            onChange={(e) => setDraftHours(e.target.value)}
                            placeholder="— (vazio)"
                            className="w-24 text-right px-2 py-1 border border-[#FF980E] rounded bg-white"
                          />
                        ) : (
                          formatHours(u.horasDisponiveisMes)
                        )}
                      </td>
                      <td className="px-4 py-2 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={salvando}
                              onClick={() => commitEdit(u.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#37691A] text-white font-bold rounded hover:bg-[#114525] disabled:opacity-60"
                            >
                              <Save className="w-3 h-3" aria-hidden="true" />
                              Salvar
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingUnitId(null)}
                              className="px-2 py-1 text-[#4B5D51] hover:text-[#114525]"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEdit(u)}
                            className="px-2.5 py-1 border border-[#C7D1C8] rounded font-bold text-[#114525] hover:bg-[#EAEFEA]"
                          >
                            Editar meta
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ABA 2: CADASTRO DE UNIDADES */}
      {tab === 'unidades' && (
        <section className="bg-white border border-[#D5DDD5] rounded-lg p-5">
          <h3 className="font-display font-bold text-lg text-[#114525]">
            Cadastrar nova unidade
          </h3>
          <p className="text-xs text-[#4B5D51] mt-0.5 mb-4">
            A unidade entra nas tabelas em ordem alfabética, com os valores ainda sem envio aparecendo como "—".
          </p>
          <form onSubmit={handleCreateUnit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-[#114525] mb-1">Nome da unidade (bairro/cidade)</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ex.: Ribeirão Preto — Jardim Botânico"
                className="w-full px-3 py-2 border border-[#C7D1C8] rounded bg-white text-sm min-h-[40px]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#114525] mb-1">Cidade / UF</label>
              <input
                type="text"
                required
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                placeholder="Ex.: Ribeirão Preto / SP"
                className="w-full px-3 py-2 border border-[#C7D1C8] rounded bg-white text-sm min-h-[40px]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#114525] mb-1">Região</label>
              <select
                value={newRegion}
                onChange={(e) => setNewRegion(e.target.value as UnitRecord['region'])}
                className="w-full px-3 py-2 border border-[#C7D1C8] rounded bg-white text-sm min-h-[40px]"
              >
                <option value="Grande SP">Grande SP</option>
                <option value="Interior SP">Interior SP</option>
                <option value="Sul">Sul</option>
                <option value="Sudeste">Sudeste</option>
                <option value="Centro-Oeste">Centro-Oeste</option>
                <option value="Nordeste">Nordeste</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-[#114525] mb-1">Modelo de operação</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as UnitType)}
                className="w-full px-3 py-2 border border-[#C7D1C8] rounded bg-white text-sm min-h-[40px]"
              >
                <option value="franquia">Franquia (sem semáforo)</option>
                <option value="propria">Unidade própria (com semáforo)</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-[#114525] mb-1">Meta inicial (opcional, R$)</label>
              <input
                type="number"
                min={0}
                value={newMeta}
                onChange={(e) => setNewMeta(e.target.value)}
                placeholder='Vazio = "—"'
                className="w-full px-3 py-2 border border-[#C7D1C8] rounded bg-white text-sm min-h-[40px]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#114525] mb-1">Integração Bitrix24</label>
              <select
                value={newInteg}
                onChange={(e) => setNewInteg(e.target.value as IntegrationStatus)}
                className="w-full px-3 py-2 border border-[#C7D1C8] rounded bg-white text-sm min-h-[40px]"
              >
                <option value="pendente">Pendente</option>
                <option value="parcial">Parcial</option>
                <option value="integrado">Integrado</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3 pt-1">
              <button
                type="submit"
                disabled={salvando}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#FF980E] hover:bg-[#E58709] disabled:opacity-60 text-[#114525] font-bold text-sm rounded transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Cadastrar unidade
              </button>
            </div>
          </form>
        </section>
      )}

      {/* ABA 3: GESTÃO DE ACESSOS */}
      {tab === 'acessos' && (
        <div className="space-y-5">
          <section className="bg-white border border-[#D5DDD5] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 bg-[#114525] text-white">
              <h3 className="font-display font-bold text-base sm:text-lg">
                Quem tem acesso ao portal
              </h3>
            </div>
            <div className="overflow-x-auto fc-scroll">
              <table className="w-full text-xs border-collapse min-w-[660px]">
                <thead className="bg-[#EAEFEA] border-b border-[#CBD5CC] text-[#114525]">
                  <tr>
                    <th scope="col" className="text-left font-bold px-4 py-2.5">Nome</th>
                    <th scope="col" className="text-left font-bold px-3 py-2.5">E-mail</th>
                    <th scope="col" className="text-left font-bold px-3 py-2.5">Perfil</th>
                    <th scope="col" className="text-left font-bold px-3 py-2.5">Escopo</th>
                    <th scope="col" className="text-left font-bold px-3 py-2.5">Último acesso</th>
                    <th scope="col" className="text-right font-bold px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6ECE6]">
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-[#4B5D51]">
                        Nenhum acesso cadastrado ainda.
                      </td>
                    </tr>
                  )}
                  {users.map((u) => {
                    const scopeLabel =
                      u.role === 'franquia'
                        ? units.find((un) => un.id === u.unitId)?.name ?? 'Sem unidade'
                        : u.role === 'atendimento'
                          ? attendants.find((a) => a.id === u.attendantId)?.label ?? 'Sem operador'
                          : 'Rede completa';

                    return (
                      <tr key={u.id} className="hover:bg-[#F8FAF8] h-[42px]">
                        <td className="px-4 py-2 font-bold text-[#142419]">{u.name}</td>
                        <td className="px-3 py-2 text-[#4B5D51]">{u.email}</td>
                        <td className="px-3 py-2 font-bold text-[#114525]">{ROLE_METAS[u.role].label}</td>
                        <td className="px-3 py-2 text-[#4B5D51]">{scopeLabel}</td>
                        <td className="px-3 py-2 tabular-nums text-[#4B5D51]">{u.lastAccess ?? MISSING_LABEL}</td>
                        <td className="px-4 py-2 text-right">
                          <button
                            type="button"
                            disabled={salvando}
                            onClick={() => alternarAtivo(u)}
                            className={`px-2.5 py-1 border rounded font-bold text-[11px] disabled:opacity-60 ${
                              u.active
                                ? 'border-[#37691A]/40 text-[#254E10] bg-[#37691A]/10'
                                : 'border-[#CBD5CC] text-[#4B5D51] bg-[#EAEFEA]'
                            }`}
                          >
                            {u.active ? 'Ativo' : 'Inativo'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="bg-white border border-[#D5DDD5] rounded-lg p-5">
            <h3 className="font-display font-bold text-lg text-[#114525]">
              Liberar um acesso novo
            </h3>
            <div className="mt-3 flex gap-3 text-xs text-[#3E5043] bg-[#F8FAF8] border border-[#D5DDD5] rounded p-4">
              <Info className="w-4 h-4 shrink-0 text-[#37691A] mt-0.5" aria-hidden="true" />
              <div className="space-y-2 leading-relaxed">
                <p>
                  Criar uma senha de login é feito no console do Firebase, não
                  aqui — é o que mantém a senha fora do alcance do portal.
                </p>
                <p>São dois passos:</p>
                <ol className="list-decimal ml-4 space-y-1">
                  <li>
                    No Firebase, em <strong>Authentication → Usuários</strong>,
                    clique em <strong>Adicionar usuário</strong> com o e-mail da
                    pessoa e uma senha provisória. Copie o <strong>UID</strong>.
                  </li>
                  <li>
                    Em <strong>Firestore → usuarios</strong>, crie um documento
                    com esse UID e os campos <code>name</code>,{' '}
                    <code>email</code>, <code>role</code> e{' '}
                    <code>active: true</code>. Para franquia, acrescente{' '}
                    <code>unitId</code>; para atendimento, <code>attendantId</code>.
                  </li>
                </ol>
                <p>
                  Feito isso, a pessoa aparece na lista acima e você liga ou
                  desliga o acesso dela por aqui.
                </p>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
