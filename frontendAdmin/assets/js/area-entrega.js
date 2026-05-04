const somenteRetirada = document.getElementById("somenteRetirada");
const distanciaKm = document.getElementById("distanciaKm");
const valorFaixa = document.getElementById("valorFaixa");
const btnAdicionarFaixa = document.getElementById("btnAdicionarFaixa");
const listaFaixas = document.getElementById("listaFaixas");

async function carregarConfig() {
  const resposta = await fetch("/area-entrega/config");
  const config = await resposta.json();

  somenteRetirada.checked = config.somente_retirada === 1;
}

async function salvarConfig() {
  await fetch("/area-entrega/config", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      somente_retirada: somenteRetirada.checked ? 1 : 0
    })
  });
}

async function carregarFaixas() {
  const resposta = await fetch("/area-entrega/faixas");
  const faixas = await resposta.json();

  listaFaixas.innerHTML = "";

  if (!faixas.length) {
    listaFaixas.innerHTML = `
      <div class="faixa-item">
        Nenhuma faixa cadastrada.
      </div>
    `;
    return;
  }

  faixas.forEach((faixa) => {
    listaFaixas.innerHTML += `
      <div class="faixa-item">
        <span>Até ${Number(faixa.distancia_km).toString().replace(".", ",")} km</span>
        <strong>R$ ${Number(faixa.valor).toFixed(2).replace(".", ",")}</strong>

        <button class="btn-excluir" onclick="excluirFaixa(${faixa.id})">
          🗑
        </button>
      </div>
    `;
  });
}

btnAdicionarFaixa.addEventListener("click", async () => {
  if (!distanciaKm.value || !valorFaixa.value) {
    alert("Preencha distância e valor.");
    return;
  }

  await fetch("/area-entrega/faixas", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      distancia_km: distanciaKm.value,
      valor: valorFaixa.value
    })
  });

  distanciaKm.value = "";
  valorFaixa.value = "";

  carregarFaixas();
});

async function excluirFaixa(id) {
  const confirmar = confirm("Excluir esta faixa?");

  if (!confirmar) return;

  await fetch(`/area-entrega/faixas/${id}`, {
    method: "DELETE"
  });

  carregarFaixas();
}

somenteRetirada.addEventListener("change", salvarConfig);

carregarConfig();
carregarFaixas();