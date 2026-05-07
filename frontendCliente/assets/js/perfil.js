document.addEventListener("DOMContentLoaded", () => {
  const usuario = JSON.parse(localStorage.getItem("usuario"));

  if (!usuario) {
    window.location.href = "/";
    return;
  }

  const nomeUsuario = document.getElementById("nomeUsuario");
  const telefoneUsuario = document.getElementById("telefoneUsuario");
  const btnSair = document.querySelector(".btn-sair");

  if (nomeUsuario) {
    nomeUsuario.textContent = usuario.nome || "Usuário";
  }

  if (telefoneUsuario) {
    telefoneUsuario.textContent = usuario.telefone || "";
  }

  if (btnSair) {
    btnSair.addEventListener("click", () => {
      localStorage.removeItem("usuario");
      localStorage.removeItem("estadoCarrinho");
      window.location.href = "/";
    });
  }
});