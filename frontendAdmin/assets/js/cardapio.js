const listaProdutos = document.getElementById("listaProdutos");
const semProdutos = document.getElementById("semProdutos");
const filtrosCategorias = document.getElementById("filtrosCategorias");

let produtos = [];
let categoriaAtual = "todos";

async function carregarProdutos() {
  const resposta = await fetch("/produtos");
  produtos = await resposta.json();

  filtrarCategoria(categoriaAtual);
}

async function carregarCategorias() {
  const resposta = await fetch("/categorias");
  const categorias = await resposta.json();

  filtrosCategorias.innerHTML = `
    <button class="filtro-categoria active" data-id="todos" onclick="filtrarCategoria('todos')">
      Todos
    </button>
  `;

  categorias.forEach((cat) => {
    filtrosCategorias.innerHTML += `
      <button class="filtro-categoria" data-id="${cat.id}" onclick="filtrarCategoria(${cat.id})">
        ${cat.nome}
      </button>
    `;
  });
}

function atualizarBotaoCategoria(idCategoria) {
  document.querySelectorAll(".filtro-categoria").forEach((btn) => {
    btn.classList.remove("active");
  });

  const botaoAtivo = document.querySelector(`.filtro-categoria[data-id="${idCategoria}"]`);

  if (botaoAtivo) {
    botaoAtivo.classList.add("active");
  }
}

function filtrarCategoria(idCategoria) {
  categoriaAtual = idCategoria;
  atualizarBotaoCategoria(idCategoria);

  if (idCategoria === "todos") {
    renderizarProdutos(produtos);
    return;
  }

  const filtrados = produtos.filter((produto) => produto.categoria_id == idCategoria);
  renderizarProdutos(filtrados);
}

function renderizarProdutos(lista) {
  listaProdutos.innerHTML = "";

  if (!lista || lista.length === 0) {
    semProdutos.style.display = "block";
    return;
  }

  semProdutos.style.display = "none";

lista.forEach((produto) => {
const imagem = produto.imagem
  ? `${produto.imagem}?t=${Date.now()}`
  : "/admin/assets/img/sem-imagem.png";

  listaProdutos.innerHTML += `
    <div class="produto-card ${
      produto.ativo ? "" : "produto-inativo"
    }">

      <div class="produto-imagem-area">
        <img
          src="${imagem}"
          alt="${produto.nome}"
          class="produto-img"
          onerror="this.src='/admin/assets/img/sem-imagem.png'"
        >

        ${
          produto.ativo
            ? `<span class="badge-status ativo">Ativo</span>`
            : `<span class="badge-status inativo">Inativo</span>`
        }
      </div>

      <div class="produto-info">

        <div class="produto-topo">
          <h3>${produto.nome}</h3>

          <span class="produto-preco">
            R$ ${Number(produto.preco)
              .toFixed(2)
              .replace(".", ",")}
          </span>
        </div>

        <p>
          ${
            produto.descricao ||
            "Sem descrição cadastrada."
          }
        </p>

      </div>

      <div class="produto-acoes">

        <button
          class="btn-acao btn-status ${
            produto.ativo
              ? "ativo"
              : "inativo"
          }"

          onclick="alterarStatus(${produto.id}, ${produto.ativo})"
        >
          <i class="fa-solid ${
            produto.ativo
              ? "fa-eye"
              : "fa-eye-slash"
          }"></i>
        </button>

        <a
          href="/admin/editar-produto?id=${produto.id}"
          class="btn-acao-texto btn-editar"
        >
          <i class="fa-solid fa-pen"></i>
          Editar
        </a>

        <button
          class="btn-acao btn-excluir"
          onclick="excluirProduto(${produto.id})"
        >
          <i class="fa-solid fa-trash"></i>
        </button>

      </div>

    </div>
  `;
});
}

async function alterarStatus(id, ativoAtual) {
  const novoStatus = ativoAtual ? 0 : 1;

  const resposta = await fetch(
    `/produtos/${id}/status`,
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
    await carregarProdutos();

    Swal.fire({
      icon: "success",

      title:
        novoStatus === 1
          ? "Produto ativado!"
          : "Produto desativado!",

      showConfirmButton: false,
      timer: 1200
    });

  } else {
    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Erro ao alterar status.",
      confirmButtonColor: "#ff6b00"
    });
  }
}
async function excluirProduto(id) {
  const resultado = await Swal.fire({
    title: "Excluir produto?",

    text:
      "Essa ação não poderá ser desfeita.",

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
    `/produtos/${id}`,
    {
      method: "DELETE"
    }
  );

  if (resposta.ok) {
    await carregarProdutos();

    Swal.fire({
      icon: "success",
      title: "Produto excluído!",
      showConfirmButton: false,
      timer: 1400
    });

  } else {
    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Erro ao excluir produto.",
      confirmButtonColor: "#ff6b00"
    });
  }
}
carregarCategorias();
carregarProdutos();