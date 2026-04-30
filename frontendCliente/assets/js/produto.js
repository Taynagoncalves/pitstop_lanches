const params = new URLSearchParams(window.location.search);
const id = params.get("id");

const badgeCarrinho = document.getElementById("badgeCarrinho");
const badgePedidos = document.getElementById("badgePedidos");

badgeCarrinho.textContent = 0;
badgePedidos.textContent = 0;

let produto = null;
let adicionaisProduto = [];
let adicionaisSelecionados = {};
let adicionaisAberto = false;

async function carregarProduto() {
  const res = await fetch(`/produtos/${id}`);
  produto = await res.json();

  document.getElementById("imagemProduto").src =
    produto.imagem || "/assets/img/sem-imagem.png";

  document.getElementById("nomeProduto").textContent = produto.nome;
  document.getElementById("descProduto").textContent = produto.descricao || "";

  await carregarAdicionais();
  atualizarTotal();
}

async function carregarAdicionais() {
  const res = await fetch("/adicionais");
  const adicionais = await res.json();

  adicionaisProduto = adicionais.filter(
    (a) => a.grupo_id == produto.grupo_adicional_id && a.ativo === 1
  );

  renderizarAdicionais();
}

function renderizarAdicionais() {
  const area = document.getElementById("areaAdicionais");

  if (!produto.grupo_adicional_id || adicionaisProduto.length === 0) {
    area.innerHTML = "";
    return;
  }

  area.innerHTML = `
    <div class="topo-adicionais">
      <button class="btn-adicionais" onclick="alternarAdicionais()">
        Adicionais
      </button>

      ${
        adicionaisAberto
          ? `<button class="btn-fechar-adicionais" onclick="alternarAdicionais()">Fechar Adicionais</button>`
          : ""
      }
    </div>
  `;

  if (!adicionaisAberto) return;

  adicionaisProduto.forEach((adicional) => {
    const qtd = adicionaisSelecionados[adicional.id] || 0;

    area.innerHTML += `
      <div class="linha-adicional">
        <strong>${adicional.nome}</strong>

        <span class="valor-adicional">
          + ${Number(adicional.valor).toFixed(2).replace(".", ",")}
        </span>

        <div class="controle-qtd">
          <button onclick="diminuirAdicional(${adicional.id})">−</button>
          <span>${qtd}</span>
          <button onclick="aumentarAdicional(${adicional.id})">+</button>
        </div>
      </div>
    `;
  });
}

function alternarAdicionais() {
  adicionaisAberto = !adicionaisAberto;
  renderizarAdicionais();
}

function aumentarAdicional(idAdicional) {
  adicionaisSelecionados[idAdicional] =
    (adicionaisSelecionados[idAdicional] || 0) + 1;

  renderizarAdicionais();
  atualizarTotal();
}

function diminuirAdicional(idAdicional) {
  if (!adicionaisSelecionados[idAdicional]) return;

  adicionaisSelecionados[idAdicional]--;

  if (adicionaisSelecionados[idAdicional] <= 0) {
    delete adicionaisSelecionados[idAdicional];
  }

  renderizarAdicionais();
  atualizarTotal();
}
async function abrirModalCarrinho() {
  const usuario = JSON.parse(localStorage.getItem("usuario"));

  if (!usuario) {
    Swal.fire({
      icon: "warning",
      title: "Faça login",
      text: "Você precisa estar logado para ver o carrinho.",
      confirmButtonColor: "#ff5b00"
    });
    return;
  }

  const modal = document.getElementById("modalCarrinho");
  const areaItens = document.getElementById("itensCarrinhoModal");
  const totalArea = document.getElementById("totalCarrinhoModal");

  const resposta = await fetch(`/carrinho/${usuario.id}`);
  const itens = await resposta.json();

  areaItens.innerHTML = "";
  let total = 0;

  if (itens.length === 0) {
    areaItens.innerHTML = `<p>Seu carrinho está vazio.</p>`;
  }

  itens.forEach((item) => {
    const precoProduto = Number(item.preco);
    const totalAdicionais = Number(item.total_adicionais || 0);
     const quantidade = Number(item.quantidade);

    const subtotal = (precoProduto + totalAdicionais) * quantidade;
    total += subtotal;

    areaItens.innerHTML += `
      <div class="item-modal-carrinho">
        <img src="${item.imagem || "/assets/img/sem-imagem.png"}">

        <div>
          <h4>${item.nome}</h4>
          <p>Qtd: ${item.quantidade}</p>
        </div>

        <strong>R$ ${subtotal.toFixed(2).replace(".", ",")}</strong>
      </div>
    `;
  });

  totalArea.textContent = "R$ " + total.toFixed(2).replace(".", ",");
  modal.classList.add("aberto");
}

function fecharModalCarrinho() {
  document.getElementById("modalCarrinho").classList.remove("aberto");
}

document.getElementById("fecharCarrinho").addEventListener("click", fecharModalCarrinho);

document.getElementById("btnFinalizarCarrinho").addEventListener("click", () => {
  window.location.href = "/carrinho";
});

function fecharModalCarrinho() {
  document.getElementById("modalCarrinho").classList.remove("aberto");
}

document.querySelector(".carrinho-area").addEventListener("click", abrirModalCarrinho);

document.getElementById("fecharCarrinho").addEventListener("click", fecharModalCarrinho);

document.getElementById("btnFinalizarCarrinho").addEventListener("click", () => {
  window.location.href = "/carrinho";
});

function atualizarTotal() {
  let total = Number(produto.preco);

  adicionaisProduto.forEach((adicional) => {
    const qtd = adicionaisSelecionados[adicional.id] || 0;
    total += Number(adicional.valor) * qtd;
  });

  document.getElementById("total").textContent =
    "R$ " + total.toFixed(2).replace(".", ",");
}

function voltar() {
  window.location.href = "/home";
}
async function atualizarBadgeCarrinho() {
  const usuario = JSON.parse(localStorage.getItem("usuario"));

  if (!usuario) {
    badgeCarrinho.textContent = 0;
    return;
  }

  const res = await fetch(`/carrinho/contador/${usuario.id}`);
  const dados = await res.json();

  badgeCarrinho.textContent = dados.total || 0;
}

document.querySelector(".btn-add").addEventListener("click", async () => {
  const usuario = JSON.parse(localStorage.getItem("usuario"));

  if (!usuario) {
    Swal.fire({
      icon: "warning",
      title: "Faça login",
      text: "Você precisa estar logado para adicionar ao carrinho.",
      confirmButtonColor: "#ff5b00"
    });
    return;
  }

  const observacao = document.getElementById("observacao").value;

  const adicionais = Object.keys(adicionaisSelecionados).map((id) => {
    return {
      adicional_id: Number(id),
      quantidade: adicionaisSelecionados[id]
    };
  });

  try {
    const resposta = await fetch("/carrinho/adicionar", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        usuario_id: usuario.id,
        produto_id: produto.id,
        quantidade: 1,
        observacao,
        adicionais
      })
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      Swal.fire({
        icon: "error",
        title: "Erro",
        text: dados.erro || "Erro ao adicionar ao carrinho",
        confirmButtonColor: "#ff5b00"
      });
      return;
    }

    await atualizarBadgeCarrinho();

    Swal.fire({
      icon: "success",
      title: "Adicionado!",
      text: "Produto adicionado ao carrinho.",
      timer: 1600,
      showConfirmButton: false
    });

  } catch (erro) {
    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Não foi possível conectar com o servidor.",
      confirmButtonColor: "#ff5b00"
    });
  }
});
document.querySelector(".carrinho-area").addEventListener("click", abrirModalCarrinho);
carregarProduto();
atualizarBadgeCarrinho();