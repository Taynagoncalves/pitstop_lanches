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

somenteRetirada.addEventListener("change", salvarConfig);

window.excluirBairro = excluirBairro;

carregarConfig();
carregarBairros();