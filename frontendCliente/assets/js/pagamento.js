let paymentBrickController = null;

async function abrirPagamentoPix(pedidoId, totalPedido) {
  const areaPagamento = document.getElementById("areaPagamentoOnline");

  areaPagamento.classList.remove("hidden");

  areaPagamento.innerHTML = `
    <h3>Pagamento Pix</h3>
    <p>Gerando Pix...</p>
  `;

  const resposta = await fetch("/pagamentos/pix", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      pedido_id: pedidoId,
      transaction_amount: Number(totalPedido)
    })
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    Swal.fire("Erro", dados.erro || "Erro ao gerar Pix.", "error");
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

    <button class="btn-enviar-pedido" onclick="window.location.href='/pedidos'">
      Acompanhar pedido
    </button>
  `;
}

function copiarCodigoPix() {
  const codigo = document.getElementById("codigoPix");

  codigo.select();
  codigo.setSelectionRange(0, 99999);

  navigator.clipboard.writeText(codigo.value);

  Swal.fire({
    icon: "success",
    title: "Código Pix copiado!",
    confirmButtonColor: "#ff5b00"
  });
}

async function abrirPagamentoCartao(pedidoId, totalPedido) {
  const areaPagamento = document.getElementById("areaPagamentoOnline");

  areaPagamento.classList.remove("hidden");

  areaPagamento.innerHTML = `
    <h3>Pagamento com cartão</h3>
    <div id="paymentBrick_container"></div>
  `;

  const respostaKey = await fetch("/pagamentos/public-key");
  const { publicKey } = await respostaKey.json();

  const mp = new MercadoPago(publicKey, {
    locale: "pt-BR"
  });

  const bricksBuilder = mp.bricks();

  const settings = {
    initialization: {
      amount: Number(totalPedido)
    },

    customization: {
      paymentMethods: {
        creditCard: "all",
        debitCard: "all",
        bankTransfer: "none",
        maxInstallments: 12
      }
    },

    callbacks: {
      onReady: () => {
        console.log("Payment Brick carregado");
      },

      onSubmit: async ({ formData }) => {
        const resposta = await fetch("/pagamentos/processar", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            ...formData,
            pedido_id: pedidoId,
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
            icon: "success",
            title: "Pagamento aprovado!",
            confirmButtonText: "Acompanhar",
            confirmButtonColor: "#ff5b00"
          }).then(() => {
            window.location.href = "/pedidos";
          });
          return;
        }

        Swal.fire({
          icon: "warning",
          title: "Pagamento não aprovado",
          text: "Tente novamente.",
          confirmButtonColor: "#ff5b00"
        });
      },

      onError: (erro) => {
        console.log("ERRO BRICK:", erro);
      }
    }
  };

  if (paymentBrickController) {
    paymentBrickController.unmount();
  }

  paymentBrickController = await bricksBuilder.create(
    "payment",
    "paymentBrick_container",
    settings
  );
}