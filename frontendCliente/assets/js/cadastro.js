const inputs = document.querySelectorAll("input");
const erros = document.querySelectorAll(".erro-msg");
const termosCheck = document.getElementById("termos");
const erroTermos = document.querySelector(".erro-termos");
const botao = document.querySelector(".btn-primary");

// deixa o botão habilitado para conseguir mostrar o Swal caso não aceite os termos
botao.disabled = false;

// função geral
function validarCampo(index, condicao, msgErro) {
  const input = inputs[index];
  const grupo = input.closest(".input-group");
  const erro = erros[index];

  grupo.classList.remove("error", "success");

  if (!condicao) {
    erro.innerText = msgErro;
    erro.className = "erro-msg erro";
    erro.style.display = "block";
    grupo.classList.add("error");
    return false;
  } else {
    erro.style.display = "none";
    grupo.classList.add("success");
    return true;
  }
}

// NOME
inputs[0].addEventListener("input", () => {
  validarCampo(
    0,
    inputs[0].value.trim().length > 2,
    "Nome muito curto"
  );
});

// EMAIL
inputs[1].addEventListener("input", () => {
  const valido =
    inputs[1].value.includes("@") &&
    inputs[1].value.includes(".");

  validarCampo(1, valido, "Email inválido");
});

// TELEFONE
inputs[2].addEventListener("input", () => {
  let numeros = inputs[2].value.replace(/\D/g, "");

  if (numeros.length > 11) {
    numeros = numeros.slice(0, 11);
  }

  let formatado = numeros;

  if (numeros.length > 10) {
    formatado = numeros.replace(/^(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3");
  } else if (numeros.length > 6) {
    formatado = numeros.replace(/^(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3");
  } else if (numeros.length > 2) {
    formatado = numeros.replace(/^(\d{2})(\d{0,5})/, "($1) $2");
  } else if (numeros.length > 0) {
    formatado = `(${numeros}`;
  }

  inputs[2].value = formatado;

  const telefoneValido =
    numeros.length >= 10 &&
    numeros.length <= 11 &&
    !/^(\d)\1+$/.test(numeros);

  validarCampo(2, telefoneValido, "Telefone inválido");
});

// SENHA
inputs[3].addEventListener("input", () => {
  validarCampo(
    3,
    inputs[3].value.length >= 6,
    "Mínimo 6 caracteres"
  );
});

// CONFIRMAR SENHA
inputs[4].addEventListener("input", () => {
  const igual = inputs[4].value === inputs[3].value;

  validarCampo(
    4,
    igual,
    "Senhas não coincidem"
  );
});

// TERMOS
termosCheck.addEventListener("change", () => {
  erroTermos.style.display = "none";
});

// MODAL
window.abrirTermos = function () {
  document.getElementById("modalTermos").style.display = "block";
};

window.fecharModal = function () {
  document.getElementById("modalTermos").style.display = "none";
};

window.onclick = function (event) {
  const modal = document.getElementById("modalTermos");

  if (event.target === modal) {
    modal.style.display = "none";
  }
};

window.aceitarTermos = function () {
  termosCheck.checked = true;
  erroTermos.style.display = "none";
  fecharModal();
};

// ENVIO FINAL
const form = document.getElementById("formCadastro");

form.addEventListener("submit", async (e) => {

  e.preventDefault();

  let valido = true;

  if (
    !validarCampo(
      0,
      inputs[0].value.trim().length > 2,
      "Nome muito curto"
    )
  ) valido = false;

  if (
    !validarCampo(
      1,
      inputs[1].value.includes("@") &&
      inputs[1].value.includes("."),
      "Email inválido"
    )
  ) valido = false;

  const numerosTelefone =
    inputs[2].value.replace(/\D/g, "");

  const telefoneValido =
    numerosTelefone.length >= 10 &&
    numerosTelefone.length <= 11 &&
    !/^(\d)\1+$/.test(numerosTelefone);

  if (
    !validarCampo(
      2,
      telefoneValido,
      "Telefone inválido"
    )
  ) valido = false;

  if (
    !validarCampo(
      3,
      inputs[3].value.length >= 6,
      "Senha muito curta"
    )
  ) valido = false;

  if (
    !validarCampo(
      4,
      inputs[4].value === inputs[3].value,
      "Senhas não coincidem"
    )
  ) valido = false;

if (!termosCheck.checked) {
  erroTermos.style.display = "block";

  Swal.fire({
    icon: "warning",
    title: "Atenção",
    text: "Você precisa aceitar os Termos de Uso e a Política de Privacidade para criar sua conta.",
    confirmButtonText: "Entendi",
    confirmButtonColor: "#ff5b00"
  });

  return;
}

  if (!valido) return;

  try {

    botao.disabled = true;
    botao.innerText = "Cadastrando...";

    const resposta = await fetch("/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        nome: inputs[0].value.trim(),
        email: inputs[1].value.trim(),
        telefone: inputs[2].value.trim(),
        senha: inputs[3].value,
        termos: termosCheck.checked
      })
    });

    const data = await resposta.json();

    if (!resposta.ok) {

      botao.disabled = false;
      botao.innerText = "CRIAR CONTA";

      Swal.fire({
        icon: "error",
        title: "Erro",
        text: data.erro || "Erro ao cadastrar"
      });

      return;
    }

    // SALVA LOGIN AUTOMÁTICO
    localStorage.setItem(
      "usuario",
      JSON.stringify(data.usuario)
    );

    Swal.fire({
      icon: "success",
      title: "Cadastro realizado!",
      text: "Bem-vindo(a)!",
      timer: 1200,
      showConfirmButton: false
    });

    setTimeout(() => {
      window.location.replace("/home");
    }, 1200);

  } catch (erro) {

    console.log(erro);

    botao.disabled = false;
    botao.innerText = "CRIAR CONTA";

    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Erro ao conectar com o servidor"
    });

  }

});

function toggleSenha(id, botao) {

  const input = document.getElementById(id);
  const icone = botao.querySelector("i");

  if (input.type === "password") {

    input.type = "text";

    icone.classList.remove("fa-eye");
    icone.classList.add("fa-eye-slash");

  } else {

    input.type = "password";

    icone.classList.remove("fa-eye-slash");
    icone.classList.add("fa-eye");
  }
}