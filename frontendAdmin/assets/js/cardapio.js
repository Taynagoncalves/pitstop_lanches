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

  const botaoAtivo = document.querySelector(
    `.filtro-categoria[data-id="${idCategoria}"]`
  );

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

  const filtrados = produtos.filter(
    (produto) => Number(produto.categoria_id) === Number(idCategoria)
  );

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

    const produtosDaMesmaCategoria = produtos.filter(
      (p) => Number(p.categoria_id) === Number(produto.categoria_id)
    );

    const indexNaCategoria = produtosDaMesmaCategoria.findIndex(
      (p) => Number(p.id) === Number(produto.id)
    );

    const primeiroDaCategoria = indexNaCategoria === 0;
    const ultimoDaCategoria =
      indexNaCategoria === produtosDaMesmaCategoria.length - 1;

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
            class="btn-acao btn-mover"
            onclick="moverProduto(${produto.id}, ${produto.categoria_id}, 'cima')"
            ${primeiroDaCategoria ? "disabled" : ""}
            title="Mover produto para cima"
          >
            <i class="fa-solid fa-arrow-up"></i>
          </button>

          <button
            class="btn-acao btn-mover"
            onclick="moverProduto(${produto.id}, ${produto.categoria_id}, 'baixo')"
            ${ultimoDaCategoria ? "disabled" : ""}
            title="Mover produto para baixo"
          >
            <i class="fa-solid fa-arrow-down"></i>
          </button>

          <button
            class="btn-acao btn-status ${
              produto.ativo
                ? "ativo"
                : "inativo"
            }"
            onclick="alterarStatus(${produto.id}, ${produto.ativo})"
            title="${produto.ativo ? "Desativar" : "Ativar"} produto"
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
            title="Editar produto"
          >
            <i class="fa-solid fa-pen"></i>
            Editar
          </a>

          <button
            class="btn-acao btn-excluir"
            onclick="excluirProduto(${produto.id})"
            title="Excluir produto"
          >
            <i class="fa-solid fa-trash"></i>
          </button>

        </div>

      </div>
    `;
  });
}

async function moverProduto(id, categoriaId, direcao) {
  const produtosDaCategoria = produtos.filter(
    (produto) => Number(produto.categoria_id) === Number(categoriaId)
  );

  const indexAtual = produtosDaCategoria.findIndex(
    (produto) => Number(produto.id) === Number(id)
  );

  if (indexAtual === -1) return;

  let novoIndex = indexAtual;

  if (direcao === "cima") {
    novoIndex = indexAtual - 1;
  }

  if (direcao === "baixo") {
    novoIndex = indexAtual + 1;
  }

  if (novoIndex < 0 || novoIndex >= produtosDaCategoria.length) return;

  const produtoMovido = produtosDaCategoria[indexAtual];

  produtosDaCategoria.splice(indexAtual, 1);
  produtosDaCategoria.splice(novoIndex, 0, produtoMovido);

  const ids = produtosDaCategoria.map((produto) => produto.id);

  produtos = [
    ...produtos.filter(
      (produto) => Number(produto.categoria_id) !== Number(categoriaId)
    ),
    ...produtosDaCategoria
  ];

  filtrarCategoria(categoriaAtual);

  try {
    const resposta = await fetch("/produtos/reordenar", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        categoria_id: categoriaId,
        ids
      })
    });

    if (!resposta.ok) {
      const erro = await resposta.json();

      Swal.fire({
        icon: "error",
        title: "Erro",
        text: erro.erro || "Erro ao mover produto.",
        confirmButtonColor: "#ff6b00"
      });

      await carregarProdutos();
      return;
    }

    await carregarProdutos();

  } catch (erro) {
    console.log(erro);

    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Erro ao conectar com o servidor.",
      confirmButtonColor: "#ff6b00"
    });

    await carregarProdutos();
  }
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

window.moverProduto = moverProduto;
window.alterarStatus = alterarStatus;
window.excluirProduto = excluirProduto;

carregarCategorias();
carregarProdutos();