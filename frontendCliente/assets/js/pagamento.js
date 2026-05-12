let paymentBrickController = null;

// ─── PIX ─────────────────────────────────────────────────────────────────────

async function abrirPagamentoPix(pedidoId, totalPedido) {
  const areaPagamento = document.getElementById("areaPagamentoOnline");

  // Esconde o botão "Enviar pedido"
  const btnEnviar = document.getElementById("btnEnviarPedido");
  if (btnEnviar) btnEnviar.classList.add("hidden");

  areaPagamento.classList.remove("hidden");
  areaPagamento.innerHTML = `
    <h3>Pagamento Pix</h3>
    <p>Gerando Pix…</p>
  `;

  try {
    const resposta = await fetch("/pagamentos/pix", {
      method  : "POST",
      headers : { "Content-Type": "application/json" },
      body    : JSON.stringify({
        pedido_id         : pedidoId,
        transaction_amount: Number(totalPedido)
      })
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      Swal.fire("Erro", dados.erro || "Erro ao gerar Pix.", "error");
      areaPagamento.classList.add("hidden");
      if (btnEnviar) btnEnviar.classList.remove("hidden");
      return;
    }

    areaPagamento.innerHTML = `
      <h3>Pagamento Pix</h3>
      <p>Escaneie o QR Code ou copie o código Pix:</p>

      <img
        src="data:image/png;base64,${dados.qr_code_base64}"
        class="qr-code-pix"
        alt="QR Code Pix"
      >

      <textarea id="codigoPix" readonly>${dados.qr_code}</textarea>

      <button class="btn-enviar-pedido" onclick="copiarCodigoPix()">
        Copiar código Pix
      </button>

      <button
        class="btn-trocar-pagamento"
        onclick="trocarFormaPagamento()"
      >
        ← Trocar forma de pagamento
      </button>
    `;

    iniciarVerificacaoPix(pedidoId);
  } catch (erro) {
    console.error("ERRO AO ABRIR PIX:", erro);
    Swal.fire("Erro", "Erro ao gerar Pix.", "error");
    areaPagamento.classList.add("hidden");
    if (btnEnviar) btnEnviar.classList.remove("hidden");
  }
}

function copiarCodigoPix() {
  const codigo = document.getElementById("codigoPix");

  codigo.select();
  codigo.setSelectionRange(0, 99999);

  navigator.clipboard.writeText(codigo.value);

  Swal.fire({
    icon               : "success",
    title              : "Código Pix copiado!",
    confirmButtonColor : "#ff5b00"
  });
}

// ─── Cartão ───────────────────────────────────────────────────────────────────

async function abrirPagamentoCartao(pedidoId, totalPedido) {
  const areaPagamento = document.getElementById("areaPagamentoOnline");

  // Esconde o botão "Enviar pedido"
  const btnEnviar = document.getElementById("btnEnviarPedido");
  if (btnEnviar) btnEnviar.classList.add("hidden");

  areaPagamento.classList.remove("hidden");
  areaPagamento.innerHTML = `
    <h3>Pagamento com cartão</h3>
    <div id="paymentBrick_container"></div>
    <button
      class="btn-trocar-pagamento"
      onclick="trocarFormaPagamento()"
    >
      ← Trocar forma de pagamento
    </button>
  `;

  try {
    if (typeof MercadoPago === "undefined") {
      throw new Error("SDK do MercadoPago não carregado. Verifique o <script> no HTML.");
    }

    const respostaKey = await fetch("/pagamentos/public-key");

    if (!respostaKey.ok) {
      Swal.fire("Erro", "Pagamento com cartão indisponível no momento.", "error");
      areaPagamento.classList.add("hidden");
      if (btnEnviar) btnEnviar.classList.remove("hidden");
      return;
    }

    const { publicKey } = await respostaKey.json();

    const mp            = new MercadoPago(publicKey, { locale: "pt-BR" });
    const bricksBuilder = mp.bricks();

    // Desmonta o Brick anterior se existir
    if (paymentBrickController) {
      await paymentBrickController.unmount();
      paymentBrickController = null;
    }

    const settings = {
      initialization: {
        amount: Number(totalPedido)
      },

      customization: {
        visual: {
          style: {
            customVariables: {
              formPadding        : "8px",
              formBackgroundColor: "#ffffff"
            }
          }
        },
        paymentMethods: {
          creditCard : "all",
          debitCard  : "all"
        },
        installments: {
          maxInstallments: 12
        }
      },

      callbacks: {

        onReady: () => {
          console.log("Payment Brick carregado com sucesso");
        },

        onSubmit: async ({ formData }) => {
          try {
            const resposta = await fetch("/pagamentos/processar", {
              method  : "POST",
              headers : { "Content-Type": "application/json" },
              body    : JSON.stringify({
                ...formData,
                pedido_id         : pedidoId,
                transaction_amount: Number(totalPedido)
              })
            });

            const resultado = await resposta.json();

            if (!resposta.ok) {
              Swal.fire("Erro", resultado.erro || "Erro ao processar cartão.", "error");
              return;
            }

            if (resultado.status === "approved") {
              Swal.fire({
                icon              : "success",
                title             : "Pagamento aprovado!",
                confirmButtonText : "Acompanhar",
                confirmButtonColor: "#ff5b00"
              }).then(() => {
                window.location.href = "/pedidos";
              });
              return;
            }

            if (resultado.status === "pending") {
              Swal.fire({
                icon              : "info",
                title             : "Pagamento pendente",
                text              : "Acompanhe o status do seu pedido.",
                confirmButtonText : "Acompanhar",
                confirmButtonColor: "#ff5b00"
              }).then(() => {
                window.location.href = "/pedidos";
              });
              return;
            }

            Swal.fire({
              icon              : "warning",
              title             : "Pagamento não aprovado",
              text              : "Verifique os dados e tente novamente.",
              confirmButtonColor: "#ff5b00"
            });

          } catch (erro) {
            console.error("ERRO AO PROCESSAR CARTÃO:", erro);
            Swal.fire("Erro", "Erro ao processar cartão.", "error");
          }
        },

        onError: (erro) => {
          console.error("ERRO BRICK DETALHADO:", JSON.stringify(erro));
          Swal.fire({
            icon              : "error",
            title             : "Erro no pagamento",
            text              : erro?.message || "Não foi possível carregar o pagamento.",
            confirmButtonColor: "#ff5b00"
          });
        }
      }
    };

    paymentBrickController = await bricksBuilder.create(
      "payment",
      "paymentBrick_container",
      settings
    );

  } catch (erro) {
    console.error("ERRO AO ABRIR CARTÃO:", erro);
    Swal.fire("Erro", erro.message || "Erro ao carregar pagamento com cartão.", "error");
    areaPagamento.classList.add("hidden");
    if (btnEnviar) btnEnviar.classList.remove("hidden");
  }
}

// ─── Verificação de status Pix (polling) ─────────────────────────────────────

function iniciarVerificacaoPix(pedidoId) {
  const intervalo = setInterval(async () => {
    try {
      const resposta = await fetch(`/pagamentos/status/${pedidoId}`);
      const pedido   = await resposta.json();

      if (pedido.status_pagamento === "approved" || pedido.status === "confirmado") {
        clearInterval(intervalo);

        Swal.fire({
          icon              : "success",
          title             : "Pagamento aprovado!",
          text              : "Seu pedido foi confirmado.",
          confirmButtonText : "Acompanhar",
          confirmButtonColor: "#ff5b00"
        }).then(() => {
          window.location.href = "/pedidos";
        });
      }

      if (
        pedido.status_pagamento === "rejected" ||
        pedido.status_pagamento === "cancelled"
      ) {
        clearInterval(intervalo);

        Swal.fire({
          icon              : "error",
          title             : "Pagamento não aprovado",
          text              : "O pagamento foi recusado ou cancelado.",
          confirmButtonColor: "#ff5b00"
        });
      }
    } catch (erro) {
      console.error("Erro ao verificar Pix:", erro);
    }
  }, 5000);
}