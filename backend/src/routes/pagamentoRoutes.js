const express = require("express");
const router = express.Router();
const crypto = require("crypto");

const db = require("../../models/db");

const { MercadoPagoConfig, Payment } = require("mercadopago");

const EMAIL_COMPRADOR_TESTE = "test_user_1925258602369366770@testuser.com";

const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN
});

router.get("/pagamentos/public-key", (req, res) => {
  res.json({
    publicKey: process.env.MP_PUBLIC_KEY
  });
});

router.post("/pagamentos/pix", async (req, res) => {
  try {
    const { pedido_id, transaction_amount } = req.body;

    const payment = new Payment(client);

    const resposta = await payment.create({
      body: {
        transaction_amount: Number(transaction_amount),
        description: `Pedido #${pedido_id}`,
        payment_method_id: "pix",
        payer: {
          email: EMAIL_COMPRADOR_TESTE
        },
        external_reference: String(pedido_id)
      },
      requestOptions: {
        idempotencyKey: crypto.randomUUID()
      }
    });

    await db.promise().query(
      `
      UPDATE pedidos
      SET status_pagamento = ?, mercado_pago_payment_id = ?
      WHERE id = ?
      `,
      [resposta.status, resposta.id, pedido_id]
    );

    res.json({
      id: resposta.id,
      status: resposta.status,
      qr_code: resposta.point_of_interaction?.transaction_data?.qr_code || null,
      qr_code_base64: resposta.point_of_interaction?.transaction_data?.qr_code_base64 || null,
      ticket_url: resposta.point_of_interaction?.transaction_data?.ticket_url || null
    });

  } catch (erro) {
    console.log("ERRO PIX COMPLETO:", JSON.stringify(erro, null, 2));

    res.status(500).json({
      erro: "Erro ao gerar Pix"
    });
  }
});

router.post("/pagamentos/processar", async (req, res) => {
  try {
    const {
      pedido_id,
      transaction_amount,
      token,
      installments,
      payment_method_id,
      issuer_id
    } = req.body;

    const payment = new Payment(client);

    const resposta = await payment.create({
      body: {
        transaction_amount: Number(transaction_amount),
        token,
        installments: Number(installments || 1),
        payment_method_id,
        issuer_id,
        description: `Pedido #${pedido_id}`,
        payer: {
          email: EMAIL_COMPRADOR_TESTE
        },
        external_reference: String(pedido_id)
      },
      requestOptions: {
        idempotencyKey: crypto.randomUUID()
      }
    });

    await db.promise().query(
      `
      UPDATE pedidos
      SET status_pagamento = ?, mercado_pago_payment_id = ?
      WHERE id = ?
      `,
      [resposta.status, resposta.id, pedido_id]
    );

    res.json({
      id: resposta.id,
      status: resposta.status,
      status_detail: resposta.status_detail
    });

  } catch (erro) {
    console.log("ERRO CARTÃO COMPLETO:", JSON.stringify(erro, null, 2));

    res.status(500).json({
      erro: "Erro ao processar cartão"
    });
  }
});

module.exports = router;