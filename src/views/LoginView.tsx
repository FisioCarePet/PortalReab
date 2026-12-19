import { useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import type { UserAccessRecord } from '@/src/types/portal';
import { ROLE_METAS } from '@/src/services/dataSource';
import { BrandMark } from '@/src/components/BrandMark';

interface LoginViewProps {
  users: UserAccessRecord[];
  onLoginUser: (userId: string) => void;
}

export function LoginView({ users, onLoginUser }: LoginViewProps) {
  const [selectedUserId, setSelectedUserId] = useState(
    users.find((u) => u.role === 'gestor')?.id ?? users[0]?.id ?? '',
  );
  const [emailInput, setEmailInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeUsers = users.filter((u) => u.active);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (emailInput.trim()) {
      const found = activeUsers.find(
        (u) => u.email.toLowerCase() === emailInput.trim().toLowerCase(),
      );
      if (!found) {
        setErrorMsg('E-mail não encontrado ou inativo. Selecione um dos perfis de demonstração ao lado.');
        return;
      }
      onLoginUser(found.id);
      return;
    }
    if (selectedUserId) {
      onLoginUser(selectedUserId);
    }
  };

  return (
    <div className="min-h-screen bg-[#114525] flex flex-col justify-center px-4 py-10">
      <div className="w-full max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 bg-white rounded-xl overflow-hidden shadow-2xl border border-white/10">
        {/* Left brand panel */}
        <div className="md:col-span-5 bg-[#0C331B] text-white p-7 sm:p-8 flex flex-col justify-between gap-8">
          <div>
            <BrandMark inverted />
            <h1 className="font-display font-bold text-3xl leading-tight mt-8 text-white">
              Portal de Gestão da Rede
            </h1>
            <p className="text-sm text-white/80 mt-3 leading-relaxed">
              Login único com redirecionamento automático para a tela inicial de cada perfil operacional.
            </p>
          </div>

          <dl className="space-y-2.5 pt-5 border-t border-white/15 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-white/65">Unidades na rede</dt>
              <dd className="font-bold text-white tabular-nums">75 (próprias e franquias)</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-white/65">Dados pessoais de clientes</dt>
              <dd className="font-bold text-[#FF980E]">Não exibidos</dd>
            </div>
          </dl>
        </div>

        {/* Right login form */}
        <div className="md:col-span-7 p-7 sm:p-9 flex flex-col justify-center">
          <h2 className="font-display font-bold text-2xl text-[#114525]">
            Entrar no portal
          </h2>
          <p className="text-xs text-[#4B5D51] mt-1">
            Escolha um dos 4 perfis de demonstração ou informe seu e-mail corporativo cadastrado.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="login-email" className="block text-xs font-bold text-[#114525] mb-1">
                E-mail corporativo (opcional na demonstração)
              </label>
              <input
                id="login-email"
                type="email"
                value={emailInput}
                onChange={(e) => {
                  setEmailInput(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="ex.: marketing@fisiocarepet.com.br"
                className="w-full px-3 py-2.5 border border-[#C7D1C8] rounded text-sm text-[#142419] min-h-[42px]"
              />
              {errorMsg && (
                <p className="text-xs text-[#991B1B] mt-1">{errorMsg}</p>
              )}
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-bold text-[#114525]">
                Ou selecione um perfil de acesso:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(['admin', 'gestor', 'franquia', 'atendimento'] as const)
                  .map((r) => activeUsers.find((u) => u.role === r))
                  .filter((u): u is UserAccessRecord => Boolean(u))
                  .map((u) => {
                  const meta = ROLE_METAS[u.role];
                  const selected = selectedUserId === u.id && !emailInput.trim();
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setEmailInput('');
                        setSelectedUserId(u.id);
                        setErrorMsg(null);
                      }}
                      className={`text-left p-3 border rounded-lg transition-colors ${
                        selected
                          ? 'border-[#37691A] bg-[#F1F6F1]'
                          : 'border-[#D5DDD5] bg-white hover:bg-[#F8FAF8]'
                      }`}
                    >
                      <div className="text-xs font-bold text-[#114525]">
                        {meta.label}
                      </div>
                      <div className="text-[11px] text-[#4B5D51] truncate mt-0.5">
                        {u.name}
                      </div>
                      <div className="text-[11px] text-[#6B7E70] leading-snug mt-1">
                        {meta.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#FF980E] hover:bg-[#E58709] text-[#114525] font-bold text-sm rounded transition-colors min-h-[44px]"
            >
              <span>Acessar portal</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
