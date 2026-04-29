const usuario = JSON.parse(localStorage.getItem("usuario"));

const listaCarrinho = document.getElementById("listaCarrinho");
const btnRetirar = document.getElementById("btnRetirar");
const btnEntrega = document.getElementById("btnEntrega");
const areaEntrega = document.getElementById("areaEntrega");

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

async function carregarCarrinho() {
  const res = await fetch(`/carrinho/${usuario.id}`);
  const itens = await res.json();

  listaCarrinho.innerHTML = "";

  if (!itens.length) {
    listaCarrinho.innerHTML = `<p>Seu carrinho está vazio.</p>`;
    return;
  }

  itens.forEach((item) => {
    const subtotal = Number(item.preco) * Number(item.quantidade);

    listaCarrinho.innerHTML += `
      <div class="item-carrinho">
        <img src="${item.imagem || "/assets/img/sem-imagem.png"}" alt="${item.nome}">

        <div class="info-item">
          <h4>${item.nome}</h4>

          <div class="controle-qtd">
            <button onclick="alterarQuantidade(${item.id}, ${item.quantidade - 1})">−</button>
            <span>${item.quantidade}</span>
            <button onclick="alterarQuantidade(${item.id}, ${item.quantidade + 1})">+</button>
          </div>
        </div>

        <div class="acoes-item">
          <div class="editar">Editar</div>
          <button class="btn-lixeira" onclick="removerItem(${item.id})">🗑</button>

          <strong class="preco-item">
            R$ ${subtotal.toFixed(2).replace(".", ",")}
          </strong>
        </div>
      </div>
    `;
  });
}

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

btnRetirar.addEventListener("click", () => {
  tipoEntrega = "retirar";

  btnRetirar.classList.add("ativo");
  btnEntrega.classList.remove("ativo");

  areaEntrega.classList.add("hidden");

  document.querySelector(".campo-extra-entrega").classList.add("hidden");

  document.getElementById("btnPagamentoEntrega").style.display = "none";
  document.getElementById("btnPagamentoBalcao").style.display = "block";
});

btnEntrega.addEventListener("click", () => {
  tipoEntrega = "entrega";

  btnEntrega.classList.add("ativo");
  btnRetirar.classList.remove("ativo");

  areaEntrega.classList.remove("hidden");

  document.querySelector(".campo-extra-entrega").classList.remove("hidden");

  document.getElementById("btnPagamentoEntrega").style.display = "block";
  document.getElementById("btnPagamentoBalcao").style.display = "none";
});

document.getElementById("btnPagamentoEntrega").addEventListener("click", () => {
  Swal.fire("Próxima etapa", "Pagamento na entrega selecionado.", "success");
});

document.getElementById("btnPagamentoBalcao").addEventListener("click", () => {
  Swal.fire("Próxima etapa", "Pagamento no balcão selecionado.", "success");
});

document.getElementById("btnPagamentoOnline").addEventListener("click", () => {
  Swal.fire("Próxima etapa", "Pagamento online selecionado.", "success");
});

function voltar() {
  window.location.href = "/home";
}

preencherUsuario();
carregarCarrinho();

document.getElementById("btnPagamentoEntrega").style.display = "none";