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

  if (!adicionaisAberto) {
    return;
  }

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

carregarProduto();