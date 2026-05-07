const usuario = JSON.parse(localStorage.getItem("usuario"));

if (!usuario) {
  window.location.href = "/";
}

document.getElementById("nomeUsuario").textContent =
  usuario.nome || "Usuário";

document.getElementById("telefoneUsuario").textContent =
  usuario.telefone || "";

document.getElementById("emailUsuario").textContent =
  usuario.email || "";

document.querySelector(".btn-sair").addEventListener("click", () => {

  localStorage.removeItem("usuario");

  window.location.href = "/login";
});