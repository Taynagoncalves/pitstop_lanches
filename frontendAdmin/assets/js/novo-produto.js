const formProduto = document.getElementById("formProduto");
const selectCategoria = document.getElementById("categoria");

const temAdicionais =
  document.getElementById("temAdicionais");

const campoGrupoAdicional =
  document.getElementById(
    "campoGrupoAdicional"
  );

const selectGrupoAdicional =
  document.getElementById(
    "grupoAdicional"
  );

async function buscarJSON(url) {
  const resposta = await fetch(url);

  if (!resposta.ok) {
    const texto = await resposta.text();

    console.error(
      `Erro na rota ${url}:`,
      texto
    );

    throw new Error(
      `Erro ao buscar ${url}`
    );
  }

  return resposta.json();
}

// CARREGAR CATEGORIAS
async function carregarCategorias() {
  try {
    const categorias =
      await buscarJSON("/categorias");

    selectCategoria.innerHTML =
      '<option value="">Selecionar a categoria</option>';

    categorias.forEach((categoria) => {
      const option =
        document.createElement("option");

      option.value = categoria.id;
      option.textContent =
        categoria.nome;

      selectCategoria.appendChild(
        option
      );
    });

  } catch (erro) {
    console.error(erro);

    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Erro ao carregar categorias.",
      confirmButtonColor: "#ff6b00"
    });
  }
}

// CARREGAR GRUPOS
async function carregarGruposAdicionais() {
  try {
    const grupos =
      await buscarJSON(
        "/grupos-adicionais"
      );

    selectGrupoAdicional.innerHTML =
      '<option value="">Selecionar grupo</option>';

    grupos.forEach((grupo) => {
      const option =
        document.createElement("option");

      option.value = grupo.id;
      option.textContent =
        grupo.nome;

      selectGrupoAdicional.appendChild(
        option
      );
    });

  } catch (erro) {
    console.error(erro);

    Swal.fire({
      icon: "error",
      title: "Erro",
      text: "Erro ao carregar grupos de adicionais.",
      confirmButtonColor: "#ff6b00"
    });
  }
}

// MOSTRAR/OCULTAR GRUPO
temAdicionais.addEventListener(
  "change",
  () => {
    if (
      temAdicionais.value === "sim"
    ) {
      campoGrupoAdicional.style.display =
        "block";

    } else {
      campoGrupoAdicional.style.display =
        "none";

      selectGrupoAdicional.value = "";
    }
  }
);

// SALVAR PRODUTO
formProduto.addEventListener(
  "submit",
  async (e) => {
    e.preventDefault();

    const nome =
      document
        .getElementById("nome")
        .value.trim();

    const descricao =
      document
        .getElementById("descricao")
        .value.trim();

    const preco =
      document
        .getElementById("valor")
        .value.trim();

    const categoria_id =
      document.getElementById(
        "categoria"
      ).value;

    const imagem =
      document.getElementById(
        "imagem"
      ).files[0];

    const temAdicionalSelecionado =
      temAdicionais.value === "sim";

    const grupo_adicional_id =
      selectGrupoAdicional.value;

    // VALIDAÇÃO
    if (
      !nome ||
      !preco ||
      !categoria_id
    ) {
      Swal.fire({
        icon: "warning",
        title: "Campos obrigatórios",
        text:
          "Preencha nome, valor e categoria.",

        confirmButtonColor:
          "#ff6b00"
      });

      return;
    }

    if (
      temAdicionalSelecionado &&
      !grupo_adicional_id
    ) {
      Swal.fire({
        icon: "warning",

        title: "Grupo obrigatório",

        text:
          "Selecione o grupo de adicionais.",

        confirmButtonColor:
          "#ff6b00"
      });

      return;
    }

    // FORM DATA
    const formData = new FormData();

    formData.append("nome", nome);

    formData.append(
      "descricao",
      descricao
    );

    formData.append("preco", preco);

    formData.append(
      "categoria_id",
      categoria_id
    );

    if (
      temAdicionalSelecionado
    ) {
      formData.append(
        "grupo_adicional_id",
        grupo_adicional_id
      );
    }

    if (imagem) {
      formData.append(
        "imagem",
        imagem
      );
    }

    try {
      const resposta = await fetch(
        "/produtos",
        {
          method: "POST",
          body: formData
        }
      );

      if (!resposta.ok) {
        const texto =
          await resposta.text();

        console.error(
          "Erro ao salvar produto:",
          texto
        );

        Swal.fire({
          icon: "error",

          title: "Erro",

          text:
            "Erro ao salvar produto.",

          confirmButtonColor:
            "#ff6b00"
        });

        return;
      }

      Swal.fire({
        icon: "success",

        title: "Produto criado!",

        text:
          "Produto salvo com sucesso.",

        confirmButtonColor:
          "#0ea12a"
      }).then(() => {
        window.location.href =
          "/admin/cardapio";
      });

    } catch (erro) {
      console.error(erro);

      Swal.fire({
        icon: "error",

        title: "Erro de conexão",

        text:
          "Não foi possível conectar ao servidor.",

        confirmButtonColor:
          "#ff6b00"
      });
    }
  }
);
const inputImagem =
  document.getElementById("imagem");

const uploadImagem =
  document.querySelector(".upload-imagem");

inputImagem.addEventListener(
  "change",
  (e) => {
    const arquivo =
      e.target.files[0];

    if (!arquivo) return;

    const reader = new FileReader();

    reader.onload = (evento) => {
      uploadImagem.innerHTML = `
        <img
          src="${evento.target.result}"
          class="preview-imagem"
        >

        <span class="trocar-imagem">
          Clique para trocar imagem
        </span>
      `;
    };

    reader.readAsDataURL(arquivo);
  }
);
carregarCategorias();
carregarGruposAdicionais();