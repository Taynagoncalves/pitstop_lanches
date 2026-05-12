const lista = document.getElementById("listaCategorias");
const btn = document.getElementById("btnCriar");
const selectGrupoAdicional = document.getElementById("grupoAdicional");
const selectTemAdicional = document.getElementById("temAdicional");

let categorias = [];

// CARREGAR GRUPOS
async function carregarGruposAdicionais() {
  const resposta = await fetch("/grupos-adicionais");
  const grupos = await resposta.json();

  selectGrupoAdicional.innerHTML =
    '<option value="">Selecione o grupo</option>';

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

  categorias.forEach((cat, index) => {
    const primeira = index === 0;
    const ultima = index === categorias.length - 1;

    lista.innerHTML += `
      <div class="item-categoria ${
        cat.ativo === 0 ? "categoria-inativa" : ""
      }">

        <span>${cat.nome}</span>

        <span>
          ${
            cat.contem_adicionais
              ? '<span class="badge badge-sim">Sim</span>'
              : '<span class="badge badge-nao">Não</span>'
          }
        </span>

        <span>${cat.grupo_nome || "-"}</span>

        <div class="acoes">

          <button
            class="btn-acao btn-mover"
            onclick="moverCategoria(${cat.id}, 'cima')"
            ${primeira ? "disabled" : ""}
            title="Mover para cima"
          >
            <i class="fa-solid fa-arrow-up"></i>
          </button>

          <button
            class="btn-acao btn-mover"
            onclick="moverCategoria(${cat.id}, 'baixo')"
            ${ultima ? "disabled" : ""}
            title="Mover para baixo"
          >
            <i class="fa-solid fa-arrow-down"></i>
          </button>

          <button
            class="btn-acao btn-status ${
              cat.ativo ? "ativo" : "inativo"
            }"
            onclick="alterarStatusCategoria(${cat.id}, ${cat.ativo})"
            title="${cat.ativo ? "Desativar" : "Ativar"} categoria"
          >
            <i class="fa-solid ${
              cat.ativo ? "fa-eye" : "fa-eye-slash"
            }"></i>
          </button>

          <button
            class="btn-acao btn-editar"
            onclick="editarCategoria(${cat.id})"
            title="Editar categoria"
          >
            <i class="fa-solid fa-pen"></i>
          </button>

          <button
            class="btn-acao btn-excluir"
            onclick="excluirCategoria(${cat.id})"
            title="Excluir categoria"
          >
            <i class="fa-solid fa-trash"></i>
          </button>

        </div>
      </div>
    `;
  });
}

// MOVER CATEGORIA
async function moverCategoria(id, direcao) {
  const indexAtual = categorias.findIndex((cat) => cat.id === id);

  if (indexAtual === -1) return;

  let novoIndex = indexAtual;

  if (direcao === "cima") {
    novoIndex = indexAtual - 1;
  }

  if (direcao === "baixo") {
    novoIndex = indexAtual + 1;
  }

  if (novoIndex < 0 || novoIndex >= categorias.length) return;

  const categoriaMovida = categorias[indexAtual];

  categorias.splice(indexAtual, 1);
  categorias.splice(novoIndex, 0, categoriaMovida);

  lista.innerHTML = "";

  categorias.forEach((cat, index) => {
    const primeira = index === 0;
    const ultima = index === categorias.length - 1;

    lista.innerHTML += `
      <div class="item-categoria ${
        cat.ativo === 0 ? "categoria-inativa" : ""
      }">

        <span>${cat.nome}</span>

        <span>
          ${
            cat.contem_adicionais
              ? '<span class="badge badge-sim">Sim</span>'
              : '<span class="badge badge-nao">Não</span>'
          }
        </span>

        <span>${cat.grupo_nome || "-"}</span>

        <div class="acoes">

          <button
            class="btn-acao btn-mover"
            onclick="moverCategoria(${cat.id}, 'cima')"
            ${primeira ? "disabled" : ""}
            title="Mover para cima"
          >
            <i class="fa-solid fa-arrow-up"></i>
          </button>

          <button
            class="btn-acao btn-mover"
            onclick="moverCategoria(${cat.id}, 'baixo')"
            ${ultima ? "disabled" : ""}
            title="Mover para baixo"
          >
            <i class="fa-solid fa-arrow-down"></i>
          </button>

          <button
            class="btn-acao btn-status ${
              cat.ativo ? "ativo" : "inativo"
            }"
            onclick="alterarStatusCategoria(${cat.id}, ${cat.ativo})"
          >
            <i class="fa-solid ${
              cat.ativo ? "fa-eye" : "fa-eye-slash"
            }"></i>
          </button>

          <button
            class="btn-acao btn-editar"
            onclick="editarCategoria(${cat.id})"
          >
            <i class="fa-solid fa-pen"></i>
          </button>

          <button
            class="btn-acao btn-excluir"
            onclick="excluirCategoria(${cat.id})"
          >
            <i class="fa-solid fa-trash"></i>
          </button>

        </div>
      </div>
    `;
  });

  try {
    const ids = categorias.map((cat) => cat.id);

    const resposta = await fetch("/categorias/reordenar", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ ids })
    });

    if (!resposta.ok) {
      const erro = await resposta.json();

      Swal.fire({
        icon: "error",
        title: "Erro",
        text: erro.erro || "Erro ao mover categoria.",
        confirmButtonColor: "#ff6a00"
      });

      await carregarCategorias();
      return;
    }

    await carregarCategorias();

  } catch (erro) {
    console.log(erro);

    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Erro ao conectar com o servidor.",
      confirmButtonColor: "#ff6a00"
    });

    await carregarCategorias();
  }
}

// CRIAR CATEGORIA
btn.addEventListener("click", async () => {
  const nome = document.getElementById("nomeCategoria").value.trim();

  const contemAdicionais =
    selectTemAdicional.value === "sim";

  const grupoAdicionalId =
    selectGrupoAdicional.value;

  if (!nome) {
    Swal.fire({
      icon: "warning",
      title: "Campo obrigatório",
      text: "Digite o nome da categoria.",
      confirmButtonColor: "#ff6a00"
    });

    return;
  }

  if (contemAdicionais && !grupoAdicionalId) {
    Swal.fire({
      icon: "warning",
      title: "Grupo obrigatório",
      text: "Selecione um grupo de adicionais.",
      confirmButtonColor: "#ff6a00"
    });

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
      grupo_adicional_id:
        contemAdicionais
          ? grupoAdicionalId
          : null
    })
  });

  if (resposta.ok) {
    document.getElementById("nomeCategoria").value = "";

    selectTemAdicional.value = "nao";

    selectGrupoAdicional.value = "";

    await carregarCategorias();

    Swal.fire({
      icon: "success",
      title: "Categoria criada!",
      showConfirmButton: false,
      timer: 1400
    });

  } else {
    const erro = await resposta.json();

    Swal.fire({
      icon: "error",
      title: "Erro",
      text: erro.erro || "Erro ao criar categoria.",
      confirmButtonColor: "#ff6a00"
    });
  }
});

// EDITAR
async function editarCategoria(id) {
  const categoria = categorias.find(
    (cat) => cat.id === id
  );

  if (!categoria) return;

  const gruposHTML = Array.from(
    selectGrupoAdicional.options
  )
    .filter((option) => option.value)
    .map(
      (option) => `
        <option
          value="${option.value}"
          ${
            Number(option.value) ===
            Number(categoria.grupo_adicional_id)
              ? "selected"
              : ""
          }
        >
          ${option.textContent}
        </option>
      `
    )
    .join("");

  const { value: dados } = await Swal.fire({
    title: "Editar categoria",

    html: `
      <input
        id="swalNome"
        class="swal2-input"
        placeholder="Nome da categoria"
        value="${categoria.nome}"
      >

      <select
        id="swalTemAdicional"
        class="swal2-select"
      >
        <option
          value="nao"
          ${
            !categoria.contem_adicionais
              ? "selected"
              : ""
          }
        >
          Não contém adicionais
        </option>

        <option
          value="sim"
          ${
            categoria.contem_adicionais
              ? "selected"
              : ""
          }
        >
          Contém adicionais
        </option>
      </select>

      <select
        id="swalGrupo"
        class="swal2-select"
      >
        <option value="">
          Selecione o grupo
        </option>

        ${gruposHTML}
      </select>
    `,

    showCancelButton: true,
    confirmButtonText: "Salvar",
    cancelButtonText: "Cancelar",

    confirmButtonColor: "#ff6a00",
    cancelButtonColor: "#6c757d",

    preConfirm: () => {
      const nome =
        document
          .getElementById("swalNome")
          .value.trim();

      const contem =
        document.getElementById(
          "swalTemAdicional"
        ).value === "sim";

      const grupo =
        document.getElementById(
          "swalGrupo"
        ).value;

      if (!nome) {
        Swal.showValidationMessage(
          "Digite o nome da categoria"
        );

        return false;
      }

      if (contem && !grupo) {
        Swal.showValidationMessage(
          "Selecione um grupo"
        );

        return false;
      }

      return {
        nome,
        contem_adicionais: contem ? 1 : 0,
        grupo_adicional_id:
          contem ? grupo : null
      };
    }
  });

  if (!dados) return;

  const resposta = await fetch(
    `/categorias/${id}`,
    {
      method: "PUT",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify(dados)
    }
  );

  if (resposta.ok) {
    await carregarCategorias();

    Swal.fire({
      icon: "success",
      title: "Categoria atualizada!",
      showConfirmButton: false,
      timer: 1400
    });

  } else {
    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Não foi possível editar.",
      confirmButtonColor: "#ff6a00"
    });
  }
}

// ALTERAR STATUS
async function alterarStatusCategoria(
  id,
  ativoAtual
) {
  const novoStatus = ativoAtual ? 0 : 1;

  const resposta = await fetch(
    `/categorias/${id}/status`,
    {
      method: "PUT",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        ativo: novoStatus
      })
    }
  );

  if (resposta.ok) {
    await carregarCategorias();

    Swal.fire({
      icon: "success",

      title:
        novoStatus === 1
          ? "Categoria ativada!"
          : "Categoria desativada!",

      showConfirmButton: false,
      timer: 1200
    });

  } else {
    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Erro ao alterar status.",
      confirmButtonColor: "#ff6a00"
    });
  }
}

// EXCLUIR
async function excluirCategoria(id) {
  const resultado = await Swal.fire({
    title: "Excluir categoria?",

    text:
      "Os produtos dessa categoria também podem ser afetados.",

    icon: "warning",

    showCancelButton: true,

    confirmButtonText: "Excluir",
    cancelButtonText: "Cancelar",

    confirmButtonColor: "#e53935",
    cancelButtonColor: "#6c757d",

    reverseButtons: true
  });

  if (!resultado.isConfirmed) return;

  const resposta = await fetch(
    `/categorias/${id}`,
    {
      method: "DELETE"
    }
  );

  if (resposta.ok) {
    await carregarCategorias();

    Swal.fire({
      icon: "success",
      title: "Categoria excluída!",
      showConfirmButton: false,
      timer: 1400
    });

  } else {
    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Erro ao excluir categoria.",
      confirmButtonColor: "#ff6a00"
    });
  }
}

selectTemAdicional.addEventListener(
  "change",
  () => {
    if (
      selectTemAdicional.value === "nao"
    ) {
      selectGrupoAdicional.value = "";
    }
  }
);

window.editarCategoria = editarCategoria;

window.alterarStatusCategoria =
  alterarStatusCategoria;

window.excluirCategoria =
  excluirCategoria;

window.moverCategoria =
  moverCategoria;

carregarGruposAdicionais();
carregarCategorias();