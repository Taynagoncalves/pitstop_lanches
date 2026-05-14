const numeroMesa = document.getElementById("numeroMesa");
const nomeMesa = document.getElementById("nomeMesa");
const btnAdicionarMesa = document.getElementById("btnAdicionarMesa");
const listaMesas = document.getElementById("listaMesas");

async function carregarMesas() {
  try {
    const resposta = await fetch("/mesas");
    const mesas = await resposta.json();

    listaMesas.innerHTML = "";

    if (!mesas.length) {
      listaMesas.innerHTML = `
        <div class="mesa-item vazio">
          Nenhuma mesa cadastrada.
        </div>
      `;
      return;
    }

    mesas.forEach((mesa) => {
      listaMesas.innerHTML += `
        <div class="mesa-item">
          <div>
            <strong>${mesa.nome || `Mesa ${mesa.numero}`}</strong>
            <small>Nº ${mesa.numero}</small>
          </div>

          <span class="badge-status ${mesa.status}">
            ${formatarStatus(mesa.status)}
          </span>

          <label class="switch-mesa">
            <input 
              type="checkbox" 
              ${mesa.ativo == 1 ? "checked" : ""}
              onchange="alterarStatusMesa(${mesa.id}, this.checked)"
            >
            <i></i>
          </label>

          <div class="mesa-acoes">
            <button onclick="editarMesa(${mesa.id}, ${mesa.numero}, '${mesa.nome || ""}')">
              <i class="fa-solid fa-pen"></i>
            </button>

            <button onclick="excluirMesa(${mesa.id})">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </div>
      `;
    });

  } catch (erro) {
    console.error("Erro ao carregar mesas:", erro);

    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Erro ao carregar mesas.",
      confirmButtonColor: "#ff5b00"
    });
  }
}

function formatarStatus(status) {
  const mapa = {
    livre: "Livre",
    ocupada: "Ocupada",
    fechando: "Fechando"
  };

  return mapa[status] || status;
}

btnAdicionarMesa.addEventListener("click", async () => {
  const numero = numeroMesa.value.trim();
  const nome = nomeMesa.value.trim();

  if (!numero) {
    Swal.fire({
      icon: "warning",
      title: "Número obrigatório",
      text: "Informe o número da mesa.",
      confirmButtonColor: "#ff5b00"
    });
    return;
  }

  try {
    const resposta = await fetch("/mesas", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        numero,
        nome: nome || `Mesa ${numero}`
      })
    });

    const data = await resposta.json();

    if (!resposta.ok) {
      Swal.fire({
        icon: "error",
        title: "Erro",
        text: data.erro || "Erro ao cadastrar mesa.",
        confirmButtonColor: "#ff5b00"
      });
      return;
    }

    numeroMesa.value = "";
    nomeMesa.value = "";

    await carregarMesas();

    Swal.fire({
      icon: "success",
      title: "Mesa cadastrada!",
      showConfirmButton: false,
      timer: 1300
    });

  } catch (erro) {
    console.error("Erro ao cadastrar mesa:", erro);

    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Erro de conexão.",
      confirmButtonColor: "#ff5b00"
    });
  }
});

async function editarMesa(id, numeroAtual, nomeAtual) {
  const { value: formValues } = await Swal.fire({
    title: "Editar mesa",
    html: `
      <input id="swalNumeroMesa" class="swal2-input" type="number" value="${numeroAtual}" placeholder="Número da mesa">
      <input id="swalNomeMesa" class="swal2-input" type="text" value="${nomeAtual}" placeholder="Nome da mesa">
    `,
    focusConfirm: false,
    showCancelButton: true,
    confirmButtonText: "Salvar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#ff5b00",
    preConfirm: () => {
      return {
        numero: document.getElementById("swalNumeroMesa").value,
        nome: document.getElementById("swalNomeMesa").value
      };
    }
  });

  if (!formValues) return;

  if (!formValues.numero) {
    Swal.fire("Atenção", "Informe o número da mesa.", "warning");
    return;
  }

  const resposta = await fetch(`/mesas/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(formValues)
  });

  const data = await resposta.json();

  if (!resposta.ok) {
    Swal.fire("Erro", data.erro || "Erro ao editar mesa.", "error");
    return;
  }

  await carregarMesas();

  Swal.fire({
    icon: "success",
    title: "Mesa atualizada!",
    showConfirmButton: false,
    timer: 1300
  });
}

async function alterarStatusMesa(id, ativo) {
  const resposta = await fetch(`/mesas/${id}/status`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ ativo })
  });

  if (!resposta.ok) {
    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Erro ao alterar status da mesa.",
      confirmButtonColor: "#ff5b00"
    });
  }

  carregarMesas();
}

async function excluirMesa(id) {
  const resultado = await Swal.fire({
    title: "Excluir mesa?",
    text: "Tem certeza que deseja excluir esta mesa?",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Excluir",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#e53935",
    cancelButtonColor: "#777"
  });

  if (!resultado.isConfirmed) return;

  const resposta = await fetch(`/mesas/${id}`, {
    method: "DELETE"
  });

  const data = await resposta.json();

  if (!resposta.ok) {
    Swal.fire("Erro", data.erro || "Erro ao excluir mesa.", "error");
    return;
  }

  await carregarMesas();

  Swal.fire({
    icon: "success",
    title: "Mesa excluída!",
    showConfirmButton: false,
    timer: 1300
  });
}

window.editarMesa = editarMesa;
window.excluirMesa = excluirMesa;
window.alterarStatusMesa = alterarStatusMesa;

carregarMesas();