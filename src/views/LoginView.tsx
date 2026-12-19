import { useState, type FormEvent } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import { BrandMark } from '@/src/components/BrandMark';
import { entrar, enviarRedefinicaoDeSenha, ErroDeAcesso } from '@/src/services/auth';

interface LoginViewProps {
  /** Chamado quando a sessao e aberta com sucesso. */
  onEntrou: () => void;
}

export function LoginView({ onEntrou }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro(null);
    setAviso(null);

    if (!email.trim() || !senha) {
      setErro('Informe e-mail e senha.');
      return;
    }

    setCarregando(true);
    try {
      await entrar(email, senha);
      onEntrou();
    } catch (err) {
      setErro(
        err instanceof ErroDeAcesso
          ? err.message
          : 'Nao foi possivel entrar. Tente novamente.',
      );
    } finally {
      setCarregando(false);
    }
  };

  const handleEsqueciSenha = async () => {
    setErro(null);
    if (!email.trim()) {
      setErro('Escreva seu e-mail acima para receber o link de redefinicao.');
      return;
    }
    await enviarRedefinicaoDeSenha(email);
    setAviso(
      'Se este e-mail tiver acesso ao portal, o link de redefinicao chega em instantes.',
    );
  };

  return (
    <div className="min-h-screen bg-[#114525] flex flex-col justify-center px-4 py-10">
      <div className="w-full max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 bg-white rounded-xl overflow-hidden shadow-2xl border border-white/10">
        {/* Painel da marca */}
        <div className="md:col-span-5 bg-[#0C331B] text-white p-7 sm:p-8 flex flex-col justify-between gap-8">
          <div>
            <BrandMark inverted />
            <h1 className="font-display font-bold text-3xl leading-tight mt-8 text-white">
              Portal de Gestão da Rede
            </h1>
            <p className="text-sm text-white/80 mt-3 leading-relaxed">
              Cada perfil entra direto na sua tela e enxerga apenas o que lhe
              compete.
            </p>
          </div>

          <dl className="space-y-2.5 pt-5 border-t border-white/15 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-white/65">Unidades na rede</dt>
              <dd className="font-bold text-white tabular-nums">
                75 (próprias e franquias)
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-white/65">Dados pessoais de clientes</dt>
              <dd className="font-bold text-[#FF980E]">Não exibidos</dd>
            </div>
          </dl>
        </div>

        {/* Formulário */}
        <div className="md:col-span-7 p-7 sm:p-9 flex flex-col justify-center">
          <h2 className="font-display font-bold text-2xl text-[#114525]">
            Entrar no portal
          </h2>
          <p className="text-xs text-[#4B5D51] mt-1">
            Use o e-mail cadastrado pelo administrador da rede.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-bold text-[#114525] mb-1"
              >
                E-mail
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErro(null);
                }}
                className="w-full px-3 py-2.5 border border-[#C7D1C8] rounded text-sm text-[#142419] min-h-[42px] focus:border-[#FF980E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="login-senha"
                className="block text-xs font-bold text-[#114525] mb-1"
              >
                Senha
              </label>
              <input
                id="login-senha"
                type="password"
                autoComplete="current-password"
                value={senha}
                onChange={(e) => {
                  setSenha(e.target.value);
                  setErro(null);
                }}
                className="w-full px-3 py-2.5 border border-[#C7D1C8] rounded text-sm text-[#142419] min-h-[42px] focus:border-[#FF980E] focus:outline-none"
              />
            </div>

            {erro && (
              <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#DC2626]/25 rounded px-3 py-2">
                {erro}
              </p>
            )}
            {aviso && (
              <p className="text-xs text-[#254E10] bg-[#F1F6F1] border border-[#37691A]/25 rounded px-3 py-2">
                {aviso}
              </p>
            )}

            <button
              type="submit"
              disabled={carregando}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#FF980E] hover:bg-[#E58709] disabled:opacity-60 text-[#114525] font-bold text-sm rounded transition-colors min-h-[44px]"
            >
              {carregando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Entrando…</span>
                </>
              ) : (
                <>
                  <span>Acessar portal</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleEsqueciSenha}
              className="w-full text-xs text-[#37691A] hover:text-[#114525] font-bold"
            >
              Esqueci minha senha
            </button>
          </form>

          <p className="text-[11px] text-[#6B7E70] mt-6 leading-snug">
            O acesso é individual. Se você não tem cadastro, procure o
            administrador da rede.
          </p>
        </div>
      </div>
    </div>
  );
}
