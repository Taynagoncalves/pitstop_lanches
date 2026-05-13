const listaPedidos = document.getElementById("listaPedidos");
const btnAtivos    = document.getElementById("btnAtivos");
const btnHistorico = document.getElementById("btnHistorico");

const usuario = JSON.parse(localStorage.getItem("usuario"));

let modo = "ativos";

let configEntrega = {
  tempo_retirada: "20 a 30 minutos",
  tempo_entrega : "40 a 60 minutos"
};

if (!usuario) {
  window.location.href = "/";
}

function voltar() {
  window.location.href = "/home";
}

btnAtivos.addEventListener("click", () => {
  modo = "ativos";

  btnAtivos.classList.add("ativo");
  btnHistorico.classList.remove("ativo");

  carregarPedidos();
});

btnHistorico.addEventListener("click", () => {
  modo = "historico";

  btnHistorico.classList.add("ativo");
  btnAtivos.classList.remove("ativo");

  carregarPedidos();
});

// ─── BUSCAR CONFIGURAÇÃO DE TEMPO ─────────────────────────────────────────────

async function carregarConfigEntrega() {
  try {
    const resposta = await fetch("/area-entrega/config");

    if (!resposta.ok) {
      console.error("Erro ao buscar configuração de entrega.");
      return;
    }

    const config = await resposta.json();

    configEntrega = {
      tempo_retirada: config.tempo_retirada || "20 a 30 minutos",
      tempo_entrega : config.tempo_entrega  || "40 a 60 minutos"
    };

  } catch (erro) {
    console.error("Erro ao carregar tempo estimado:", erro);
  }
}

// ─── CARREGAR PEDIDOS ─────────────────────────────────────────────────────────

async function carregarPedidos() {
  try {
    const resposta = await fetch(`/cliente/pedidos/${usuario.id}`);

    if (!resposta.ok) {
      listaPedidos.innerHTML = `<p class="msg-vazia">Erro ao carregar pedidos.</p>`;
      return;
    }

    const pedidos = await resposta.json();

    listaPedidos.innerHTML = "";

    const pedidosFiltrados = pedidos.filter((pedido) => {
      // Oculta pedidos aguardando pagamento online
      if (pedido.status_pagamento === "aguardando_pagamento") return false;

      const ativo = pedido.status !== "concluido";

      if (modo === "ativos") return ativo;

      return !ativo;
    });

    if (pedidosFiltrados.length === 0) {
      listaPedidos.innerHTML = `
        <p class="msg-vazia">
          ${modo === "ativos" ? "Nenhum pedido ativo." : "Nenhum pedido no histórico."}
        </p>
      `;
      return;
    }

    pedidosFiltrados.forEach((pedido) => {
      let etapa = 1;

      if (pedido.status === "preparo")   etapa = 2;
      if (pedido.status === "entrega")   etapa = 3;
      if (pedido.status === "pronto")    etapa = 3;
      if (pedido.status === "concluido") etapa = 3;

      const ehEntrega = pedido.tipo_entrega === "entrega";

      const tempoEstimado = ehEntrega
        ? configEntrega.tempo_entrega
        : configEntrega.tempo_retirada;

      const textoEtapas = ehEntrega
        ? ["Recebido", "Em preparo", "Saiu para entrega"]
        : ["Recebido", "Em preparo", "Pronto"];

      const textoTipo      = ehEntrega ? "Entrega" : "Retirada";
      const formaPagamento = pedido.forma_pagamento_detalhe || pedido.tipo_pagamento || "Pagamento";
      const mostrarBotao   = pedido.status === "preparo" || pedido.status === "pronto";

      let aviso = "";

      if (pedido.status === "novo") {
        aviso = `
          <div class="aviso-status">
            <strong>!</strong>
            <p>Esperando a confirmação do Avenidão...</p>
          </div>
        `;
      }

      if (pedido.status === "preparo") {
        aviso = pedido.tipo_entrega === "entrega"
          ? `
            <div class="aviso-status">
              <strong>!</strong>
              <p>
                Nem sempre conseguimos atualizar o status do pedido para <b>"SAIU PARA ENTREGA"</b>.<br>
                Por favor, acompanhe seu pedido por aqui.
              </p>
            </div>
          `
          : `
            <div class="aviso-status">
              <strong>!</strong>
              <p>
                Nem sempre conseguimos atualizar o status do pedido para <b>"PRONTO"</b>.<br>
                Por favor, acompanhe seu pedido por aqui.
              </p>
            </div>
          `;
      }

      if (pedido.status === "entrega") {
        aviso = `
          <div class="aviso-status">
            <strong>!</strong>
            <p>Seu pedido saiu para entrega!</p>
          </div>
        `;
      }

      if (pedido.status === "pronto") {
        aviso = `
          <div class="aviso-status">
            <strong>!</strong>
            <p>Seu pedido está pronto para retirada!</p>
          </div>
        `;
      }

      const itensPedido = `
        <div class="detalhes-itens">
          <strong class="titulo-itens">Itens do pedido:</strong>

          ${
            pedido.itens && pedido.itens.length > 0
              ? pedido.itens.map((item) => `
                  <div class="item-pedido">
                    <p>${item.quantidade} ${item.nome}</p>
                    ${item.adicionais ? `<small>Adicionais: ${item.adicionais}</small>` : ""}
                    ${item.observacao ? `<small>Obs: ${item.observacao}</small>` : ""}
                  </div>
                `).join("")
              : `<small>Itens não encontrados.</small>`
          }
        </div>
      `;

      listaPedidos.innerHTML += `
        <div class="card-pedido">
          <h3>Pedido #${pedido.id}</h3>

          <p class="tipo-pedido">${textoTipo}</p>

          ${
            modo === "ativos"
              ? `
                <p class="tempo-estimado-pedido">
                  Tempo estimado: <strong>${tempoEstimado}</strong>
                </p>

                <div class="status-bar">
                  <div class="${etapa >= 1 ? "ativo" : ""}"></div>
                  <div class="${etapa >= 2 ? "ativo" : ""}"></div>
                  <div class="${etapa >= 3 ? "ativo" : ""}"></div>
                </div>

                <div class="status-texto">
                  <span>${textoEtapas[0]}</span>
                  <span>${textoEtapas[1]}</span>
                  <span>${textoEtapas[2]}</span>
                </div>
              `
              : ""
          }

          <div class="info-pagamento">
            <span>Forma de pagamento: ${formatarPagamento(formaPagamento)}</span>

            ${
              Number(pedido.taxa_entrega || 0) > 0
                ? `<small>Taxa de entrega: ${formatarMoeda(pedido.taxa_entrega)}</small>`
                : ""
            }

            <strong>Total: ${formatarMoeda(pedido.total)}</strong>

            ${itensPedido}
          </div>

          ${
            mostrarBotao
              ? `
                <div class="acoes-pedido">
                  <button class="btn-whatsapp" onclick="falarComLoja()">
                    Falar com a Loja
                  </button>

                  ${
                    pedido.tipo_entrega === "retirar"
                      ? `
                        <button class="btn-localizacao" onclick="abrirLocalizacaoLoja()">
                          Localização
                        </button>
                      `
                      : ""
                  }

                  <button class="btn-concluir" onclick="concluirPedidoCliente(${pedido.id})">
                    Concluir pedido
                  </button>
                </div>
              `
              : ""
          }

          ${aviso}
        </div>
      `;
    });

  } catch (erro) {
    console.error(erro);
    listaPedidos.innerHTML = `<p class="msg-vazia">Erro de conexão.</p>`;
  }
}

// ─── CONCLUIR PEDIDO ─────────────────────────────────────────────────────────

async function concluirPedidoCliente(id) {
  const result = await Swal.fire({
    title             : "Concluir pedido?",
    text              : "Tem certeza que deseja concluir este pedido?",
    icon              : "question",
    showCancelButton  : true,
    confirmButtonColor: "#ff5b00",
    cancelButtonColor : "#999",
    confirmButtonText : "Sim, concluir",
    cancelButtonText  : "Cancelar"
  });

  if (!result.isConfirmed) return;

  await fetch(`/cliente/pedido/${id}/concluir`, {
    method: "PUT"
  });

  await Swal.fire({
    title             : "Pedido concluído!",
    icon              : "success",
    confirmButtonColor: "#ff5b00",
    timer             : 1500,
    showConfirmButton : false
  });

  carregarPedidos();
}

// ─── AÇÕES ────────────────────────────────────────────────────────────────────

function falarComLoja() {
  window.open("https://wa.me/5545998269678", "_blank");
}

function abrirLocalizacaoLoja() {
  window.open(
    "https://www.google.com/maps/search/?api=1&query=Avenida+Papagaios+2191+Floresta+Cascavel+PR",
    "_blank"
  );
}

// ─── FORMATADORES ─────────────────────────────────────────────────────────────

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style   : "currency",
    currency: "BRL"
  });
}

function formatarPagamento(valor) {
  const mapa = {
    pix     : "Pix",
    credito : "Cartão de crédito",
    debito  : "Cartão de débito",
    dinheiro: "Dinheiro",
    online  : "Pagamento online",
    balcao  : "Pagamento no balcão",
    entrega : "Pagamento na entrega"
  };

  return mapa[valor] || valor;
}

// ─── INICIAR ──────────────────────────────────────────────────────────────────

async function iniciarPedidos() {
  await carregarConfigEntrega();
  await carregarPedidos();

  setInterval(async () => {
    await carregarConfigEntrega();
    await carregarPedidos();
  }, 5000);
}

iniciarPedidos();