/**
 * Autenticacao do Portal de Gestao Fisio Care Pet.
 *
 * Login unico por e-mail e senha. O perfil (admin, gestor, franquia,
 * atendimento) nao vem do navegador: e lido do documento usuarios/{uid}
 * no Firestore, e as regras do servidor usam esse mesmo documento para
 * decidir o que cada um pode ler. Trocar o perfil no front nao da acesso
 * a nada: o dado simplesmente nao e entregue.
 */
import {
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/src/services/firebase';
import type { PortalRole, UserAccessRecord } from '@/src/types/portal';

export interface SessaoPortal {
  uid: string;
  perfil: UserAccessRecord;
}

/** Mensagens de erro em portugues, sem revelar se o e-mail existe. */
function traduzErro(codigo: string): string {
  switch (codigo) {
    case 'auth/invalid-email':
      return 'E-mail invalido.';
    case 'auth/user-disabled':
      return 'Este acesso foi desativado. Procure o administrador.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou senha incorretos.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas. Aguarde alguns minutos.';
    case 'auth/network-request-failed':
      return 'Sem conexao. Verifique a internet.';
    default:
      return 'Nao foi possivel entrar. Tente novamente.';
  }
}

export class ErroDeAcesso extends Error {}

/** Le o cadastro do usuario logado. Sem cadastro ativo, nao ha acesso. */
export async function carregarPerfil(user: User): Promise<UserAccessRecord> {
  const snap = await getDoc(doc(db, 'usuarios', user.uid));

  if (!snap.exists()) {
    await fbSignOut(auth);
    throw new ErroDeAcesso(
      'Seu e-mail nao tem cadastro no portal. Procure o administrador.',
    );
  }

  const dados = snap.data() as Omit<UserAccessRecord, 'id'>;

  if (!dados.active) {
    await fbSignOut(auth);
    throw new ErroDeAcesso('Este acesso esta desativado. Procure o administrador.');
  }

  return { ...dados, id: user.uid };
}

export async function entrar(email: string, senha: string): Promise<SessaoPortal> {
  let user: User;
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), senha);
    user = cred.user;
  } catch (e) {
    const codigo = (e as { code?: string }).code ?? '';
    throw new ErroDeAcesso(traduzErro(codigo));
  }

  const perfil = await carregarPerfil(user);

  // Registra o ultimo acesso. Falha aqui nao impede de entrar.
  try {
    await updateDoc(doc(db, 'usuarios', user.uid), {
      lastAccessAt: serverTimestamp(),
    });
  } catch {
    // sem ruido
  }

  return { uid: user.uid, perfil };
}

export async function sair(): Promise<void> {
  await fbSignOut(auth);
}

export async function enviarRedefinicaoDeSenha(email: string): Promise<void> {
  // Nao informa se o e-mail existe: evita descobrir quem tem acesso.
  try {
    await sendPasswordResetEmail(auth, email.trim());
  } catch {
    // silencio proposital
  }
}

/**
 * Observa a sessao. Devolve a funcao de cancelamento.
 * Chamado uma vez na raiz do app.
 */
export function observarSessao(
  aoMudar: (sessao: SessaoPortal | null) => void,
  aoFalhar: (mensagem: string) => void,
): () => void {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      aoMudar(null);
      return;
    }
    try {
      const perfil = await carregarPerfil(user);
      aoMudar({ uid: user.uid, perfil });
    } catch (e) {
      aoMudar(null);
      aoFalhar(e instanceof Error ? e.message : 'Falha ao carregar o acesso.');
    }
  });
}

/** Telas permitidas por perfil. Espelha o firestore.rules; nao substitui. */
export const ROTAS_POR_PERFIL: Record<PortalRole, string[]> = {
  admin: ['resumo', 'unidade', 'atendimento', 'vacancia', 'midia', 'premiacao', 'configuracoes'],
  gestor: ['resumo', 'unidade', 'atendimento', 'vacancia', 'midia', 'premiacao'],
  franquia: ['unidade'],
  atendimento: ['atendimento'],
};
