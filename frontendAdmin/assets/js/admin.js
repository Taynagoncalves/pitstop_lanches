const listaPedidos = document.getElementById("listaPedidos");
const semPedidos = document.getElementById("semPedidos");

const totalPedidos = document.getElementById("totalPedidos");
const totalPagoHoje = document.getElementById("totalPagoHoje");
const totalClientes = document.getElementById("totalClientes");

const btnStatusLoja = document.getElementById("btnStatusLoja");
const textoStatusLoja = document.getElementById("textoStatusLoja");

let lojaAberta = true;

const pedidos = [];

const dashboard = {
  totalPedidos: 0,
  totalPagoHoje: 0,
  totalClientes: 0
};

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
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

function renderizarPedidos(lista) {
  listaPedidos.innerHTML = "";

  if (!lista.length) {
    semPedidos.style.display = "block";
    return;
  }

  semPedidos.style.display = "none";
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

async function iniciarTela() {
  await carregarStatusLoja();
  await carregarResumoDashboard();
  renderizarPedidos(pedidos);
}

iniciarTela();