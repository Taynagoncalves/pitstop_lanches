document.addEventListener("DOMContentLoaded", () => {
  let usuario = JSON.parse(localStorage.getItem("usuario"));

  const viewVisitante = document.getElementById("viewVisitante");
  const viewLogado    = document.getElementById("viewLogado");

  // ─── Visitante ────────────────────────────────────────────────────────────
  if (!usuario) {
    viewVisitante.style.display = "block";
    viewLogado.style.display    = "none";
    return;
  }

  // ─── Logado ───────────────────────────────────────────────────────────────
  viewVisitante.style.display = "none";
  viewLogado.style.display    = "block";

  const nomeUsuario = document.getElementById("nomeUsuario");
  const telefoneUsuario = document.getElementById("telefoneUsuario");
  const btnSair = document.querySelector(".btn-sair");
  const btnEditar = document.querySelector(".btn-editar");

  function formatarTelefone(valor) {
    let numeros = valor.replace(/\D/g, "");

    if (numeros.length > 11) {
      numeros = numeros.slice(0, 11);
    }

    if (numeros.length > 10) {
      return numeros.replace(/^(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3");
    }

    if (numeros.length > 6) {
      return numeros.replace(/^(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3");
    }

    if (numeros.length > 2) {
      return numeros.replace(/^(\d{2})(\d{0,5})/, "($1) $2");
    }

    if (numeros.length > 0) {
      return `(${numeros}`;
    }

    return "";
  }

  function carregarDadosNaTela() {
    usuario = JSON.parse(localStorage.getItem("usuario"));

    if (!usuario) {
      window.location.href = "/login";
      return;
    }

    if (nomeUsuario) {
      nomeUsuario.textContent = usuario.nome || "Usuário";
    }

    if (telefoneUsuario) {
      telefoneUsuario.textContent = usuario.telefone || "";
    }
  }

  carregarDadosNaTela();

  if (btnSair) {
    btnSair.addEventListener("click", () => {
      localStorage.removeItem("usuario");
      localStorage.removeItem("estadoCarrinho");
      window.location.href = "/login";
    });
  }

  if (btnEditar) {
    btnEditar.addEventListener("click", async () => {
      usuario = JSON.parse(localStorage.getItem("usuario"));

      if (!usuario) {
        window.location.href = "/login";
        return;
      }

      const nomeAtual = usuario.nome || "";
      const telefoneAtual = usuario.telefone || "";

      const { value: dados } = await Swal.fire({
        title: "Editar perfil",
        html: `
          <input
            id="swalNome"
            class="swal2-input"
            placeholder="Seu nome"
            value="${nomeAtual}"
          >

          <input
            id="swalTelefone"
            class="swal2-input"
            placeholder="Seu telefone"
            value="${telefoneAtual}"
            maxlength="15"
          >
        `,
        showCancelButton: true,
        confirmButtonText: "Salvar",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#ff5b00",
        cancelButtonColor: "#777",
        focusConfirm: false,

        didOpen: () => {
          const inputTelefone = document.getElementById("swalTelefone");

          inputTelefone.addEventListener("input", () => {
            inputTelefone.value = formatarTelefone(inputTelefone.value);
          });
        },

        preConfirm: () => {
          const nome = document.getElementById("swalNome").value.trim();
          const telefone = document.getElementById("swalTelefone").value.trim();
          const numerosTelefone = telefone.replace(/\D/g, "");

          if (nome.length < 3) {
            Swal.showValidationMessage("Digite um nome válido");
            return false;
          }

          if (
            numerosTelefone.length < 10 ||
            numerosTelefone.length > 11 ||
            /^(\d)\1+$/.test(numerosTelefone)
          ) {
            Swal.showValidationMessage("Digite um telefone válido");
            return false;
          }

          return {
            nome,
            telefone
          };
        }
      });

      if (!dados) return;

      try {
        btnEditar.disabled = true;

        /*
          IMPORTANTE:
          Esse código salva no banco usando a rota:
          PUT /usuarios/:id

          Se você ainda não tiver essa rota no backend,
          vai cair no erro.
        */

        const resposta = await fetch(`/usuarios/${usuario.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            nome: dados.nome,
            telefone: dados.telefone
          })
        });

        let resultado = {};

         try {
          resultado = await resposta.json();
   }     catch {
         resultado = {
         erro: "Resposta inválida do servidor"
  };
}

        if (!resposta.ok) {
          btnEditar.disabled = false;

          Swal.fire({
            icon: "error",
            title: "Erro",
            text: resultado.erro || "Erro ao atualizar perfil",
            confirmButtonColor: "#ff5b00"
          });

          return;
        }

        const usuarioAtualizado = {
          ...usuario,
          nome: dados.nome,
          telefone: dados.telefone
        };

        localStorage.setItem("usuario", JSON.stringify(usuarioAtualizado));

        carregarDadosNaTela();

        btnEditar.disabled = false;

        Swal.fire({
          icon: "success",
          title: "Perfil atualizado!",
          text: "Seus dados foram alterados com sucesso.",
          confirmButtonColor: "#ff5b00",
          timer: 1400,
          showConfirmButton: false
        });

      } catch (erro) {
        console.log(erro);

        btnEditar.disabled = false;

        Swal.fire({
          icon: "error",
          title: "Erro",
          text: "Erro ao conectar com o servidor",
          confirmButtonColor: "#ff5b00"
        });
      }
    });
  }
});