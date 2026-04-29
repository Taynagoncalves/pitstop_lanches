const lista = document.getElementById("listaGrupos");
const selectGrupo = document.getElementById("selectGrupo");

let grupos = [];
let adicionais = [];

async function carregarTudo() {
  const resGrupos = await fetch("/grupos-adicionais");
  grupos = await resGrupos.json();

  const resAdicionais = await fetch("/adicionais");
  adicionais = await resAdicionais.json();

  renderizar();
}

function renderizar() {
  selectGrupo.innerHTML = `<option value="">Selecione</option>`;
  lista.innerHTML = "";

  grupos.forEach((grupo) => {
    selectGrupo.innerHTML += `
      <option value="${grupo.id}">${grupo.nome}</option>
    `;

    const adicionaisDoGrupo = adicionais.filter(
      (adicional) => adicional.grupo_id === grupo.id
    );

    lista.innerHTML += `
      <div class="grupo-lista ${grupo.ativo === 0 ? "grupo-inativo" : ""}">
        <div class="grupo-header">
          <strong>${grupo.nome}</strong>

          <div class="acoes">
            <button onclick="alterarStatusGrupo(${grupo.id}, ${grupo.ativo})">
              ${grupo.ativo ? "👁" : "🚫"}
            </button>

            <button onclick="editarGrupo(${grupo.id})">✏️</button>

            <button onclick="excluirGrupo(${grupo.id})">🗑</button>
          </div>
        </div>

        ${
          adicionaisDoGrupo.length === 0
            ? `<div class="item-adicional">Nenhum adicional cadastrado</div>`
            : adicionaisDoGrupo
                .map(
                  (adicional) => `
                    <div class="item-adicional ${adicional.ativo === 0 ? "adicional-inativo" : ""}">
                      <span>${adicional.nome}</span>
                      <span>R$ ${Number(adicional.valor).toFixed(2)}</span>

                      <div class="acoes">
                        <button onclick="alterarStatusAdicional(${adicional.id}, ${adicional.ativo})">
                          ${adicional.ativo ? "👁" : "🚫"}
                        </button>

                        <button onclick="editarAdicional(${adicional.id})">✏️</button>

                        <button onclick="excluirAdicional(${adicional.id})">🗑</button>
                      </div>
                    </div>
                  `
                )
                .join("")
        }
      </div>
    `;
  });
}

document.getElementById("btnCriarGrupo").onclick = async () => {
  const nome = document.getElementById("nomeGrupo").value.trim();

  if (!nome) {
    alert("Digite o nome do grupo");
    return;
  }

  const resposta = await fetch("/grupos-adicionais", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ nome })
  });

  if (resposta.ok) {
    document.getElementById("nomeGrupo").value = "";
    await carregarTudo();
  } else {
    alert("Erro ao criar grupo");
  }
};

document.getElementById("btnCriarAdicional").onclick = async () => {
  const nome = document.getElementById("nomeAdicional").value.trim();
  const valor = document.getElementById("valorAdicional").value;
  const grupo_id = selectGrupo.value;

  if (!nome || !valor || !grupo_id) {
    alert("Preencha nome, valor e grupo");
    return;
  }

  const resposta = await fetch("/adicionais", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      nome,
      valor,
      grupo_id
    })
  });

  if (resposta.ok) {
    document.getElementById("nomeAdicional").value = "";
    document.getElementById("valorAdicional").value = "";
    selectGrupo.value = "";
    await carregarTudo();
  } else {
    alert("Erro ao criar adicional");
  }
};

async function editarGrupo(id) {
  const grupo = grupos.find((g) => g.id === id);
  const novoNome = prompt("Editar nome do grupo:", grupo.nome);

  if (!novoNome || !novoNome.trim()) return;

  await fetch(`/grupos-adicionais/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ nome: novoNome.trim() })
  });

  carregarTudo();
}

async function alterarStatusGrupo(id, ativoAtual) {
  const novoStatus = ativoAtual ? 0 : 1;

  await fetch(`/grupos-adicionais/${id}/status`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ ativo: novoStatus })
  });

  carregarTudo();
}

async function excluirGrupo(id) {
  const confirmar = confirm(
    "Tem certeza que deseja excluir este grupo? Os adicionais dele também serão excluídos."
  );

  if (!confirmar) return;

  await fetch(`/grupos-adicionais/${id}`, {
    method: "DELETE"
  });

  carregarTudo();
}

async function editarAdicional(id) {
  const adicional = adicionais.find((a) => a.id === id);

  const novoNome = prompt("Editar nome do adicional:", adicional.nome);
  if (!novoNome || !novoNome.trim()) return;

  const novoValor = prompt("Editar valor:", adicional.valor);
  if (!novoValor) return;

  await fetch(`/adicionais/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      nome: novoNome.trim(),
      valor: novoValor,
      grupo_id: adicional.grupo_id
    })
  });

  carregarTudo();
}

async function alterarStatusAdicional(id, ativoAtual) {
  const novoStatus = ativoAtual ? 0 : 1;

  await fetch(`/adicionais/${id}/status`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ ativo: novoStatus })
  });

  carregarTudo();
}

async function excluirAdicional(id) {
  const confirmar = confirm("Tem certeza que deseja excluir este adicional?");

  if (!confirmar) return;

  await fetch(`/adicionais/${id}`, {
    method: "DELETE"
  });

  carregarTudo();
}

window.editarGrupo = editarGrupo;
window.alterarStatusGrupo = alterarStatusGrupo;
window.excluirGrupo = excluirGrupo;
window.editarAdicional = editarAdicional;
window.alterarStatusAdicional = alterarStatusAdicional;
window.excluirAdicional = excluirAdicional;

carregarTudo();