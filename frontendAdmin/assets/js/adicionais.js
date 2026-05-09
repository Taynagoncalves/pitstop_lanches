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
              <i class="fa-solid ${grupo.ativo ? "fa-eye" : "fa-eye-slash"}"></i>
            </button>
<button class="btn-acao btn-editar" onclick="editarGrupo(${grupo.id})">
  <i class="fa-solid fa-pen"></i>
</button>

<button class="btn-acao btn-excluir" onclick="excluirGrupo(${grupo.id})">
  <i class="fa-solid fa-trash"></i>
</button>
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
                          <i class="fa-solid ${adicional.ativo ? "fa-eye" : "fa-eye-slash"}"></i>
                        </button>

                        <button class="btn-acao btn-editar" onclick="editarAdicional(${adicional.id})">
  <i class="fa-solid fa-pen"></i>
</button>

<button class="btn-acao btn-excluir" onclick="excluirAdicional(${adicional.id})">
  <i class="fa-solid fa-trash"></i>
</button>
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

  const { value: novoNome } = await Swal.fire({
    title: "Editar grupo",
    input: "text",
    inputValue: grupo.nome,
    inputPlaceholder: "Digite o nome do grupo",
    showCancelButton: true,
    confirmButtonText: "Salvar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#ff6a00",
    inputValidator: (value) => {
      if (!value) {
        return "Digite um nome";
      }
    }
  });

  if (!novoNome) return;

  await fetch(`/grupos-adicionais/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      nome: novoNome.trim()
    })
  });

  Swal.fire({
    icon: "success",
    title: "Grupo atualizado!",
    showConfirmButton: false,
    timer: 1400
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
  const resultado = await Swal.fire({
    title: "Excluir grupo?",
    text: "Todos os adicionais deste grupo também serão removidos.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#e53935",
    cancelButtonColor: "#6c757d",
    confirmButtonText: "Excluir",
    cancelButtonText: "Cancelar",
    reverseButtons: true
  });

  if (!resultado.isConfirmed) return;

  await fetch(`/grupos-adicionais/${id}`, {
    method: "DELETE"
  });

  Swal.fire({
    icon: "success",
    title: "Grupo excluído!",
    showConfirmButton: false,
    timer: 1500
  });

  carregarTudo();
}

async function editarAdicional(id) {
  const adicional = adicionais.find((a) => a.id === id);

  const { value: formValues } = await Swal.fire({
    title: "Editar adicional",
    html: `
      <input id="swalNome" class="swal2-input" placeholder="Nome" value="${adicional.nome}">
      <input id="swalValor" class="swal2-input" type="number" placeholder="Valor" value="${adicional.valor}">
    `,
    focusConfirm: false,
    showCancelButton: true,
    confirmButtonText: "Salvar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#ff6a00",

    preConfirm: () => {
      return {
        nome: document.getElementById("swalNome").value,
        valor: document.getElementById("swalValor").value
      };
    }
  });

  if (!formValues) return;

  await fetch(`/adicionais/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      nome: formValues.nome,
      valor: formValues.valor,
      grupo_id: adicional.grupo_id
    })
  });

  Swal.fire({
    icon: "success",
    title: "Adicional atualizado!",
    showConfirmButton: false,
    timer: 1400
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
  const resultado = await Swal.fire({
    title: "Excluir adicional?",
    text: "Tem certeza que deseja excluir este adicional?",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Excluir",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#e53935",
    cancelButtonColor: "#6c757d",
    reverseButtons: true
  });

  if (!resultado.isConfirmed) return;

  const resposta = await fetch(`/adicionais/${id}`, {
    method: "DELETE"
  });

  if (resposta.ok) {
    await carregarTudo();

    Swal.fire({
      icon: "success",
      title: "Adicional excluído!",
      showConfirmButton: false,
      timer: 1400
    });
  } else {
    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Não foi possível excluir o adicional.",
      confirmButtonColor: "#ff6a00"
    });
  }
}

window.editarGrupo = editarGrupo;
window.alterarStatusGrupo = alterarStatusGrupo;
window.excluirGrupo = excluirGrupo;
window.editarAdicional = editarAdicional;
window.alterarStatusAdicional = alterarStatusAdicional;
window.excluirAdicional = excluirAdicional;

carregarTudo();