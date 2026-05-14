const params = new URLSearchParams(window.location.search);
const id = params.get("id");
const itemId = params.get("itemId");
const modoEdicao = params.get("modo") === "editar";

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
  await carregarItemEdicao(); // 🔥 IMPORTANTE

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

// 🔥 CARREGAR ITEM PARA EDIÇÃO
async function carregarItemEdicao() {
  if (!modoEdicao || !itemId) return;

  const res = await fetch(`/carrinho/item/${itemId}`);
  const item = await res.json();

  document.getElementById("observacao").value = item.observacao || "";

  adicionaisSelecionados = {};

  item.adicionais.forEach((a) => {
    adicionaisSelecionados[a.adicional_id] = a.quantidade;
  });

  adicionaisAberto = true;
  renderizarAdicionais();
  atualizarTotal();

  document.querySelector(".btn-add").textContent = "Salvar alterações";
}

// 🔥 TOTAL
function atualizarTotal() {
  let total = Number(produto.preco);

  adicionaisProduto.forEach((adicional) => {
    const qtd = adicionaisSelecionados[adicional.id] || 0;
    total += Number(adicional.valor) * qtd;
  });

  document.getElementById("total").textContent =
    "R$ " + total.toFixed(2).replace(".", ",");
}

// 🔥 BOTÃO ADICIONAR / EDITAR
document.querySelector(".btn-add").addEventListener("click", async () => {
  const usuario = JSON.parse(localStorage.getItem("usuario"));

  if (!usuario) {
    Swal.fire({
      icon: "warning",
      title: "Faça login",
      text: "Você precisa estar logado para adicionar ao carrinho.",
      showCancelButton   : true,
      confirmButtonText  : "Fazer login",
      cancelButtonText   : "Cadastrar-se",
      confirmButtonColor : "#ff5b00",
      cancelButtonColor  : "#b71c1c"
    }).then((result) => {
      if (result.isConfirmed) {
        window.location.href = "/login";
      } else if (result.dismiss === Swal.DismissReason.cancel) {
        window.location.href = "/cadastro";
      }
    });
    return;
  }

  const observacao = document.getElementById("observacao").value;

  const adicionais = Object.keys(adicionaisSelecionados).map((id) => ({
    adicional_id: Number(id),
    quantidade: adicionaisSelecionados[id]
  }));

  try {
    const url = modoEdicao
    ? `/carrinho/item/${itemId}/editar`
    : "/carrinho/adicionar";
 
    const metodo = modoEdicao ? "PUT" : "POST";

    const resposta = await fetch(url, {
      method: metodo,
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
        text: dados.erro || "Erro ao salvar",
        confirmButtonColor: "#ff5b00"
      });
      return;
    }

    await atualizarBadgeCarrinho();

    Swal.fire({
      icon: "success",
      title: modoEdicao ? "Atualizado!" : "Adicionado!",
      text: modoEdicao
        ? "Item atualizado no carrinho."
        : "Produto adicionado.",
      timer: 1500,
      showConfirmButton: false
    });

    setTimeout(() => {
  window.location.href = modoEdicao ? "/carrinho" : "/home";
}, 1200);


  } catch (erro) {
    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Erro de conexão",
      confirmButtonColor: "#ff5b00"
    });
  }
});

// 🔥 BADGE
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
function voltar() {
  window.location.href = "/home";
}

window.voltar = voltar;
// 🔥 INICIAR
carregarProduto();
atualizarBadgeCarrinho();