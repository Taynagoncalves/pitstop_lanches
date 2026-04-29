const lista = document.getElementById("listaCategorias");
const btn = document.getElementById("btnCriar");
const selectGrupoAdicional = document.getElementById("grupoAdicional");
const selectTemAdicional = document.getElementById("temAdicional");

let categorias = [];

// CARREGAR GRUPOS
async function carregarGruposAdicionais() {
  const resposta = await fetch("/grupos-adicionais");
  const grupos = await resposta.json();

  selectGrupoAdicional.innerHTML = '<option value="">Selecione o grupo</option>';

  grupos.forEach((grupo) => {
    const option = document.createElement("option");
    option.value = grupo.id;
    option.textContent = grupo.nome;
    selectGrupoAdicional.appendChild(option);
  });
}

// CARREGAR CATEGORIAS
async function carregarCategorias() {
  const resposta = await fetch("/categorias");
  categorias = await resposta.json();

  lista.innerHTML = "";

  categorias.forEach((cat) => {
    lista.innerHTML += `
      <div class="item-categoria ${cat.ativo === 0 ? "categoria-inativa" : ""}">
        <span>${cat.nome}</span>
        <span>${cat.contem_adicionais ? "Sim" : "Não"}</span>
        <span>${cat.grupo_nome || "-"}</span>

        <div class="acoes">
          <button class="btn-visibilidade ${cat.ativo ? "visivel" : "oculto"}" onclick="alterarStatusCategoria(${cat.id}, ${cat.ativo})">
            ${cat.ativo ? "👁" : "🚫"}
          </button>

          <button class="btn-editar" onclick="editarCategoria(${cat.id})">
            ✏️
          </button>

          <button class="btn-excluir" onclick="excluirCategoria(${cat.id})">
            🗑
          </button>
        </div>
      </div>
    `;
  });
}

// CRIAR CATEGORIA
btn.addEventListener("click", async () => {
  const nome = document.getElementById("nomeCategoria").value.trim();
  const contemAdicionais = selectTemAdicional.value === "sim";
  const grupoAdicionalId = selectGrupoAdicional.value;

  if (!nome) {
    alert("Digite o nome da categoria");
    return;
  }

  if (contemAdicionais && !grupoAdicionalId) {
    alert("Selecione um grupo de adicionais");
    return;
  }

  const resposta = await fetch("/categorias", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      nome,
      contem_adicionais: contemAdicionais ? 1 : 0,
      grupo_adicional_id: contemAdicionais ? grupoAdicionalId : null
    })
  });

  if (resposta.ok) {
    document.getElementById("nomeCategoria").value = "";
    selectTemAdicional.value = "nao";
    selectGrupoAdicional.value = "";

    await carregarCategorias();
  } else {
    const erro = await resposta.json();
    alert(erro.erro || "Erro ao criar categoria");
  }
});

// EDITAR CATEGORIA
async function editarCategoria(id) {
  const categoria = categorias.find((cat) => cat.id === id);

  if (!categoria) return;

  const novoNome = prompt("Editar nome da categoria:", categoria.nome);

  if (!novoNome || !novoNome.trim()) {
    return;
  }

  const contemAdicionais = confirm("Essa categoria contém adicionais?");

  let grupoAdicionalId = null;

  if (contemAdicionais) {
    grupoAdicionalId = prompt(
      "Digite o ID do grupo de adicionais:",
      categoria.grupo_adicional_id || ""
    );

    if (!grupoAdicionalId) {
      alert("Informe o ID do grupo");
      return;
    }
  }

  const resposta = await fetch(`/categorias/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      nome: novoNome.trim(),
      contem_adicionais: contemAdicionais ? 1 : 0,
      grupo_adicional_id: contemAdicionais ? grupoAdicionalId : null
    })
  });

  if (resposta.ok) {
    await carregarCategorias();
  } else {
    alert("Erro ao editar categoria");
  }
}

// ATIVAR / DESATIVAR
async function alterarStatusCategoria(id, ativoAtual) {
  const novoStatus = ativoAtual ? 0 : 1;

  const resposta = await fetch(`/categorias/${id}/status`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      ativo: novoStatus
    })
  });

  if (resposta.ok) {
    await carregarCategorias();
  } else {
    alert("Erro ao alterar status da categoria");
  }
}

// EXCLUIR
async function excluirCategoria(id) {
  const confirmar = confirm(
    "Tem certeza que deseja excluir essa categoria? Os produtos dessa categoria também podem ser excluídos."
  );

  if (!confirmar) return;

  const resposta = await fetch(`/categorias/${id}`, {
    method: "DELETE"
  });

  if (resposta.ok) {
    await carregarCategorias();
  } else {
    alert("Erro ao excluir categoria");
  }
}

selectTemAdicional.addEventListener("change", () => {
  if (selectTemAdicional.value === "nao") {
    selectGrupoAdicional.value = "";
  }
});

window.editarCategoria = editarCategoria;
window.alterarStatusCategoria = alterarStatusCategoria;
window.excluirCategoria = excluirCategoria;

carregarGruposAdicionais();
carregarCategorias();