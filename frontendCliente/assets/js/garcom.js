const garcomNome = document.getElementById("garcomNome");
const mesaSelect = document.getElementById("mesaSelect");

const categoriasGarcom = document.getElementById("categoriasGarcom");
const listaProdutosGarcom = document.getElementById("listaProdutosGarcom");

const itensComanda = document.getElementById("itensComanda");
const totalComanda = document.getElementById("totalComanda");
const btnEnviarComanda = document.getElementById("btnEnviarComanda");

let produtos = [];
let categorias = [];
let categoriaAtual = null;
let carrinhoComanda = [];

async function carregarMesas() {
  try {
    const resposta = await fetch("/garcom/mesas");
    const mesas = await resposta.json();

    mesaSelect.innerHTML = `<option value="">Selecione a mesa</option>`;

    mesas.forEach((mesa) => {
      const option = document.createElement("option");
      option.value = mesa.id;
      option.textContent = mesa.nome || `Mesa ${mesa.numero}`;

      if (mesa.status === "ocupada") {
        option.textContent += " - Ocupada";
      }

      mesaSelect.appendChild(option);
    });

  } catch (erro) {
    console.error("Erro ao carregar mesas:", erro);
  }
}

async function carregarCategorias() {
  try {
    const resposta = await fetch("/categorias/ativas");
    categorias = await resposta.json();

    categoriasGarcom.innerHTML = "";

    categorias.forEach((categoria, index) => {
      const btn = document.createElement("button");
      btn.textContent = categoria.nome;
      btn.dataset.id = categoria.id;

      if (index === 0) {
        btn.classList.add("active");
        categoriaAtual = categoria.id;
      }

      btn.addEventListener("click", () => {
        document
          .querySelectorAll(".categorias-garcom button")
          .forEach((b) => b.classList.remove("active"));

        btn.classList.add("active");
        categoriaAtual = categoria.id;

        renderizarProdutos();
      });

      categoriasGarcom.appendChild(btn);
    });

  } catch (erro) {
    console.error("Erro ao carregar categorias:", erro);
  }
}

async function carregarProdutos() {
  try {
    const resposta = await fetch("/produtos");
    produtos = await resposta.json();

    renderizarProdutos();

  } catch (erro) {
    console.error("Erro ao carregar produtos:", erro);
  }
}

function renderizarProdutos() {
  listaProdutosGarcom.innerHTML = "";

  const filtrados = produtos.filter((produto) => {
    return Number(produto.categoria_id) === Number(categoriaAtual) && produto.ativo != 0;
  });

  if (!filtrados.length) {
    listaProdutosGarcom.innerHTML = `
      <p class="vazio">Nenhum produto nessa categoria.</p>
    `;
    return;
  }

  filtrados.forEach((produto) => {
    const imagem = produto.imagem || "/assets/img/sem-imagem.png";

    listaProdutosGarcom.innerHTML += `
      <div class="produto-garcom">
        <img src="${imagem}" alt="${produto.nome}">

        <div class="produto-info">
          <strong>${produto.nome}</strong>
          <span>${formatarMoeda(produto.preco)}</span>
        </div>

        <button onclick="abrirAdicionarProduto(${produto.id})">
          <i class="fa-solid fa-plus"></i>
        </button>
      </div>
    `;
  });
}

async function abrirAdicionarProduto(produtoId) {
  const produto = produtos.find((p) => Number(p.id) === Number(produtoId));

  if (!produto) return;

  const { value: dados } = await Swal.fire({
    title: produto.nome,
    html: `
      <input id="qtdProduto" type="number" min="1" value="1" class="swal2-input" placeholder="Quantidade">
      <textarea id="obsProduto" class="swal2-textarea" placeholder="Observação: ex. sem cebola"></textarea>
    `,
    showCancelButton: true,
    confirmButtonText: "Adicionar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#ff5b00",
    preConfirm: () => {
      const quantidade = Number(document.getElementById("qtdProduto").value);
      const observacao = document.getElementById("obsProduto").value.trim();

      if (!quantidade || quantidade <= 0) {
        Swal.showValidationMessage("Informe uma quantidade válida.");
        return false;
      }

      return {
        quantidade,
        observacao
      };
    }
  });

  if (!dados) return;

  carrinhoComanda.push({
    produto_id: produto.id,
    nome: produto.nome,
    preco: Number(produto.preco),
    quantidade: dados.quantidade,
    observacao: dados.observacao
  });

  renderizarCarrinho();
}

function renderizarCarrinho() {
  itensComanda.innerHTML = "";

  if (!carrinhoComanda.length) {
    itensComanda.innerHTML = `
      <p class="vazio">Nenhum item adicionado.</p>
    `;
    totalComanda.textContent = formatarMoeda(0);
    return;
  }

  let total = 0;

  carrinhoComanda.forEach((item, index) => {
    const subtotal = item.preco * item.quantidade;
    total += subtotal;

    itensComanda.innerHTML += `
      <div class="item-comanda">
        <div>
          <strong>${item.quantidade}x ${item.nome}</strong>
          ${item.observacao ? `<small>Obs: ${item.observacao}</small>` : ""}
          <span>${formatarMoeda(subtotal)}</span>
        </div>

        <button onclick="removerItem(${index})">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    `;
  });

  totalComanda.textContent = formatarMoeda(total);
}

function removerItem(index) {
  carrinhoComanda.splice(index, 1);
  renderizarCarrinho();
}

btnEnviarComanda.addEventListener("click", async () => {
  const mesa_id = mesaSelect.value;
  const nomeGarcom = garcomNome.value.trim();

  if (!nomeGarcom) {
    Swal.fire({
      icon: "warning",
      title: "Nome obrigatório",
      text: "Informe o nome do garçom.",
      confirmButtonColor: "#ff5b00"
    });
    return;
  }

  if (!mesa_id) {
    Swal.fire({
      icon: "warning",
      title: "Mesa obrigatória",
      text: "Selecione uma mesa.",
      confirmButtonColor: "#ff5b00"
    });
    return;
  }

  if (!carrinhoComanda.length) {
    Swal.fire({
      icon: "warning",
      title: "Pedido vazio",
      text: "Adicione pelo menos um produto.",
      confirmButtonColor: "#ff5b00"
    });
    return;
  }

  try {
    btnEnviarComanda.disabled = true;
    btnEnviarComanda.textContent = "ENVIANDO...";

    const resposta = await fetch("/garcom/pedidos", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        mesa_id,
        garcom_nome: nomeGarcom,
        itens: carrinhoComanda.map((item) => ({
          produto_id: item.produto_id,
          quantidade: item.quantidade,
          observacao: item.observacao
        }))
      })
    });

    const data = await resposta.json();

    if (!resposta.ok) {
      Swal.fire({
        icon: "error",
        title: "Erro",
        text: data.erro || "Erro ao enviar pedido.",
        confirmButtonColor: "#ff5b00"
      });
      return;
    }

    carrinhoComanda = [];
    renderizarCarrinho();
    await carregarMesas();

    Swal.fire({
      icon: "success",
      title: "Pedido enviado!",
      text: `Pedido #${data.pedido_id} enviado para a cozinha.`,
      confirmButtonColor: "#ff5b00"
    });

  } catch (erro) {
    console.error("Erro ao enviar comanda:", erro);

    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Erro de conexão.",
      confirmButtonColor: "#ff5b00"
    });

  } finally {
    btnEnviarComanda.disabled = false;
    btnEnviarComanda.textContent = "ENVIAR PARA COZINHA";
  }
});

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

window.abrirAdicionarProduto = abrirAdicionarProduto;
window.removerItem = removerItem;

async function iniciarGarcom() {
  await carregarMesas();
  await carregarCategorias();
  await carregarProdutos();
  renderizarCarrinho();
}

iniciarGarcom();