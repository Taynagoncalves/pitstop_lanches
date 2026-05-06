const somenteRetirada = document.getElementById("somenteRetirada");

const bairroEntrega = document.getElementById("bairroEntrega");
const valorBairro = document.getElementById("valorBairro");
const btnAdicionarBairro = document.getElementById("btnAdicionarBairro");
const listaBairros = document.getElementById("listaBairros");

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

async function carregarBairros() {
  const resposta = await fetch("/area-entrega/bairros");
  const bairros = await resposta.json();

  listaBairros.innerHTML = "";

  if (!bairros.length) {
    listaBairros.innerHTML = `
      <div class="faixa-item">
        Nenhum bairro cadastrado.
      </div>
    `;
    return;
  }

  bairros.forEach((item) => {
    listaBairros.innerHTML += `
      <div class="faixa-item">
        <span>${item.bairro}</span>
        <strong>R$ ${Number(item.valor).toFixed(2).replace(".", ",")}</strong>

        <button class="btn-excluir" onclick="excluirBairro(${item.id})">
          🗑
        </button>
      </div>
    `;
  });
}

btnAdicionarBairro.addEventListener("click", async () => {
  if (!bairroEntrega.value.trim() || !valorBairro.value) {
    alert("Preencha bairro e valor.");
    return;
  }

  await fetch("/area-entrega/bairros", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      bairro: bairroEntrega.value.trim(),
      valor: valorBairro.value
    })
  });

  bairroEntrega.value = "";
  valorBairro.value = "";

  carregarBairros();
});

async function excluirBairro(id) {
  const confirmar = confirm("Excluir este bairro?");

  if (!confirmar) return;

  await fetch(`/area-entrega/bairros/${id}`, {
    method: "DELETE"
  });

  carregarBairros();
}

somenteRetirada.addEventListener("change", salvarConfig);

carregarConfig();
carregarBairros();