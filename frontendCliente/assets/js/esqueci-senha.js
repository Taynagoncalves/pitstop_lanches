const emailRecuperacao = document.getElementById("emailRecuperacao");
const erroEmail = document.getElementById("erroEmail");
const btnEnviarRecuperacao = document.getElementById("btnEnviarRecuperacao");

function mostrarErroEmail(msg) {
  const grupo = emailRecuperacao.closest(".input-group");

  erroEmail.innerText = msg;
  erroEmail.className = "erro-msg erro";
  erroEmail.style.display = "block";

  grupo.classList.remove("success");
  grupo.classList.add("error");
}

function limparErroEmail() {
  const grupo = emailRecuperacao.closest(".input-group");

  erroEmail.style.display = "none";

  grupo.classList.remove("error");
  grupo.classList.add("success");
}

btnEnviarRecuperacao.addEventListener("click", async () => {
  const email = emailRecuperacao.value.trim();

  if (!email || !email.includes("@") || !email.includes(".")) {
    mostrarErroEmail("Informe um e-mail válido.");
    return;
  }

  limparErroEmail();

  try {
    btnEnviarRecuperacao.disabled = true;
    btnEnviarRecuperacao.innerText = "Enviando...";

    const resposta = await fetch("/esqueci-senha", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email })
    });

    const texto = await resposta.text();

let data;
try {
  data = JSON.parse(texto);
} catch {
  console.error("Resposta não JSON do servidor:", texto);

  Swal.fire({
    icon: "error",
    title: "Erro no servidor",
    text: "O servidor retornou erro. Verifique os logs do Render.",
    confirmButtonColor: "#ff5b00"
  });

  return;
}
    if (!resposta.ok) {
      Swal.fire({
        icon: "error",
        title: "Erro",
        text: data.erro || "Erro ao solicitar redefinição.",
        confirmButtonColor: "#ff5b00"
      });

      return;
    }

    Swal.fire({
      icon: "success",
      title: "Verifique seu e-mail",
      text: data.mensagem || "Enviamos um link para redefinir sua senha.",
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
    btnEnviarRecuperacao.disabled = false;
    btnEnviarRecuperacao.innerText = "ENVIAR LINK";
  }
});