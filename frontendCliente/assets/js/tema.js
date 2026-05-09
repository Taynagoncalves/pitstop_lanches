const btnTema = document.getElementById("btnTema");
const iconeTema = document.getElementById("iconeTema");
const iconeInstagram = document.getElementById("iconeInstagram");
const iconeCarrinho = document.getElementById("iconeCarrinho");

function temaEstaDark() {
  return localStorage.getItem("tema") === "dark";
}

function aplicarTema() {
  const dark = temaEstaDark();

  document.documentElement.classList.remove("dark", "light");
  document.body?.classList.remove("dark", "light");

  document.documentElement.classList.add(dark ? "dark" : "light");
  document.body?.classList.add(dark ? "dark" : "light");

  if (document.body) {
    document.body.classList.toggle("dark", dark);
    document.body.classList.toggle("light", !dark);
  }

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

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.classList.remove("sem-transicao-tema");
    });
  });
}

function atualizarIconesMenu() {
  const dark = temaEstaDark();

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

window.navegarComTema = function (url) {
  window.location.href = url;
};

document.addEventListener("click", (e) => {
  const link = e.target.closest("a");

  if (!link) return;

  const href = link.getAttribute("href");

  if (!href || href.startsWith("#") || href.startsWith("http")) return;

  e.preventDefault();
  window.navegarComTema(href);
});

btnTema?.addEventListener("click", () => {
  localStorage.setItem("tema", temaEstaDark() ? "light" : "dark");
  aplicarTema();
});



aplicarTema();

document.documentElement.classList.remove("theme-loading");