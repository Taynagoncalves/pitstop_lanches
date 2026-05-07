const btnTema = document.getElementById("btnTema");
const iconeTema = document.getElementById("iconeTema");
const iconeInstagram = document.getElementById("iconeInstagram");
const iconeCarrinho = document.getElementById("iconeCarrinho");
const darkInicial = localStorage.getItem("tema") === "dark";

document.documentElement.classList.toggle("dark", darkInicial);

document.addEventListener("DOMContentLoaded", () => {
  document.body.classList.toggle("dark", darkInicial);
});

function aplicarTema() {
  const dark = localStorage.getItem("tema") === "dark";

  document.body.classList.toggle("dark", dark);
  document.documentElement.classList.toggle("dark", dark);

  if (iconeTema) {
    iconeTema.src = dark
      ? "/assets/icons/modo-claro.png"
      : "/assets/icons/modo-noturno.png";
  }

  if (iconeInstagram) {
    iconeInstagram.src = dark
      ? "/assets/icons/instagram-noturno.png"
      : "/assets/icons/instagram.png";
  }

  if (iconeCarrinho) {
    iconeCarrinho.src = dark
      ? "/assets/icons/carrinho-noturno.png"
      : "/assets/icons/carrinho.png";
  }

  atualizarIconesMenu();
}

function atualizarIconesMenu() {
  const dark = localStorage.getItem("tema") === "dark";

  document.querySelectorAll(".menu-item").forEach((item) => {
    const tipo = item.dataset.menu;
    const img = item.querySelector("img.icon");
    const ativo = item.classList.contains("active");

    if (!tipo || !img) return;

    if (dark) {
      img.src = ativo
        ? `/assets/icons/${tipo}-noturno.png`
        : `/assets/icons/${tipo}-branco.png`;
    } else {
      img.src = ativo
        ? `/assets/icons/${tipo}-vermelho.png`
        : `/assets/icons/${tipo}.png`;
    }
  });
}

btnTema?.addEventListener("click", () => {
  const darkAtual = localStorage.getItem("tema") === "dark";
  localStorage.setItem("tema", darkAtual ? "light" : "dark");
  aplicarTema();
});

aplicarTema();