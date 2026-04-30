const formProduto = document.getElementById("formProduto");
const selectCategoria = document.getElementById("categoria");

const temAdicionais = document.getElementById("temAdicionais");
const campoGrupoAdicional = document.getElementById("campoGrupoAdicional");
const selectGrupoAdicional = document.getElementById("grupoAdicional");

async function buscarJSON(url) {
  const resposta = await fetch(url);

  if (!resposta.ok) {
    const texto = await resposta.text();
    console.error(`Erro na rota ${url}:`, texto);
    throw new Error(`Erro ao buscar ${url}`);
  }

  return resposta.json();
}

async function carregarCategorias() {
  try {
    const categorias = await buscarJSON("/categorias");

    selectCategoria.innerHTML = '<option value="">Selecionar a categoria</option>';

    categorias.forEach((categoria) => {
      const option = document.createElement("option");
      option.value = categoria.id;
      option.textContent = categoria.nome;
      selectCategoria.appendChild(option);
    });
  } catch (erro) {
    console.error(erro);
    alert("Erro ao carregar categorias");
  }
}

async function carregarGruposAdicionais() {
  try {
    const grupos = await buscarJSON("/grupos-adicionais");

    selectGrupoAdicional.innerHTML = '<option value="">Selecionar grupo</option>';

    grupos.forEach((grupo) => {
      const option = document.createElement("option");
      option.value = grupo.id;
      option.textContent = grupo.nome;
      selectGrupoAdicional.appendChild(option);
    });
  } catch (erro) {
    console.error(erro);
    alert("Erro ao carregar grupos de adicionais");
  }
}

temAdicionais.addEventListener("change", () => {
  if (temAdicionais.value === "sim") {
    campoGrupoAdicional.style.display = "block";
  } else {
    campoGrupoAdicional.style.display = "none";
    selectGrupoAdicional.value = "";
  }
});

formProduto.addEventListener("submit", async (e) => {
  e.preventDefault();

  const nome = document.getElementById("nome").value.trim();
  const descricao = document.getElementById("descricao").value.trim();
  const preco = document.getElementById("valor").value.trim();
  const categoria_id = document.getElementById("categoria").value;
  const imagem = document.getElementById("imagem").files[0];

  const temAdicionalSelecionado = temAdicionais.value === "sim";
  const grupo_adicional_id = selectGrupoAdicional.value;

  if (!nome || !preco || !categoria_id) {
    alert("Preencha nome, valor e categoria.");
    return;
  }

  if (temAdicionalSelecionado && !grupo_adicional_id) {
    alert("Selecione o grupo de adicionais.");
    return;
  }

  const formData = new FormData();

  formData.append("nome", nome);
  formData.append("descricao", descricao);
  formData.append("preco", preco);
  formData.append("categoria_id", categoria_id);
  if (temAdicionalSelecionado) {
  formData.append("grupo_adicional_id", grupo_adicional_id);
}

  if (imagem) {
    formData.append("imagem", imagem);
  }

  try {
    const resposta = await fetch("/produtos", {
      method: "POST",
      body: formData
    });

    if (!resposta.ok) {
      const texto = await resposta.text();
      console.error("Erro ao salvar produto:", texto);
      alert("Erro ao salvar produto. Veja o terminal do Node.");
      return;
    }

    alert("Produto salvo com sucesso!");
    window.location.href = "/admin/cardapio";
  } catch (erro) {
    console.error(erro);
    alert("Erro de conexão com o servidor");
  }
});

carregarCategorias();
carregarGruposAdicionais();