const listaPedidos = document.getElementById("listaPedidos");
const semPedidos = document.getElementById("semPedidos");

const totalPedidos = document.getElementById("totalPedidos");
const totalPagoHoje = document.getElementById("totalPagoHoje");
const totalClientes = document.getElementById("totalClientes");

const btnStatusLoja = document.getElementById("btnStatusLoja");
const textoStatusLoja = document.getElementById("textoStatusLoja");

let lojaAberta = true;
let pedidos = [];
let somLiberado = false;
let tocandoSomPedido = false;

const audioNotificacao = new Audio("/admin/assets/audio/notificacao.mp3");
audioNotificacao.volume = 0.7;
audioNotificacao.loop = true;

document.addEventListener(
  "click",
  () => {
    audioNotificacao
      .play()
      .then(() => {
        audioNotificacao.pause();
        audioNotificacao.currentTime = 0;
        somLiberado = true;
      })
      .catch(() => {});
  },
  { once: true }
);

function iniciarSomPedidoNovo() {
  if (tocandoSomPedido) return;

  tocandoSomPedido = true;
  audioNotificacao.currentTime = 0;

  audioNotificacao.play().catch(() => {
    console.log("Som bloqueado. Clique uma vez na tela do admin.");
  });
}

function pararSomPedidoNovo() {
  tocandoSomPedido = false;
  audioNotificacao.pause();
  audioNotificacao.currentTime = 0;
}

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function formatarDataPedido(data) {
  const d = new Date(data);

  return (
    d.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit"
    }) +
    " às " +
    d.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit"
    })
  );
}

async function carregarStatusLoja() {
  const resposta = await fetch("/configuracoes/loja");
  const dados = await resposta.json();

  lojaAberta = dados.loja_aberta === 1;
  atualizarBotaoLoja();
}

function atualizarBotaoLoja() {
  if (lojaAberta) {
    btnStatusLoja.classList.remove("desligado");
    btnStatusLoja.classList.add("ligado");
    textoStatusLoja.textContent = "LIGADO";
  } else {
    btnStatusLoja.classList.remove("ligado");
    btnStatusLoja.classList.add("desligado");
    textoStatusLoja.textContent = "DESLIGADO";
  }
}

btnStatusLoja.addEventListener("click", async () => {
  lojaAberta = !lojaAberta;

  await fetch("/configuracoes/loja", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      loja_aberta: lojaAberta ? 1 : 0
    })
  });

  atualizarBotaoLoja();
});

async function carregarPedidos() {
  const resposta = await fetch("/admin/pedidos");

  if (!resposta.ok) {
    console.error(await resposta.text());
    return;
  }

  const dados = await resposta.json();

  const existePedidoNovo = dados.some((pedido) => pedido.status === "novo");

  if (existePedidoNovo) {
    iniciarSomPedidoNovo();
  } else {
    pararSomPedidoNovo();
  }

  pedidos = dados;
  renderizarPedidos(pedidos);
}

function renderizarPedidos(lista) {
  listaPedidos.innerHTML = "";

  if (!lista.length) {
    semPedidos.style.display = "block";
    return;
  }

  semPedidos.style.display = "none";

  lista.forEach((pedido) => {
    const tipoEntrega =
      pedido.tipo_entrega === "entrega" ? "Entrega" : "Retirar";

    let textoPagamento = "Pagamento";
    if (pedido.tipo_pagamento === "online") textoPagamento = "Pagou Online";
    if (pedido.tipo_pagamento === "balcao") textoPagamento = "Pagar no Balcão";
    if (pedido.tipo_pagamento === "entrega") textoPagamento = "Pagar na Entrega";

    let textoStatus = "Novo";
    if (pedido.status === "preparo") textoStatus = "Em Preparo";
    if (pedido.status === "entrega") textoStatus = "Saiu para Entrega";
    if (pedido.status === "pronto") textoStatus = "Pronto";
    if (pedido.status === "concluido") textoStatus = "Concluído";

    let botaoAcao = "";

    if (pedido.status === "novo") {
      botaoAcao = `
        <button class="btn-aceitar" onclick="aceitarPedido(${pedido.id})">
          Aceitar
        </button>
      `;
    }

    if (pedido.status === "preparo" && pedido.tipo_entrega === "retirar") {
      botaoAcao = `
        <button class="btn-pronto" onclick="alterarStatusPedido(${pedido.id}, 'pronto')">
          Pronto
        </button>
      `;
    }

    if (pedido.status === "preparo" && pedido.tipo_entrega === "entrega") {
      botaoAcao = `
        <button class="btn-pronto" onclick="alterarStatusPedido(${pedido.id}, 'entrega')">
          Despachar
        </button>
      `;
    }

    if (pedido.status === "entrega" || pedido.status === "pronto") {
      botaoAcao = `
        <button class="btn-pronto" onclick="alterarStatusPedido(${pedido.id}, 'concluido')">
          Concluir
        </button>
      `;
    }

    listaPedidos.innerHTML += `
      <div class="pedido-card ${pedido.status}">
        <div class="pedido-topo">
          <span class="badge-novo">${textoStatus}</span>
          <strong>#${pedido.id}</strong>
        </div>

        <div class="pedido-corpo">
          <div class="pedido-cliente">
            <p>👤 ${pedido.nome_cliente}</p>
            <p>📍 <span>${tipoEntrega}</span></p>
            <p>${formatarDataPedido(pedido.criado_em)}</p>
          </div>

          <div class="pedido-pagamento">
            💵 ${textoPagamento}
          </div>

          <div class="pedido-total">
            ${formatarMoeda(pedido.total)}
          </div>

         <div class="pedido-acoes">

  ${botaoAcao}

  <button class="btn-ver" onclick="verDetalhesPedido(${pedido.id})">
    Ver
  </button>

  <button class="btn-imprimir" onclick="imprimirPedido(${pedido.id})">
    🖨️
  </button>

</div>
    `;
  });
}

async function verDetalhesPedido(id) {
  try {
    const resposta = await fetch(`/admin/pedidos/${id}/detalhes`);
    const pedido = await resposta.json();

    if (!resposta.ok) {
      Swal.fire("Erro", pedido.erro || "Erro ao buscar pedido", "error");
      return;
    }

    const itensHtml = pedido.itens.map((item) => `
      <div style="margin-bottom:12px;">
        <strong>${item.quantidade}x ${item.nome}</strong>

        ${
          item.adicionais
            ? `<br><small><b>Adicionais:</b> ${item.adicionais}</small>`
            : ""
        }

        ${
          item.observacao
            ? `<br><small><b>Obs:</b> ${item.observacao}</small>`
            : ""
        }
      </div>
    `).join("");

    Swal.fire({
      title: `Pedido #${pedido.id}`,
      width: 600,
      html: `
        <div style="text-align:left;">
          <p><b>Cliente:</b> ${pedido.nome_cliente}</p>
          <p><b>Telefone:</b> ${pedido.telefone_cliente || "Não informado"}</p>
          <p><b>Tipo:</b> ${pedido.tipo_entrega === "entrega" ? "Entrega" : "Retirada"}</p>

          ${
            pedido.tipo_entrega === "entrega"
              ? `
                <p><b>Endereço:</b> ${pedido.rua}, ${pedido.numero}</p>
                <p><b>Bairro:</b> ${pedido.bairro}</p>
                <p><b>Complemento:</b> ${pedido.complemento || "Não informado"}</p>
                <p><b>Taxa entrega:</b> R$ ${Number(pedido.taxa_entrega || 0).toFixed(2).replace(".", ",")}</p>
              `
              : ""
          }

          <hr>

          <p>
  <b>Pagamento:</b>
  ${pedido.forma_pagamento_detalhe || pedido.tipo_pagamento}
</p>

${
  pedido.precisa_troco == 1
    ? `
      <p>
        <b>Precisa de troco:</b> Sim
      </p>

      <p>
        <b>Troco para:</b>
        R$ ${Number(pedido.troco_para || 0)
          .toFixed(2)
          .replace(".", ",")}
      </p>
    `
    : `
      <p>
        <b>Precisa de troco:</b> Não
      </p>
    `
}

<p>
  <b>Total:</b>
  R$ ${Number(pedido.total)
    .toFixed(2)
    .replace(".", ",")}
</p>
          <hr>

          <h3>Itens do pedido</h3>
          ${itensHtml}
        </div>
      `,
      confirmButtonText: "Fechar",
      confirmButtonColor: "#ff5b00"
    });

  } catch (erro) {
    console.log(erro);
    Swal.fire("Erro", "Erro de conexão", "error");
  }
}

async function alterarStatusPedido(id, status) {
  const resposta = await fetch(`/admin/pedido/${id}/status`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ status })
  });

  if (!resposta.ok) {
    alert("Erro ao atualizar pedido");
    return;
  }

  await carregarPedidos();
  await carregarResumoDashboard();
}

async function aceitarPedido(id) {
  await alterarStatusPedido(id, "preparo");
  pararSomPedidoNovo();
}

async function carregarResumoDashboard() {
  const resposta = await fetch("/dashboard/resumo");

  if (!resposta.ok) {
    console.error(await resposta.text());
    return;
  }

  const dados = await resposta.json();

  totalPedidos.textContent = dados.totalPedidos || 0;
  totalPagoHoje.textContent = formatarMoeda(dados.totalPagoHoje || 0);
  totalClientes.textContent = dados.totalClientes || 0;
}


window.verDetalhesPedido = verDetalhesPedido;

async function iniciarTela() {
  await carregarStatusLoja();
  await carregarResumoDashboard();
  await carregarPedidos();
}

iniciarTela();

setInterval(() => {
  carregarPedidos();
}, 5000);