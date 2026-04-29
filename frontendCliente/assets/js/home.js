const categoriasArea = document.getElementById("categorias");
const listaProdutos = document.getElementById("listaProdutos");
const statusLoja = document.getElementById("statusLoja");

const badgeCarrinho = document.getElementById("badgeCarrinho");
const badgePedidos = document.getElementById("badgePedidos");

let produtos = [];
let categoriaAtual = null;
let lojaAberta = true;

// BADGES INICIAIS
badgeCarrinho.textContent = 0;
badgePedidos.textContent = 0;

// CARREGAR CATEGORIAS
async function carregarCategorias() {
  const resposta = await fetch("/categorias/ativas");
  const categorias = await resposta.json();

  categoriasArea.innerHTML = "";

  categorias.forEach((cat, index) => {
    const btn = document.createElement("button");
    btn.textContent = cat.nome;
    btn.dataset.id = cat.id;

    if (index === 0) {
      btn.classList.add("active");
      categoriaAtual = cat.id;
    }

    btn.addEventListener("click", () => {
      document.querySelectorAll(".categorias button").forEach((b) => {
        b.classList.remove("active");
      });

      btn.classList.add("active");
      categoriaAtual = cat.id;
      renderizarProdutos();
    });

    categoriasArea.appendChild(btn);
  });
}

// CARREGAR PRODUTOS
async function carregarProdutos() {
  const resposta = await fetch("/produtos");
  produtos = await resposta.json();

  renderizarProdutos();
}

// CARREGAR STATUS DA LOJA
async function carregarStatusLoja() {
  const resposta = await fetch("/configuracoes/loja");
  const dados = await resposta.json();

  definirStatusLoja(dados.loja_aberta === 1);
}

// DEFINIR ABERTO / FECHADO
function definirStatusLoja(aberta) {
  lojaAberta = aberta;

  if (lojaAberta) {
    statusLoja.className = "status aberto";
    statusLoja.innerHTML = `<span></span><p>ABERTO</p>`;
  } else {
    statusLoja.className = "status fechado";
    statusLoja.innerHTML = `<span></span><p>FECHADO</p>`;
  }

  renderizarProdutos();
}

// RENDERIZAR PRODUTOS
function renderizarProdutos() {
  listaProdutos.innerHTML = "";

  const produtosFiltrados = produtos.filter((produto) => {
    return produto.ativo === 1 && produto.categoria_id == categoriaAtual;
  });

  produtosFiltrados.forEach((produto) => {
    const imagem = produto.imagem || "/assets/img/sem-imagem.png";

    listaProdutos.innerHTML += `
      <div class="card-produto">
        <img src="${imagem}" alt="${produto.nome}">

        <div class="info-produto">
          <h3>${produto.nome}</h3>
          <p>${produto.descricao || ""}</p>
        </div>

        <div class="rodape-produto">
          <span class="preco">
            R$ ${Number(produto.preco).toFixed(2).replace(".", ",")}
          </span>

          <button 
          class="btn-quero ${lojaAberta ? "" : "fechado"}"
          ${!lojaAberta ? "disabled" : ""}
          onclick="abrirProduto(${produto.id})"
          >
          ${lojaAberta ? "Quero" : "Fechado"}
        </button>
        </div>
      </div>
    `;
  });
}

// MENU INFERIOR ATIVO
function configurarMenuInferior() {
  const menuItems = document.querySelectorAll(".menu-item");

  menuItems.forEach((item) => {
    item.addEventListener("click", (e) => {
      e.preventDefault();

      // REMOVE ACTIVE DE TODOS
      menuItems.forEach((i) => {
        i.classList.remove("active");

        const img = i.querySelector("img");
        const tipo = img.dataset.tipo;

        // volta para o ícone normal
        img.src = `/assets/icons/${tipo}.png`;
      });

      // ATIVA O CLICADO
      item.classList.add("active");

      const img = item.querySelector("img");
      const tipo = img.dataset.tipo;

      // troca para vermelho
      img.src = `/assets/icons/${tipo}-vermelho.png`;
    });
  });
}
function abrirProduto(id) {
  window.location.href = `/produto?id=${id}`;
}
// INICIAR TELA
async function iniciar() {
  configurarMenuInferior();

  await carregarCategorias();
  await carregarProdutos();
  await carregarStatusLoja();
}

iniciar();