const inputs = document.querySelectorAll("input");
const erros = document.querySelectorAll(".erro-msg");

// 👁️ olho senha
document.querySelectorAll("#toggleSenha").forEach(icon => {
  icon.addEventListener("click", () => {
    const input = icon.previousElementSibling;

    if (input.type === "password") {
      input.type = "text";
      icon.classList.replace("fa-eye", "fa-eye-slash");
    } else {
      input.type = "password";
      icon.classList.replace("fa-eye-slash", "fa-eye");
    }
  });
});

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
  }

  erro.style.display = "none";
  grupo.classList.add("success");
  return true;
}

// 🔥 LOGIN
document.querySelector(".btn-primary").addEventListener("click", async () => {
  let valido = true;

  const email = inputs[0];
  const senha = inputs[1];

  if (!validarCampo(0, email.value.trim() !== "", "Informe seu email")) {
    valido = false;
  }

  if (!validarCampo(1, senha.value.trim() !== "", "Informe sua senha")) {
    valido = false;
  }

  if (!valido) return;

  try {
    const resposta = await fetch("/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: email.value.trim(),
        senha: senha.value
      })
    });

    const data = await resposta.json();

    if (resposta.ok) {
      // 🔥 salva o usuário logado para usar no carrinho
      localStorage.setItem("usuario", JSON.stringify(data.usuario));

      window.location.href = "/home";
    } else {
      validarCampo(1, false, data.erro || "Erro ao fazer login");
    }

  } catch (erro) {
    console.log("Erro ao conectar:", erro);
    validarCampo(1, false, "Erro ao conectar com o servidor");
  }
});

// navegação
window.irCadastro = function () {
  window.location.href = "/cadastro";
};

window.irHome = function () {
  window.location.href = "/home";
};