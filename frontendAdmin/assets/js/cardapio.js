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
    const imagem = produto.imagem || "/admin/assets/img/sem-imagem.png";

    listaProdutos.innerHTML += `
      <div class="produto-card ${produto.ativo ? "" : "produto-inativo"}">
        <img 
          src="${imagem}" 
          alt="${produto.nome}" 
          class="produto-img"
          onerror="this.src='/admin/assets/img/sem-imagem.png'"
        >

        <div class="produto-info">
          <h3>${produto.nome}</h3>
          <p>${produto.descricao || ""}</p>
        </div>

        <div class="produto-preco">
          R$ ${Number(produto.preco).toFixed(2).replace(".", ",")}
        </div>

        <div class="produto-acoes">
          <button class="btn-olho ${produto.ativo ? "ativo" : "inativo"}" onclick="alterarStatus(${produto.id}, ${produto.ativo})">
            ${produto.ativo ? "👁" : "🚫"}
          </button>

          <a href="/admin/editar-produto?id=${produto.id}" class="btn-editar">
            EDITAR
          </a>

          <button class="btn-excluir" onclick="excluirProduto(${produto.id})">
            🗑
          </button>
        </div>
      </div>
    `;
  });
}

async function alterarStatus(id, ativoAtual) {
  const novoStatus = ativoAtual ? 0 : 1;

  const resposta = await fetch(`/produtos/${id}/status`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      ativo: novoStatus
    })
  });

  if (resposta.ok) {
    await carregarProdutos();
  } else {
    alert("Erro ao alterar status do produto");
  }
}

async function excluirProduto(id) {
  const confirmar = confirm("Tem certeza que deseja excluir este produto?");

  if (!confirmar) return;

  const resposta = await fetch(`/produtos/${id}`, {
    method: "DELETE"
  });

  if (resposta.ok) {
    await carregarProdutos();
  } else {
    alert("Erro ao excluir produto");
  }
}

carregarCategorias();
carregarProdutos();