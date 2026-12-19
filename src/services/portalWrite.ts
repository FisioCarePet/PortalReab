/**
 * Escritas do Portal de Gestao Fisio Care Pet.
 *
 * Tudo aqui so passa se o firestore.rules deixar — e ele so deixa para o
 * perfil admin. Se um gestor tentar, o Firestore recusa e a funcao lanca
 * erro. Nao ha caminho pelo navegador que contorne isso.
 */
import {
  collection,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '@/src/services/firebase';
import type { UnitRecord } from '@/src/types/portal';

export class ErroDeGravacao extends Error {}

function traduz(e: unknown): never {
  const codigo = (e as { code?: string }).code ?? '';
  if (codigo === 'permission-denied') {
    throw new ErroDeGravacao(
      'Seu perfil nao tem permissao para esta alteracao.',
    );
  }
  if (codigo === 'unavailable') {
    throw new ErroDeGravacao('Sem conexao com o banco. Tente de novo.');
  }
  throw new ErroDeGravacao('Nao foi possivel salvar. Tente de novo.');
}

/**
 * Grava meta mensal e horas disponiveis de uma unidade.
 * null significa indisponivel e e gravado como null de proposito:
 * o portal mostra "—", nunca zero.
 */
export async function salvarMetaUnidade(
  unitId: string,
  metaMensal: number | null,
  horasDisponiveisMes: number | null,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'unidades', unitId), {
      metaMensal,
      horasDisponiveisMes,
      atualizadoEm: serverTimestamp(),
    });
  } catch (e) {
    traduz(e);
  }
}

/** Cria a unidade com o id informado. Campos sem dado entram como null. */
export async function criarUnidade(unidade: UnitRecord): Promise<void> {
  const { id, ...dados } = unidade;
  try {
    await setDoc(doc(collection(db, 'unidades'), id), {
      ...dados,
      criadoEm: serverTimestamp(),
    });
  } catch (e) {
    traduz(e);
  }
}

/** Liga ou desliga um acesso. O login continua existindo; o portal e que recusa. */
export async function definirUsuarioAtivo(
  userId: string,
  ativo: boolean,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'usuarios', userId), { active: ativo });
  } catch (e) {
    traduz(e);
  }
}
