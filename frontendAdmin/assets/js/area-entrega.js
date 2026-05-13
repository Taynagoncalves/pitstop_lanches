const somenteRetirada = document.getElementById("somenteRetirada");

const tempoRetirada = document.getElementById("tempoRetirada");
const tempoEntrega = document.getElementById("tempoEntrega");
const btnSalvarTempo = document.getElementById("btnSalvarTempo");

const bairroEntrega = document.getElementById("bairroEntrega");
const valorBairro = document.getElementById("valorBairro");
const btnAdicionarBairro = document.getElementById("btnAdicionarBairro");
const listaBairros = document.getElementById("listaBairros");

let configAtual = {
  somente_retirada: 0,
  tempo_retirada: "20 a 30 minutos",
  tempo_entrega: "40 a 60 minutos"
};

async function carregarConfig() {
  const resposta = await fetch("/area-entrega/config");
  const config = await resposta.json();

  configAtual = {
    somente_retirada: config.somente_retirada || 0,
    tempo_retirada: config.tempo_retirada || "20 a 30 minutos",
    tempo_entrega: config.tempo_entrega || "40 a 60 minutos"
  };

  somenteRetirada.checked = configAtual.somente_retirada === 1;

  if (tempoRetirada) {
    tempoRetirada.value = configAtual.tempo_retirada;
  }

  if (tempoEntrega) {
    tempoEntrega.value = configAtual.tempo_entrega;
  }
}

async function salvarConfig() {
  const resposta = await fetch("/area-entrega/config", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      somente_retirada: somenteRetirada.checked ? 1 : 0,
      tempo_retirada: tempoRetirada?.value.trim() || configAtual.tempo_retirada,
      tempo_entrega: tempoEntrega?.value.trim() || configAtual.tempo_entrega
    })
  });

  if (!resposta.ok) {
    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Não foi possível salvar as configurações.",
      confirmButtonColor: "#ff5b00"
    });
    return;
  }

  await carregarConfig();
}

if (btnSalvarTempo) {
  btnSalvarTempo.addEventListener("click", async () => {
    if (!tempoRetirada.value.trim() || !tempoEntrega.value.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Campos obrigatórios",
        text: "Preencha o tempo de retirada e o tempo de entrega.",
        confirmButtonColor: "#ff5b00"
      });

      return;
    }

    await salvarConfig();

    Swal.fire({
      icon: "success",
      title: "Tempos salvos!",
      showConfirmButton: false,
      timer: 1400
    });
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

        <strong>
          R$ ${Number(item.valor).toFixed(2).replace(".", ",")}
        </strong>

        <button class="btn-excluir" onclick="excluirBairro(${item.id})">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    `;
  });
}

btnAdicionarBairro.addEventListener("click", async () => {
  if (!bairroEntrega.value.trim() || !valorBairro.value) {
    Swal.fire({
      icon: "warning",
      title: "Campos obrigatórios",
      text: "Preencha bairro e valor.",
      confirmButtonColor: "#ff5b00"
    });

    return;
  }

  const resposta = await fetch("/area-entrega/bairros", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      bairro: bairroEntrega.value.trim(),
      valor: valorBairro.value
    })
  });

  if (resposta.ok) {
    bairroEntrega.value = "";
    valorBairro.value = "";

    await carregarBairros();

    Swal.fire({
      icon: "success",
      title: "Bairro adicionado!",
      showConfirmButton: false,
      timer: 1400
    });
  } else {
    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Não foi possível adicionar o bairro.",
      confirmButtonColor: "#ff5b00"
    });
  }
});

async function excluirBairro(id) {
  const resultado = await Swal.fire({
    title: "Excluir bairro?",
    text: "Tem certeza que deseja remover esse bairro da área de entrega?",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Excluir",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#e53935",
    cancelButtonColor: "#6c757d",
    reverseButtons: true
  });

  if (!resultado.isConfirmed) return;

  const resposta = await fetch(`/area-entrega/bairros/${id}`, {
    method: "DELETE"
  });

  if (resposta.ok) {
    await carregarBairros();

    Swal.fire({
      icon: "success",
      title: "Bairro excluído!",
      showConfirmButton: false,
      timer: 1400
    });
  } else {
    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Não foi possível excluir o bairro.",
      confirmButtonColor: "#ff5b00"
    });
  }
}

somenteRetirada.addEventListener("change", async () => {
  await salvarConfig();
});

window.excluirBairro = excluirBairro;

carregarConfig();
carregarBairros();