import { listarUsuarios, salvarUsuario, excluirUsuarioFirestore, formatarData } from "./usuarios-dados.js";
import { cargosDoUsuario, temCargo, criarContaUsuario } from "./auth.js";
import { withLoading } from "./loading.js";
import { collection, query, orderBy, documentId } from "./operacoes-banco.js";
import { db } from "./firebase-config.js";
import { criarPaginador, montarPaginacao } from "./paginacao.js";

const paginasUsuarios = criarPaginador();
let _dadosUsuario = null;
let _painelAdminAtual = "usuarios";

export function iniciarAdmin(usuario, dadosUsuario) {
  _dadosUsuario = dadosUsuario;
  document.addEventListener("navegacao", (evento) => {
    if (evento.detail.page !== "admin") return;
    if (!temCargo(_dadosUsuario, "admin")) {
      window.navegar?.("listas-escolares");
      window.mostrarToast?.("Acesso restrito a administradores.", "error");
      return;
    }
    trocarPainelAdmin("usuarios");
  });
  document.getElementById("btnNovoUsuario")?.addEventListener("click", abrirModalNovoUsuario);
  document.querySelectorAll(".admin-menu-item[data-admin-panel]").forEach((botao) => {
    botao.addEventListener("click", () => trocarPainelAdmin(botao.dataset.adminPanel));
  });
}

function escHtml(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, (caractere) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[caractere]);
}
// LISTAR USUÁRIOS
// ================================================================
async function carregarUsuarios(estado = null) {
  const tbody = document.getElementById("tbodyUsuarios");
  tbody.innerHTML = `<tr><td colspan="5" class="loading-cell">Carregando usuários...</td></tr>`;

  let resultado;
  try {
    if (!estado?.itens)
      estado = await paginasUsuarios.iniciar(
        query(collection(db, "usuarios"), orderBy(documentId())),
      );
    resultado = { sucesso: true, usuarios: estado.itens };
    montarPaginacao(tbody, estado, async (delta) =>
      carregarUsuarios(delta ? await paginasUsuarios.mover(delta) : null),
    );
  } catch (e) {
    resultado = { sucesso: false, erro: e.message };
  }

  if (!resultado.sucesso) {
    tbody.innerHTML = `<tr><td colspan="5" class="loading-cell">Erro ao carregar usuários.</td></tr>`;
    return;
  }

  const { usuarios } = resultado;

  if (usuarios.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-cell">Nenhum usuário cadastrado.</td></tr>`;
    return;
  }

  tbody.innerHTML = usuarios
    .map(
      (u) => `
    <tr>
      <td>
        <div style="display:flex;align-items:center;gap:10px">
          <div style="width:34px;height:34px;border-radius:50%;background:var(--blue-100);
            color:var(--blue-700);display:flex;align-items:center;justify-content:center;
            font-weight:700;font-size:13px;flex-shrink:0">
            ${escHtml((u.nome || u.email || "?").charAt(0).toUpperCase())}
          </div>
          <strong>${escHtml(u.nome || "Sem nome")}</strong>
        </div>
      </td>
      <td>${escHtml(u.email || "—")}</td>
      <td>${roleBadge(u)}</td>
      <td>${formatarData(u.ultimoAcesso)}</td>
      <td class="col-right">
        <div style="display:flex;gap:5px;justify-content:flex-end">
          <button class="btn-action btn-action--edit" onclick="window.editarUsuarioById('${u.id}')">
            <svg viewBox="0 0 20 20" fill="currentColor"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z"/></svg>
            Editar
          </button>
          <button class="btn-action btn-action--delete" onclick="window.excluirUsuarioById('${u.id}', '${escHtml(u.nome || u.email || "")}')">
            <svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd"/></svg>
            Excluir
          </button>
        </div>
      </td>
    </tr>
  `,
    )
    .join("");

  // Expor globalmente
  window.editarUsuarioById = (id) => {
    const u = resultado.usuarios.find((u) => u.id === id);
    if (u) abrirModalEditarUsuario(u);
  };

  window.excluirUsuarioById = (id, nome) => confirmarExclusaoUsuario(id, nome);
}

// ================================================================
// CRIAR USUÁRIO
// ================================================================
function abrirModalNovoUsuario() {
  window.abrirModal?.(
    "Novo Usuário",
    `<div class="form-usuario">
      <div class="field">
        <label class="field-label" for="novoNome">Nome completo *</label>
        <input class="field-input--plain" type="text" id="novoNome" placeholder="Nome do usuário" autocomplete="off" />
      </div>
      <div class="field">
        <label class="field-label" for="novoEmail">E-mail *</label>
        <input class="field-input--plain" type="email" id="novoEmail" placeholder="email@exemplo.com" autocomplete="off" />
      </div>
      <div class="field">
        <label class="field-label" for="novaSenha">Senha provisória *</label>
        <input class="field-input--plain" type="password" id="novaSenha" placeholder="Mínimo 6 caracteres" autocomplete="new-password" />
      </div>
      <div class="field">
        <span class="field-label" id="novoUsuarioCargosLabel">Cargos * <span style="font-weight:400;color:var(--gray-500)">(pode marcar mais de um)</span></span>
        <div class="form-usuario-cargos" role="group" aria-labelledby="novoUsuarioCargosLabel"><label class="checkbox-cargo"><input type="checkbox" name="novoCargo" value="user" checked /> Usuário</label><label class="checkbox-cargo"><input type="checkbox" name="novoCargo" value="admin" /> Administrador</label></div>
      </div>
      <div id="erroNovoUsuario" style="color:#991B1B;font-size:13px;background:#FEF2F2;
        padding:10px;border-radius:8px;display:none;border:1px solid #FECACA"></div>
    </div>`,
    `<button class="btn-ghost" onclick="window.fecharModal()">Cancelar</button>
     <button class="btn-primary" id="btnConfirmarNovoUsuario">Criar Usuário</button>`,
  );

  document
    .getElementById("btnConfirmarNovoUsuario")
    ?.addEventListener("click", criarNovoUsuario);
}

async function criarNovoUsuario() {
  if (document.getElementById("btnConfirmarNovoUsuario")?.disabled) return;
  const nome = document.getElementById("novoNome")?.value.trim();
  const email = document.getElementById("novoEmail")?.value.trim();
  const senha = document.getElementById("novaSenha")?.value;
  const roles = Array.from(
    document.querySelectorAll('input[name="novoCargo"]:checked'),
  ).map((el) => el.value);
  const erroEl = document.getElementById("erroNovoUsuario");

  erroEl.style.display = "none";

  if (!nome || !email || !senha) {
    erroEl.textContent = "Preencha todos os campos obrigatórios.";
    erroEl.style.display = "block";
    return;
  }

  if (roles.length === 0) {
    erroEl.textContent = "Selecione ao menos um cargo.";
    erroEl.style.display = "block";
    return;
  }

  const btn = document.getElementById("btnConfirmarNovoUsuario");
  btn.disabled = true;
  btn.textContent = "Criando...";

  try {
    // Reutiliza a conta já criada se somente a gravação do perfil precisar de nova tentativa.
    const uid =
      btn.dataset.uidCriado ||
      (
        await withLoading(
          () => criarContaUsuario(email, senha),
          "Criando usuário",
        )
      ).uid;
    btn.dataset.uidCriado = uid;
    document.getElementById("novoEmail").readOnly = true;
    document.getElementById("novaSenha").readOnly = true;

    // Salvar no Firestore
    const resultado = await salvarUsuario(uid, {
      nome,
      email,
      roles,
      role: roles[0],
      uid,
    });
    if (!resultado.sucesso)
      throw Object.assign(
        new Error(
          "A conta foi criada, mas o perfil não foi salvo. Confira a conexão e clique novamente em Criar Usuário para concluir.",
        ),
        { mensagemUsuario: true },
      );

    window.fecharModal?.();
    window.mostrarToast?.(`Usuário "${nome}" criado com sucesso!`, "success");
    carregarUsuarios();
  } catch (err) {
    erroEl.textContent = err.mensagemUsuario
      ? err.message
      : traduzirErro(err.code);
    erroEl.style.display = "block";
    btn.disabled = false;
    btn.textContent = "Criar Usuário";
  }
}

// ================================================================
// EDITAR USUÁRIO
// ================================================================
function abrirModalEditarUsuario(usuario) {
  const cargosAtuais = cargosDoUsuario(usuario);
  window.abrirModal?.(
    "Editar Usuário",
    `<div class="form-usuario">
      <div class="field">
        <label class="field-label" for="editNome">Nome completo</label>
        <input class="field-input--plain" type="text" id="editNome" value="${escHtml(usuario.nome || "")}" autocomplete="off" />
      </div>
      <div class="field">
        <label class="field-label" for="editEmail">E-mail</label>
        <input class="field-input--plain" type="email" id="editEmail" value="${escHtml(usuario.email || "")}" disabled
          style="opacity:0.6;cursor:not-allowed" autocomplete="off" />
      </div>
      <div class="field">
        <span class="field-label" id="editUsuarioCargosLabel">Cargos <span style="font-weight:400;color:var(--gray-500)">(pode marcar mais de um)</span></span>
        <div class="form-usuario-cargos" role="group" aria-labelledby="editUsuarioCargosLabel"><label class="checkbox-cargo"><input type="checkbox" name="editCargo" value="user" ${cargosAtuais.includes("user") ? "checked" : ""} /> Usuário</label><label class="checkbox-cargo"><input type="checkbox" name="editCargo" value="admin" ${cargosAtuais.includes("admin") ? "checked" : ""} /> Administrador</label></div>
      </div>
      <div id="erroEditarUsuario" style="color:#991B1B;font-size:13px;background:#FEF2F2;
        padding:10px;border-radius:8px;display:none;border:1px solid #FECACA"></div>
    </div>`,
    `<button class="btn-ghost" onclick="window.fecharModal()">Cancelar</button>
     <button class="btn-primary" id="btnConfirmarEdicao">Salvar Alterações</button>`,
  );

  document
    .getElementById("btnConfirmarEdicao")
    ?.addEventListener("click", async () => {
      const nome = document.getElementById("editNome")?.value.trim();
      const roles = Array.from(
        document.querySelectorAll('input[name="editCargo"]:checked'),
      ).map((el) => el.value);
      const erroEl = document.getElementById("erroEditarUsuario");

      if (!nome) {
        erroEl.textContent = "Informe o nome do usuário.";
        erroEl.style.display = "block";
        return;
      }

      if (roles.length === 0) {
        erroEl.textContent = "Selecione ao menos um cargo.";
        erroEl.style.display = "block";
        return;
      }

      const btn = document.getElementById("btnConfirmarEdicao");
      btn.disabled = true;
      btn.textContent = "Salvando...";

      const resultado = await salvarUsuario(usuario.id, {
        nome,
        roles,
        role: roles[0],
      });

      if (resultado.sucesso) {
        window.fecharModal?.();
        window.mostrarToast?.("Usuário atualizado com sucesso!", "success");
        carregarUsuarios();
      } else {
        erroEl.textContent = "Erro ao salvar: " + resultado.erro;
        erroEl.style.display = "block";
        btn.disabled = false;
        btn.textContent = "Salvar Alterações";
      }
    });
}

// ================================================================
// EXCLUIR USUÁRIO
// ================================================================
function confirmarExclusaoUsuario(id, nome) {
  window.abrirModal?.(
    "Excluir Usuário",
    `<div class="delete-warning">
      <strong>⚠ Atenção!</strong>
      Você está prestes a remover o usuário <strong>${escHtml(nome)}</strong> do Firestore.<br><br>
      <em>Nota: Para revogar acesso completamente, remova também o usuário no Firebase Authentication Console.</em>
    </div>`,
    `<button class="btn-ghost" onclick="window.fecharModal()">Cancelar</button>
     <button class="btn-danger" id="confirmarExcluirUser">Excluir Usuário</button>`,
  );

  document
    .getElementById("confirmarExcluirUser")
    ?.addEventListener("click", async () => {
      const resultado = await excluirUsuarioFirestore(id);
      window.fecharModal?.();

      if (resultado.sucesso) {
        window.mostrarToast?.("Usuário removido do sistema.", "success");
        carregarUsuarios();
      } else {
        window.mostrarToast?.("Erro ao excluir: " + resultado.erro, "error");
      }
    });
}

// ================================================================
// MENU DE SEÇÕES DA ADMINISTRAÇÃO
// ================================================================
const PAINEIS_ADMIN = {
  usuarios: "adminPanelUsuarios",
};

const TITULOS_ADMIN = {
  usuarios: "Usuários do Sistema",
};

function trocarPainelAdmin(painelId) {
  if (!PAINEIS_ADMIN[painelId]) painelId = "usuarios";
  _painelAdminAtual = painelId;
  if (painelId === "usuarios") carregarUsuarios();
  document.querySelectorAll(".admin-menu-item").forEach((btn) => {
    btn.classList.toggle(
      "admin-menu-item--ativo",
      btn.dataset.adminPanel === painelId,
    );
  });
  Object.entries(PAINEIS_ADMIN).forEach(([chave, elId]) => {
    document
      .getElementById(elId)
      ?.classList.toggle("admin-panel--ativo", chave === painelId);
  });
  const tituloEl = document.getElementById("adminPanelAtualTitulo");
  if (tituloEl) tituloEl.textContent = TITULOS_ADMIN[painelId] || "";
  // Botão "Novo Usuário" só aparece na seção de Usuários
  const btnNovo = document.getElementById("btnNovoUsuario");
  if (btnNovo) btnNovo.style.display = painelId === "usuarios" ? "" : "none";

}

// ================================================================
// UTILITÁRIOS
// ================================================================
function roleBadge(usuario) {
  const cargos = cargosDoUsuario(usuario);
  const rotulos = {
    admin: "Administrador",
    gestor_escalas: "Gestor de escalas",
    vendedor: "Vendedor",
    operador_caixa: "Operador de caixa",
    operador_os: "Operador de OS",
    painel_os: "Painel de OS",
    user: "Usuário",
  };
  const classes = {
    admin: "role-badge--admin",
    vendedor: "role-badge--vendedor",
    user: "role-badge--user",
  };
  return cargos
    .map(
      (c) =>
        `<span class="role-badge ${classes[c] || "role-badge--user"}">${rotulos[c] || c}</span>`,
    )
    .join(" ");
}

function traduzirErro(codigo) {
  const erros = {
    "auth/email-already-in-use": "E-mail já cadastrado.",
    "auth/invalid-email": "E-mail inválido.",
    "auth/weak-password": "Senha fraca. Use ao menos 6 caracteres.",
    "auth/operation-not-allowed": "Operação não permitida.",
  };
  return erros[codigo] || "Erro inesperado. Tente novamente.";
}

// ================================================================
