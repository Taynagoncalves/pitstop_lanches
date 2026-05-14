const inputEmail  = document.getElementById("inputEmail");
const inputSenha  = document.getElementById("inputSenha");
const erroEmail   = document.getElementById("erroEmail");
const erroSenha   = document.getElementById("erroSenha");
const erroTermos  = document.getElementById("erroTermos");
const termosCheck = document.getElementById("termos");
const botao       = document.querySelector(".btn-primary");

// ─── Validações em tempo real ─────────────────────────────────────────────────

inputEmail.addEventListener("input", () => validarEmail());
inputSenha.addEventListener("input", () => validarSenha());
termosCheck.addEventListener("change", () => {
  erroTermos.style.display = "none";
});

function validarEmail() {
  const grupo = inputEmail.closest(".input-group");
  const valido = inputEmail.value.includes("@") && inputEmail.value.includes(".");

  grupo.classList.toggle("error",   !valido);
  grupo.classList.toggle("success",  valido);

  erroEmail.textContent    = valido ? "" : "Email inválido";
  erroEmail.className      = "erro-msg" + (valido ? "" : " erro");
  erroEmail.style.display  = valido ? "none" : "block";

  return valido;
}

function validarSenha() {
  const grupo = inputSenha.closest(".input-group");
  const valido = inputSenha.value.length >= 6;

  grupo.classList.toggle("error",   !valido);
  grupo.classList.toggle("success",  valido);

  erroSenha.textContent    = valido ? "" : "Mínimo 6 caracteres";
  erroSenha.className      = "erro-msg" + (valido ? "" : " erro");
  erroSenha.style.display  = valido ? "none" : "block";

  return valido;
}

// ─── Modal termos ─────────────────────────────────────────────────────────────

window.abrirTermos = function () {
  document.getElementById("modalTermos").style.display = "block";
};

window.abrirPrivacidade = function () {
  document.getElementById("modalTermos").style.display = "block";
};

window.fecharModal = function () {
  document.getElementById("modalTermos").style.display = "none";
};

window.aceitarTermos = function () {
  termosCheck.checked          = true;
  erroTermos.style.display     = "none";
  fecharModal();
};

window.onclick = function (e) {
  const modal = document.getElementById("modalTermos");
  if (e.target === modal) modal.style.display = "none";
};

// ─── Toggle senha ─────────────────────────────────────────────────────────────

window.toggleSenha = function (id, btn) {
  const input = document.getElementById(id);
  const icone = btn.querySelector("i");
  const senhaVisivel = input.type === "password";

  input.type = senhaVisivel ? "text" : "password";
  icone.classList.toggle("fa-eye",       !senhaVisivel);
  icone.classList.toggle("fa-eye-slash",  senhaVisivel);
};

// ─── Submit ───────────────────────────────────────────────────────────────────

document.getElementById("formCadastro").addEventListener("submit", async (e) => {
  e.preventDefault();

  const emailOk = validarEmail();
  const senhaOk = validarSenha();

  if (!termosCheck.checked) {
    erroTermos.style.display = "block";

    Swal.fire({
      icon              : "warning",
      title             : "Atenção",
      text              : "Você precisa aceitar os Termos de Uso e a Política de Privacidade.",
      confirmButtonText : "Entendi",
      confirmButtonColor: "#ff5b00"
    });
    return;
  }

  if (!emailOk || !senhaOk) return;

  try {
    botao.disabled    = true;
    botao.textContent = "Cadastrando…";

    const resposta = await fetch("/register", {
      method : "POST",
      headers: { "Content-Type": "application/json" },
      body   : JSON.stringify({
        email : inputEmail.value.trim(),
        senha : inputSenha.value,
        termos: true
      })
    });

    const data = await resposta.json();

    if (!resposta.ok) {
      botao.disabled    = false;
      botao.textContent = "CRIAR CONTA";

      Swal.fire({
        icon              : "error",
        title             : "Erro",
        text              : data.erro || "Erro ao cadastrar",
        confirmButtonColor: "#ff5b00"
      });
      return;
    }

    localStorage.setItem("usuario", JSON.stringify(data.usuario));

    Swal.fire({
      icon             : "success",
      title            : "Cadastro realizado!",
      text             : "Bem-vindo(a)!",
      timer            : 1200,
      showConfirmButton: false
    });

    setTimeout(() => window.location.replace("/home"), 1200);

  } catch (erro) {
    console.error(erro);
    botao.disabled    = false;
    botao.textContent = "CRIAR CONTA";

    Swal.fire({
      icon              : "error",
      title             : "Erro",
      text              : "Erro ao conectar com o servidor",
      confirmButtonColor: "#ff5b00"
    });
  }
});