const formEditarProduto = document.getElementById("formEditarProduto");
const selectCategoria = document.getElementById("categoria");

const params = new URLSearchParams(window.location.search);
const idProduto = params.get("id");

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
    alert("Produto não encontrado");
    window.location.href = "/admin/cardapio";
    return;
  }

  const resposta = await fetch(`/produtos/${idProduto}`);
  const produto = await resposta.json();

  document.getElementById("nome").value = produto.nome || "";
  document.getElementById("descricao").value = produto.descricao || "";
  document.getElementById("valor").value = produto.preco || "";
  document.getElementById("categoria").value = produto.categoria_id || "";
}

formEditarProduto.addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData();

  formData.append("nome", document.getElementById("nome").value);
  formData.append("descricao", document.getElementById("descricao").value);
  formData.append("preco", document.getElementById("valor").value);
  formData.append("categoria_id", document.getElementById("categoria").value);

  const imagem = document.getElementById("imagem").files[0];

  if (imagem) {
    formData.append("imagem", imagem);
  }

  const resposta = await fetch(`/produtos/${idProduto}`, {
    method: "PUT",
    body: formData
  });

  if (resposta.ok) {
    alert("Produto editado com sucesso!");
    window.location.href = "/admin/cardapio";
  } else {
    alert("Erro ao editar produto");
  }
});

async function iniciar() {
  await carregarCategorias();
  await carregarProduto();
}

iniciar();