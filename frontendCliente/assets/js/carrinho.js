const usuario = JSON.parse(localStorage.getItem("usuario"));

const listaCarrinho = document.getElementById("listaCarrinho");

const btnRetirar = document.getElementById("btnRetirar");
const btnEntrega = document.getElementById("btnEntrega");
const areaEntrega = document.getElementById("areaEntrega");

const cepCliente = document.getElementById("cepCliente");
const ruaCliente = document.getElementById("ruaCliente");
const bairroCliente = document.getElementById("bairroCliente");
const campoExtraEntrega = document.querySelector(".campo-extra-entrega");

const btnPagamentoEntrega = document.getElementById("btnPagamentoEntrega");
const btnPagamentoBalcao = document.getElementById("btnPagamentoBalcao");
const btnPagamentoOnline = document.getElementById("btnPagamentoOnline");

let tipoEntrega = "retirar";

if (!usuario) {
  Swal.fire({
    icon: "warning",
    title: "Faça login",
    text: "Você precisa estar logado para ver o carrinho.",
    confirmButtonColor: "#ff5b00"
  }).then(() => {
    window.location.href = "/";
  });
}

function preencherUsuario() {
  document.getElementById("nomeCliente").value = usuario?.nome || "";
  document.getElementById("telefoneCliente").value = usuario?.telefone || "";
}

function atualizarPagamentos() {
  if (tipoEntrega === "retirar") {
    btnPagamentoEntrega.classList.add("hidden");
    btnPagamentoBalcao.classList.remove("hidden");
  } else {
    btnPagamentoEntrega.classList.remove("hidden");
    btnPagamentoBalcao.classList.add("hidden");
  }

  btnPagamentoOnline.classList.remove("hidden");
}

function selecionarRetirada() {
  tipoEntrega = "retirar";

  btnRetirar.classList.add("ativo");
  btnEntrega.classList.remove("ativo");

  areaEntrega.classList.add("hidden");
  campoExtraEntrega.classList.add("hidden");

  cepCliente.value = "";
  ruaCliente.value = "";
  bairroCliente.value = "";

  atualizarPagamentos();
}

function selecionarEntrega() {
  tipoEntrega = "entrega";

  btnEntrega.classList.add("ativo");
  btnRetirar.classList.remove("ativo");

  areaEntrega.classList.remove("hidden");
  campoExtraEntrega.classList.remove("hidden");

  atualizarPagamentos();
}

async function carregarCarrinho() {
  const res = await fetch(`/carrinho/${usuario.id}`);
  const itens = await res.json();

  listaCarrinho.innerHTML = "";

  if (!itens.length) {
    listaCarrinho.innerHTML = `<p>Seu carrinho está vazio.</p>`;
    return;
  }

  itens.forEach((item) => {
    const precoProduto = Number(item.preco);
    const totalAdicionais = Number(item.total_adicionais || 0);
    const quantidade = Number(item.quantidade);

    const subtotal = (precoProduto + totalAdicionais) * quantidade;

    listaCarrinho.innerHTML += `
      <div class="item-carrinho">
        <img src="${item.imagem || "/assets/img/sem-imagem.png"}" alt="${item.nome}">

        <div class="info-item">
          <h4>${item.nome}</h4>

          ${
            totalAdicionais > 0
              ? `<small>Adicionais: R$ ${totalAdicionais.toFixed(2).replace(".", ",")}</small>`
              : ""
          }

          <div class="controle-qtd">
            <button onclick="alterarQuantidade(${item.id}, ${quantidade - 1})">−</button>
            <span>${quantidade}</span>
            <button onclick="alterarQuantidade(${item.id}, ${quantidade + 1})">+</button>
          </div>
        </div>

        <div class="acoes-item">
          <div class="editar">Editar</div>

          <button class="btn-lixeira" onclick="removerItem(${item.id})">
            🗑
          </button>

          <strong class="preco-item">
            R$ ${subtotal.toFixed(2).replace(".", ",")}
          </strong>
        </div>
      </div>
    `;
  });
}

cepCliente.addEventListener("input", async () => {
  const cep = cepCliente.value.replace(/\D/g, "");
  cepCliente.value = cep;

  if (cep.length !== 8) return;

  try {
    const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const dados = await resposta.json();

    if (dados.erro) {
      Swal.fire({
        icon: "error",
        title: "CEP inválido",
        text: "Digite um CEP válido.",
        confirmButtonColor: "#ff5b00"
      });

      cepCliente.value = "";
      ruaCliente.value = "";
      bairroCliente.value = "";
      return;
    }

    if (dados.localidade !== "Cascavel" || dados.uf !== "PR") {
      Swal.fire({
        icon: "warning",
        title: "Fora da área de entrega",
        text: "Aceitamos somente CEP de Cascavel - PR.",
        confirmButtonColor: "#ff5b00"
      });

      cepCliente.value = "";
      ruaCliente.value = "";
      bairroCliente.value = "";
      return;
    }

    ruaCliente.value = dados.logradouro || "";
    bairroCliente.value = dados.bairro || "";

  } catch (erro) {
    Swal.fire({
      icon: "error",
      title: "Erro ao buscar CEP",
      text: "Tente novamente.",
      confirmButtonColor: "#ff5b00"
    });
  }
});

async function alterarQuantidade(id, quantidade) {
  if (quantidade <= 0) {
    removerItem(id);
    return;
  }

  await fetch(`/carrinho/item/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ quantidade })
  });

  carregarCarrinho();
}

async function removerItem(id) {
  await fetch(`/carrinho/item/${id}`, {
    method: "DELETE"
  });

  carregarCarrinho();
}

function marcarPagamento(botao) {
  document.querySelectorAll(".opcao-pagamento").forEach((btn) => {
    btn.classList.remove("selecionado");
  });

  botao.classList.add("selecionado");
}

btnRetirar.addEventListener("click", selecionarRetirada);
btnEntrega.addEventListener("click", selecionarEntrega);

btnPagamentoEntrega.addEventListener("click", () => {
  marcarPagamento(btnPagamentoEntrega);

  Swal.fire({
    icon: "success",
    title: "Próxima etapa",
    text: "Pagamento na entrega selecionado.",
    confirmButtonColor: "#ff5b00"
  });
});

btnPagamentoBalcao.addEventListener("click", () => {
  marcarPagamento(btnPagamentoBalcao);

  Swal.fire({
    icon: "success",
    title: "Próxima etapa",
    text: "Pagamento no balcão selecionado.",
    confirmButtonColor: "#ff5b00"
  });
});

btnPagamentoOnline.addEventListener("click", () => {
  marcarPagamento(btnPagamentoOnline);

  Swal.fire({
    icon: "success",
    title: "Próxima etapa",
    text: "Pagamento online selecionado.",
    confirmButtonColor: "#ff5b00"
  });
});

function voltar() {
  window.location.href = "/home";
}

preencherUsuario();
carregarCarrinho();
selecionarRetirada();