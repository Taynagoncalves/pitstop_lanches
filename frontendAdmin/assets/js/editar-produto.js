const formEditarProduto = document.getElementById("formEditarProduto");
const selectCategoria = document.getElementById("categoria");
const uploadImagem = document.querySelector(".upload-imagem");

const params = new URLSearchParams(window.location.search);
const idProduto = params.get("id");

function montarUploadImagem(src = null) {
  uploadImagem.innerHTML = `
    <input type="file" id="imagem" name="imagem" accept="image/*" hidden />

    ${
      src
        ? `<img src="${src}" class="preview-imagem">`
        : `<div class="icone-camera">📷</div>`
    }

    <span class="trocar-imagem">
      ${src ? "Clique para trocar imagem" : "Clique para adicionar imagem"}
    </span>
  `;

  const inputImagem = document.getElementById("imagem");

  inputImagem.addEventListener("change", () => {
    const arquivo = inputImagem.files[0];

    if (!arquivo) return;

    const reader = new FileReader();

    reader.onload = (e) => {
      const imgAtual = uploadImagem.querySelector(".preview-imagem");
      const icone = uploadImagem.querySelector(".icone-camera");

      if (icone) icone.remove();

      if (imgAtual) {
        imgAtual.src = e.target.result;
      } else {
        uploadImagem.insertAdjacentHTML(
          "afterbegin",
          `<img src="${e.target.result}" class="preview-imagem">`
        );
      }

      uploadImagem.querySelector(".trocar-imagem").textContent =
        "Clique para trocar imagem";
    };

    reader.readAsDataURL(arquivo);
  });
}

async function carregarCategorias() {
  const resposta = await fetch("/categorias");
  const categorias = await resposta.json();

  selectCategoria.innerHTML = '<option value="">Selecionar a categoria</option>';

  categorias.forEach((categoria) => {
    const option = document.createElement("option");
    option.value = categoria.id;
    option.textContent = categoria.nome;
    selectCategoria.appendChild(option);
  });
}

async function carregarProduto() {
  if (!idProduto) {
    Swal.fire({
      icon: "error",
      title: "Produto não encontrado",
      confirmButtonColor: "#ff6b00"
    }).then(() => {
      window.location.href = "/admin/cardapio";
    });

    return;
  }

  const resposta = await fetch(`/produtos/${idProduto}`);
  const dados = await resposta.json();

  const produto = Array.isArray(dados) ? dados[0] : dados;

  if (!produto) {
    Swal.fire({
      icon: "error",
      title: "Produto não encontrado",
      confirmButtonColor: "#ff6b00"
    });

    return;
  }

  document.getElementById("nome").value = produto.nome || "";
  document.getElementById("descricao").value = produto.descricao || "";
  document.getElementById("valor").value = produto.preco || "";
  document.getElementById("categoria").value = produto.categoria_id || "";

  montarUploadImagem(produto.imagem || null);
}

formEditarProduto.addEventListener("submit", async (e) => {
  e.preventDefault();

  const nome = document.getElementById("nome").value.trim();
  const descricao = document.getElementById("descricao").value.trim();
  const preco = document.getElementById("valor").value.trim();
  const categoria_id = document.getElementById("categoria").value;
  const imagem = document.getElementById("imagem").files[0];

  if (!nome || !preco || !categoria_id) {
    Swal.fire({
      icon: "warning",
      title: "Campos obrigatórios",
      text: "Preencha nome, valor e categoria.",
      confirmButtonColor: "#ff6b00"
    });

    return;
  }

  const formData = new FormData();

  formData.append("nome", nome);
  formData.append("descricao", descricao);
  formData.append("preco", preco);
  formData.append("categoria_id", categoria_id);

  if (imagem) {
    formData.append("imagem", imagem);
  }

  const resposta = await fetch(`/produtos/${idProduto}`, {
    method: "PUT",
    body: formData
  });

  if (resposta.ok) {
    Swal.fire({
      icon: "success",
      title: "Produto atualizado!",
      text: "As alterações foram salvas.",
      confirmButtonColor: "#0ea12a"
    }).then(() => {
      window.location.href = "/admin/cardapio";
    });
  } else {
    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Erro ao editar produto.",
      confirmButtonColor: "#ff6b00"
    });
  }
});

async function iniciar() {
  montarUploadImagem();
  await carregarCategorias();
  await carregarProduto();
}

iniciar();