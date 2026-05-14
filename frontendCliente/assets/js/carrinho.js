const usuario = JSON.parse(localStorage.getItem("usuario"));

const listaCarrinho = document.getElementById("listaCarrinho");

const btnRetirar = document.getElementById("btnRetirar");
const btnEntrega = document.getElementById("btnEntrega");
const areaEntrega = document.getElementById("areaEntrega");

const cepCliente        = document.getElementById("cepCliente");
const ruaCliente        = document.getElementById("ruaCliente");
const bairroCliente     = document.getElementById("bairroCliente");
const telefoneCliente   = document.getElementById("telefoneCliente");
const campoExtraEntrega = document.querySelector(".campo-extra-entrega");

const btnPagamentoEntrega = document.getElementById("btnPagamentoEntrega");
const btnPagamentoBalcao  = document.getElementById("btnPagamentoBalcao");
const btnPagamentoOnline  = document.getElementById("btnPagamentoOnline");
const btnEnviarPedido     = document.getElementById("btnEnviarPedido");

let totalCarrinho = 0;
let taxaEntrega   = 0;
let somenteRetirada = false;
let tipoEntrega   = "retirar";

let pagamentoSelecionado        = null;
let detalhePagamentoSelecionado = null;
let precisaTrocoSelecionado     = false;
let trocoParaSelecionado        = null;

let pedidoCriadoId    = null;
let pedidoCriadoTotal = null;

// ─── Configuração de entrega ──────────────────────────────────────────────────

async function carregarConfigEntrega() {
  const resposta = await fetch("/area-entrega/config");
  const config   = await resposta.json();
  somenteRetirada = config.somente_retirada === 1;
}

// ─── Usuário ──────────────────────────────────────────────────────────────────

function preencherUsuario() {
  if (!usuario) return; // visitante preenche manualmente

  const nomeInput     = document.getElementById("nomeCliente");
  const telefoneInput = document.getElementById("telefoneCliente");

  if (nomeInput)     nomeInput.value     = usuario?.nome || usuario?.name || "";
  if (telefoneInput) telefoneInput.value = aplicarMascaraTelefone(usuario?.telefone || usuario?.celular || usuario?.whatsapp || "");
}

function aplicarMascaraTelefone(valor) {
  let n = String(valor || "").replace(/\D/g, "").slice(0, 11);
  if (n.length <= 2)  return n;
  if (n.length <= 6)  return n.replace(/^(\d{2})(\d{0,4})/, "($1) $2");
  if (n.length <= 10) return n.replace(/^(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3");
  return n.replace(/^(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3");
}

function telefoneValido(telefone) {
  const n = telefone.replace(/\D/g, "");
  if (n.length < 10 || n.length > 11) return false;
  if (/^(\d)\1+$/.test(n))            return false;
  if (n.startsWith("00"))             return false;
  return true;
}

telefoneCliente.addEventListener("input", () => {
  telefoneCliente.value = aplicarMascaraTelefone(telefoneCliente.value);
});

// ─── Pagamento ────────────────────────────────────────────────────────────────

function limparPagamentoSelecionado() {
  pagamentoSelecionado        = null;
  detalhePagamentoSelecionado = null;
  precisaTrocoSelecionado     = false;
  trocoParaSelecionado        = null;

  document.querySelectorAll(".opcao-pagamento").forEach((btn) => {
    btn.classList.remove("selecionado");
  });

  btnEnviarPedido.classList.add("hidden");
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

// ─── Trocar forma de pagamento ────────────────────────────────────────────────

window.trocarFormaPagamento = function () {
  const areaPagamento = document.getElementById("areaPagamentoOnline");
  areaPagamento.classList.add("hidden");
  areaPagamento.innerHTML = "";

  if (window.paymentBrickController) {
    window.paymentBrickController.unmount();
    window.paymentBrickController = null;
  }

  pagamentoSelecionado        = null;
  detalhePagamentoSelecionado = null;
  precisaTrocoSelecionado     = false;
  trocoParaSelecionado        = null;

  document.querySelectorAll(".opcao-pagamento").forEach((btn) => {
    btn.classList.remove("selecionado");
  });

  btnEnviarPedido.classList.remove("hidden");
  btnEnviarPedido.textContent = "Confirmar pagamento";
};

// ─── Tipo de entrega ──────────────────────────────────────────────────────────

function selecionarRetirada() {
  tipoEntrega = "retirar";
  taxaEntrega = 0;

  btnRetirar.classList.add("ativo");
  btnEntrega.classList.remove("ativo");

  areaEntrega.classList.add("hidden");
  campoExtraEntrega.classList.add("hidden");

  cepCliente.value    = "";
  ruaCliente.value    = "";
  bairroCliente.value = "";

  atualizarPagamentos();
  limparPagamentoSelecionado();
  renderizarTotalCarrinho();
}

function selecionarEntrega() {
  if (somenteRetirada) {
    Swal.fire({
      icon              : "warning",
      title             : "Entrega indisponível",
      text              : "Não estamos entregando no momento, somente pedidos para retirar ou consumo no local.",
      confirmButtonColor: "#ff5b00"
    });
    selecionarRetirada();
    return;
  }

  tipoEntrega = "entrega";

  btnEntrega.classList.add("ativo");
  btnRetirar.classList.remove("ativo");

  areaEntrega.classList.remove("hidden");
  campoExtraEntrega.classList.remove("hidden");

  atualizarPagamentos();
  limparPagamentoSelecionado();
  renderizarTotalCarrinho();
}

// ─── Carrinho ─────────────────────────────────────────────────────────────────

async function carregarCarrinho() {
  // Visitante sem login — carrinho vazio, campos preenchíveis manualmente
  if (!usuario) {
    listaCarrinho.innerHTML = `
      <p style="font-size:13px;color:#777;margin:8px 0;">
        Faça login para ver os itens do seu carrinho.
      </p>
    `;
    renderizarTotalCarrinho();
    return;
  }

  const res   = await fetch(`/carrinho/${usuario.id}`);
  const itens = await res.json();

  listaCarrinho.innerHTML = "";
  totalCarrinho = 0;

  if (!itens.length) {
    listaCarrinho.innerHTML = `<p>Seu carrinho está vazio.</p>`;
    renderizarTotalCarrinho();
    return;
  }

  itens.forEach((item) => {
    const precoProduto    = Number(item.preco);
    const totalAdicionais = Number(item.total_adicionais || 0);
    const quantidade      = Number(item.quantidade);
    const subtotal        = (precoProduto + totalAdicionais) * quantidade;

    totalCarrinho += subtotal;

    listaCarrinho.innerHTML += `
      <div class="item-carrinho item-carrinho-compacto">
        <div class="info-item">
          <h4>${item.nome}</h4>
          ${item.adicionais_nomes ? `<small><b>Adicionais:</b> ${item.adicionais_nomes}</small>` : ""}
          ${item.observacao       ? `<small><b>Obs:</b> ${item.observacao}</small>`               : ""}

          <div class="controle-qtd">
            <button onclick="alterarQuantidade(${item.id}, ${quantidade - 1})">−</button>
            <span>${quantidade}</span>
            <button onclick="alterarQuantidade(${item.id}, ${quantidade + 1})">+</button>
          </div>
        </div>

        <div class="acoes-item">
          <button class="editar" onclick="editarItemCarrinho(${item.id}, ${item.produto_id})">Editar</button>
          <button class="btn-lixeira" onclick="removerItem(${item.id})">🗑</button>
          <strong class="preco-item">R$ ${subtotal.toFixed(2).replace(".", ",")}</strong>
        </div>
      </div>
    `;
  });

  renderizarTotalCarrinho();
}

function renderizarTotalCarrinho() {
  const areaTotal = document.getElementById("areaTotalCarrinho");
  if (!areaTotal) return;

  const totalFinal = totalCarrinho + (taxaEntrega || 0);

  areaTotal.innerHTML = `
    <div class="resumo-total">
      <p>Subtotal: <strong>${formatarMoeda(totalCarrinho)}</strong></p>
      ${tipoEntrega === "entrega" && taxaEntrega > 0
        ? `<p>Taxa de entrega: <strong>${formatarMoeda(taxaEntrega)}</strong></p>`
        : ""}
      <hr>
      <p class="total-final">Total: <strong>${formatarMoeda(totalFinal)}</strong></p>
    </div>
  `;
}

function editarItemCarrinho(itemId, produtoId) {
  salvarEstadoCarrinho();
  window.location.href = `/produto?id=${produtoId}&itemId=${itemId}&modo=editar&voltar=carrinho`;
}

// ─── CEP ──────────────────────────────────────────────────────────────────────

cepCliente.addEventListener("input", async () => {
  const cep = cepCliente.value.replace(/\D/g, "");
  cepCliente.value = cep;

  taxaEntrega = 0;
  renderizarTotalCarrinho();

  if (cep.length !== 8) return;

  try {
    const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const dados    = await resposta.json();

    if (dados.erro) {
      Swal.fire({ icon: "error", title: "CEP inválido", text: "Digite um CEP válido.", confirmButtonColor: "#ff5b00" });
      cepCliente.value = ruaCliente.value = bairroCliente.value = "";
      return;
    }

    if (dados.localidade !== "Cascavel" || dados.uf !== "PR") {
      Swal.fire({ icon: "warning", title: "Fora da área de entrega", text: "Aceitamos somente CEP de Cascavel - PR.", confirmButtonColor: "#ff5b00" });
      cepCliente.value = ruaCliente.value = bairroCliente.value = "";
      return;
    }

    ruaCliente.value    = dados.logradouro || "";
    bairroCliente.value = dados.bairro     || "";

    await calcularEntregaCliente();

  } catch {
    Swal.fire({ icon: "error", title: "Erro ao buscar CEP", text: "Tente novamente.", confirmButtonColor: "#ff5b00" });
  }
});

async function calcularEntregaCliente() {
  const bairro = bairroCliente.value.trim();
  if (!bairro) return;

  btnEnviarPedido.disabled    = true;
  btnEnviarPedido.textContent = "Calculando entrega…";

  const resposta = await fetch("/area-entrega/calcular", {
    method : "POST",
    headers: { "Content-Type": "application/json" },
    body   : JSON.stringify({ bairro })
  });

  const dados = await resposta.json();

  btnEnviarPedido.disabled    = false;
  btnEnviarPedido.textContent = "Enviar pedido";

  if (!resposta.ok) {
    taxaEntrega = 0;
    renderizarTotalCarrinho();
    Swal.fire({ icon: "warning", title: "Fora da área de entrega", text: dados.erro || "Não entregamos nesse bairro.", confirmButtonColor: "#ff5b00" });
    return;
  }

  taxaEntrega = Number(dados.taxa_entrega || 0);
  renderizarTotalCarrinho();
}

// ─── Quantidade / remover ─────────────────────────────────────────────────────

async function alterarQuantidade(id, quantidade) {
  if (quantidade <= 0) { removerItem(id); return; }

  await fetch(`/carrinho/item/${id}/quantidade`, {
    method : "PUT",
    headers: { "Content-Type": "application/json" },
    body   : JSON.stringify({ quantidade })
  });

  await carregarCarrinho();
}

async function removerItem(id) {
  await fetch(`/carrinho/item/${id}`, { method: "DELETE" });
  await carregarCarrinho();
}

// ─── Seleção de pagamento ─────────────────────────────────────────────────────

function marcarPagamento(botao) {
  document.querySelectorAll(".opcao-pagamento").forEach((btn) => btn.classList.remove("selecionado"));
  botao.classList.add("selecionado");
}

btnRetirar.addEventListener("click", selecionarRetirada);
btnEntrega.addEventListener("click", selecionarEntrega);

btnPagamentoEntrega.addEventListener("click", () => {
  marcarPagamento(btnPagamentoEntrega);
  escolherPagamentoPresencial("entrega");
});

btnPagamentoBalcao.addEventListener("click", () => {
  marcarPagamento(btnPagamentoBalcao);
  escolherPagamentoPresencial("balcao");
});

btnPagamentoOnline.addEventListener("click", () => {
  marcarPagamento(btnPagamentoOnline);
  escolherPagamentoOnline();
});

async function escolherPagamentoOnline() {
  const { value } = await Swal.fire({
    title             : "Pagamento online",
    input             : "select",
    inputOptions      : { pix: "Pix", credito: "Cartão de crédito" },
    inputPlaceholder  : "Selecione",
    confirmButtonText : "Continuar",
    confirmButtonColor: "#ff5b00"
  });

  if (!value) return;

  pagamentoSelecionado        = "online";
  detalhePagamentoSelecionado = value;
  precisaTrocoSelecionado     = false;
  trocoParaSelecionado        = null;

  btnEnviarPedido.classList.remove("hidden");
}

async function escolherPagamentoPresencial(tipoPagamento) {
  const { value } = await Swal.fire({
    title             : tipoPagamento === "entrega" ? "Pagamento na entrega" : "Pagamento no balcão",
    input             : "select",
    inputOptions      : { dinheiro: "Dinheiro", pix: "Pix", credito: "Cartão de crédito", debito: "Cartão de débito" },
    inputPlaceholder  : "Selecione",
    confirmButtonText : "Continuar",
    confirmButtonColor: "#ff5b00"
  });

  if (!value) return;

  let precisaTroco = false;
  let trocoPara    = null;

  if (value === "dinheiro") {
    const resposta = await Swal.fire({
      title             : "Precisa de troco?",
      showDenyButton    : true,
      confirmButtonText : "Sim",
      denyButtonText    : "Não",
      confirmButtonColor: "#ff5b00"
    });

    precisaTroco = resposta.isConfirmed;

    if (precisaTroco) {
      const troco = await Swal.fire({
        title             : "Troco para quanto?",
        input             : "number",
        inputPlaceholder  : "Ex: 100",
        confirmButtonText : "Continuar",
        confirmButtonColor: "#ff5b00"
      });

      if (!troco.value) return;
      trocoPara = troco.value;
    }
  }

  pagamentoSelecionado        = tipoPagamento;
  detalhePagamentoSelecionado = value;
  precisaTrocoSelecionado     = precisaTroco;
  trocoParaSelecionado        = trocoPara;

  btnEnviarPedido.classList.remove("hidden");
}

// ─── Botão enviar / confirmar ─────────────────────────────────────────────────

btnEnviarPedido.addEventListener("click", () => {
  if (!pagamentoSelecionado || !detalhePagamentoSelecionado) {
    Swal.fire("Atenção", "Selecione uma forma de pagamento.", "warning");
    return;
  }

  // Pede login se ainda não estiver logado
  if (!usuario) {
    Swal.fire({
      icon              : "warning",
      title             : "Faça login para continuar",
      text              : "Você precisa estar logado para finalizar o pedido.",
      showCancelButton  : true,
      confirmButtonText : "Fazer login",
      cancelButtonText  : "Cadastrar-se",
      confirmButtonColor: "#ff5b00",
      cancelButtonColor : "#b71c1c"
    }).then((result) => {
      if (result.isConfirmed) {
        window.location.href = "/login";
      } else if (result.dismiss === Swal.DismissReason.cancel) {
        window.location.href = "/cadastro";
      }
    });
    return;
  }

  if (pedidoCriadoId) {
    processarPagamentoExistente();
    return;
  }

  finalizarPedido(
    pagamentoSelecionado,
    detalhePagamentoSelecionado,
    precisaTrocoSelecionado,
    trocoParaSelecionado
  );
});

// ─── Reprocessar pagamento de pedido já criado ────────────────────────────────

async function processarPagamentoExistente() {
  if (pagamentoSelecionado === "online") {
    if (detalhePagamentoSelecionado === "pix") {
      await abrirPagamentoPix(pedidoCriadoId, pedidoCriadoTotal);
    } else {
      await abrirPagamentoCartao(pedidoCriadoId, pedidoCriadoTotal);
    }
    return;
  }

  try {
    btnEnviarPedido.disabled    = true;
    btnEnviarPedido.textContent = "Atualizando…";

    await fetch(`/pedido/${pedidoCriadoId}/pagamento`, {
      method : "PUT",
      headers: { "Content-Type": "application/json" },
      body   : JSON.stringify({
        tipo_pagamento         : pagamentoSelecionado,
        forma_pagamento_detalhe: detalhePagamentoSelecionado,
        status_pagamento       : "presencial",
        precisa_troco          : precisaTrocoSelecionado,
        troco_para             : trocoParaSelecionado
      })
    });

    Swal.fire({
      icon              : "success",
      title             : "Pedido atualizado!",
      text              : `Pedido #${pedidoCriadoId} confirmado.`,
      confirmButtonText : "Acompanhar",
      confirmButtonColor: "#ff5b00"
    }).then(() => { window.location.href = "/pedidos"; });

  } catch (erro) {
    console.error(erro);
    Swal.fire("Erro", "Não foi possível atualizar o pagamento.", "error");
  } finally {
    btnEnviarPedido.disabled    = false;
    btnEnviarPedido.textContent = "Confirmar pagamento";
  }
}

// ─── Finalizar pedido ─────────────────────────────────────────────────────────

async function finalizarPedido(tipoPagamento, formaDetalhe, precisaTroco = false, trocoPara = null) {
  const nome     = document.getElementById("nomeCliente").value.trim();
  const telefone = telefoneCliente.value.trim();

  if (!nome || !telefone) {
    Swal.fire("Atenção", "Preencha nome e telefone.", "warning");
    return;
  }

  if (!telefoneValido(telefone)) {
    Swal.fire({ icon: "warning", title: "Telefone inválido", text: "Digite um telefone válido com DDD.", confirmButtonColor: "#ff5b00" });
    return;
  }

  if (tipoEntrega === "entrega") {
    if (!cepCliente.value || !ruaCliente.value || !bairroCliente.value || !document.getElementById("numeroCliente").value.trim()) {
      Swal.fire("Atenção", "Preencha os dados de entrega.", "warning");
      return;
    }

    if (taxaEntrega <= 0) {
      Swal.fire("Atenção", "Aguarde o cálculo da taxa de entrega.", "warning");
      return;
    }
  }

  btnEnviarPedido.disabled    = true;
  btnEnviarPedido.textContent = "Enviando…";

  const resposta = await fetch("/pedido/finalizar", {
    method : "POST",
    headers: { "Content-Type": "application/json" },
    body   : JSON.stringify({
      usuario_id             : usuario.id,
      nome_cliente           : nome,
      telefone_cliente       : telefone,
      tipo_entrega           : tipoEntrega,
      tipo_pagamento         : tipoPagamento,
      forma_pagamento_detalhe: formaDetalhe,
      status_pagamento       : tipoPagamento === "online" ? "aguardando_pagamento" : "presencial",
      cep                    : cepCliente.value || null,
      rua                    : ruaCliente.value || null,
      bairro                 : bairroCliente.value || null,
      numero                 : document.getElementById("numeroCliente")?.value || null,
      complemento            : document.getElementById("complementoCliente")?.value || null,
      precisa_troco          : precisaTroco,
      troco_para             : trocoPara,
      taxa_entrega           : taxaEntrega || 0
    })
  });

  const dados = await resposta.json();

  btnEnviarPedido.disabled    = false;
  btnEnviarPedido.textContent = "Enviar pedido";

  if (!resposta.ok) {
    Swal.fire("Erro", dados.erro || "Erro ao finalizar pedido.", "error");
    return;
  }

  const totalFinal = totalCarrinho + (taxaEntrega || 0);

  pedidoCriadoId    = dados.pedido_id;
  pedidoCriadoTotal = totalFinal;

  if (tipoPagamento === "online") {
    Swal.fire({
      icon              : "success",
      title             : "Pedido criado!",
      text              : `Agora finalize o pagamento do pedido #${dados.pedido_id}.`,
      confirmButtonText : "Pagar agora",
      confirmButtonColor: "#ff5b00"
    }).then(async () => {
      if (formaDetalhe === "pix") {
        await abrirPagamentoPix(dados.pedido_id, totalFinal);
      } else if (formaDetalhe === "credito") {
        await abrirPagamentoCartao(dados.pedido_id, totalFinal);
      }
    });
    return;
  }

  Swal.fire({
    icon              : "success",
    title             : "Pedido enviado!",
    text              : `Pedido #${dados.pedido_id} enviado com sucesso.`,
    confirmButtonText : "Acompanhar",
    confirmButtonColor: "#ff5b00"
  }).then(() => { window.location.href = "/pedidos"; });
}

// ─── Utilitários ──────────────────────────────────────────────────────────────

function voltar() {
  window.location.href = "/home";
}

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function salvarEstadoCarrinho() {
  const estado = {
    tipoEntrega,
    cep        : cepCliente.value,
    rua        : ruaCliente.value,
    bairro     : bairroCliente.value,
    numero     : document.getElementById("numeroCliente")?.value || "",
    complemento: document.getElementById("complementoCliente")?.value || "",
    taxaEntrega
  };
  localStorage.setItem("estadoCarrinho", JSON.stringify(estado));
}

function restaurarEstadoCarrinho() {
  const estadoSalvo = localStorage.getItem("estadoCarrinho");
  if (!estadoSalvo) { selecionarRetirada(); return; }

  const estado = JSON.parse(estadoSalvo);

  if (estado.tipoEntrega === "entrega") {
    selecionarEntrega();
    cepCliente.value    = estado.cep    || "";
    ruaCliente.value    = estado.rua    || "";
    bairroCliente.value = estado.bairro || "";
    document.getElementById("numeroCliente").value      = estado.numero      || "";
    document.getElementById("complementoCliente").value = estado.complemento || "";
    taxaEntrega = Number(estado.taxaEntrega || 0);
    renderizarTotalCarrinho();
  } else {
    selecionarRetirada();
  }
}

// ─── Iniciar ──────────────────────────────────────────────────────────────────

async function iniciarCarrinho() {
  await carregarConfigEntrega();
  await carregarCarrinho();
  setTimeout(() => preencherUsuario(), 100);
  restaurarEstadoCarrinho();
}

iniciarCarrinho();