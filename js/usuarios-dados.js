import { collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc } from "./operacoes-banco.js";
import { db } from "./firebase-config.js";

const COLECAO_USUARIOS = "usuarios";

export async function salvarUsuario(uid, dados) {
  try {
    await setDoc(
      doc(db, COLECAO_USUARIOS, uid),
      { ...dados, updatedAt: serverTimestamp() },
      { merge: true },
    );
    return { sucesso: true };
  } catch (erro) {
    console.error("Erro ao salvar usuário:", erro);
    return { sucesso: false, erro: erro.message };
  }
}

export async function listarUsuarios() {
  try {
    const snapshot = await getDocs(collection(db, COLECAO_USUARIOS));
    return {
      sucesso: true,
      usuarios: snapshot.docs.map((documento) => ({
        id: documento.id,
        ...documento.data(),
      })),
    };
  } catch (erro) {
    console.error("Erro ao listar usuários:", erro);
    return { sucesso: false, usuarios: [], erro: erro.message };
  }
}

export async function excluirUsuarioFirestore(uid) {
  try {
    await deleteDoc(doc(db, COLECAO_USUARIOS, uid));
    return { sucesso: true };
  } catch (erro) {
    console.error("Erro ao excluir usuário:", erro);
    return { sucesso: false, erro: erro.message };
  }
}

export function formatarData(timestamp) {
  if (!timestamp) return "—";
  const data = timestamp?.toDate?.() || new Date(timestamp);
  return data.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
