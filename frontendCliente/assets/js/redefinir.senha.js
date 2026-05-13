const novaSenha = document.getElementById("novaSenha");
const confirmarNovaSenha = document.getElementById("confirmarNovaSenha");

const erroNovaSenha = document.getElementById("erroNovaSenha");
const erroConfirmarSenha = document.getElementById("erroConfirmarSenha");

const btnRedefinirSenha = document.getElementById("btnRedefinirSenha");

const params = new URLSearchParams(window.location.search);
const token = params.get("token");

if (!token) {
  Swal.fire({
    icon: "error",
    title: "Link inválido",
    text: "Solicite uma nova recuperação de senha.",
    confirmButtonColor: "#ff5b00"
  }).then(() => {
    window.location.href = "/esqueci-senha";
  });
}

function mostrarErro(input, erro, msg) {
  const grupo = input.closest(".input-group");

  erro.innerText = msg;
  erro.className = "erro-msg erro";
  erro.style.display = "block";

  grupo.classList.remove("success");
  grupo.classList.add("error");
}

function limparErro(input, erro) {
  const grupo = input.closest(".input-group");

  erro.style.display = "none";

  grupo.classList.remove("error");
  grupo.classList.add("success");
}

function configurarOlho(idInput, idIcone) {
  const input = document.getElementById(idInput);
  const icon = document.getElementById(idIcone);

  if (!input || !icon) return;

  icon.addEventListener("click", () => {
    if (input.type === "password") {
      input.type = "text";
      icon.classList.remove("fa-eye");
      icon.classList.add("fa-eye-slash");
    } else {
      input.type = "password";
      icon.classList.remove("fa-eye-slash");
      icon.classList.add("fa-eye");
    }
  });
}

configurarOlho("novaSenha", "toggleNovaSenha");
configurarOlho("confirmarNovaSenha", "toggleConfirmarSenha");

async function validarToken() {
  try {
    const resposta = await fetch(`/validar-token-senha/${token}`);

    if (!resposta.ok) {
      Swal.fire({
        icon: "error",
        title: "Link expirado",
        text: "Solicite uma nova recuperação de senha.",
        confirmButtonColor: "#ff5b00"
      }).then(() => {
        window.location.href = "/esqueci-senha";
      });
    }
  } catch (erro) {
    console.error("Erro ao validar token:", erro);
  }
}

btnRedefinirSenha.addEventListener("click", async () => {
  let valido = true;

  if (novaSenha.value.length < 6) {
    mostrarErro(novaSenha, erroNovaSenha, "A senha precisa ter no mínimo 6 caracteres.");
    valido = false;
  } else {
    limparErro(novaSenha, erroNovaSenha);
  }

  if (confirmarNovaSenha.value !== novaSenha.value) {
    mostrarErro(confirmarNovaSenha, erroConfirmarSenha, "As senhas não coincidem.");
    valido = false;
  } else {
    limparErro(confirmarNovaSenha, erroConfirmarSenha);
  }

  if (!valido) return;

  try {
    btnRedefinirSenha.disabled = true;
    btnRedefinirSenha.innerText = "Salvando...";

    const resposta = await fetch("/redefinir-senha", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        token,
        senha: novaSenha.value
      })
    });

    const data = await resposta.json();

    if (!resposta.ok) {
      Swal.fire({
        icon: "error",
        title: "Erro",
        text: data.erro || "Erro ao redefinir senha.",
        confirmButtonColor: "#ff5b00"
      });
      return;
    }

    Swal.fire({
      icon: "success",
      title: "Senha alterada!",
      text: "Agora você já pode fazer login com sua nova senha.",
      confirmButtonColor: "#ff5b00"
    }).then(() => {
      window.location.href = "/";
    });

  } catch (erro) {
    console.error(erro);

    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Erro ao conectar com o servidor.",
      confirmButtonColor: "#ff5b00"
    });

  } finally {
    btnRedefinirSenha.disabled = false;
    btnRedefinirSenha.innerText = "SALVAR NOVA SENHA";
  }
});

validarToken();