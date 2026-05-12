const express = require("express");
const router  = express.Router();
const crypto  = require("crypto");

const db = require("../../models/db");
const { MercadoPagoConfig, Payment } = require("mercadopago");

// ─── Cliente MP (lê direto do .env) ──────────────────────────────────────────

function criarClienteMP() {
  const token = process.env.MP_ACCESS_TOKEN;

  if (!token) {
    throw new Error("MP_ACCESS_TOKEN não definido no .env");
  }

  return new MercadoPagoConfig({ accessToken: token });
}

// Só retorna a notification_url se APP_URL for uma URL pública com https
function getNotificationUrl() {
  const appUrl = process.env.APP_URL || "";
  if (appUrl.startsWith("https://")) {
    return `${appUrl}/pagamentos/webhook`;
  }
  return null;
}

// ─── Public Key ───────────────────────────────────────────────────────────────

router.get("/pagamentos/public-key", (req, res) => {
  const publicKey = process.env.MP_PUBLIC_KEY;

  if (!publicKey) {
    return res.status(500).json({ erro: "MP_PUBLIC_KEY não definida no .env" });
  }

  res.json({ publicKey });
});

// ─── PIX ─────────────────────────────────────────────────────────────────────

router.post("/pagamentos/pix", async (req, res) => {
  try {
    const { pedido_id, transaction_amount } = req.body;

    if (!pedido_id || !transaction_amount) {
      return res.status(400).json({ erro: "Pedido ou valor inválido." });
    }

    const payment = new Payment(criarClienteMP());

    const emailPagador = req.session?.usuario?.email
      || process.env.MP_EMAIL_TESTE
      || "teste@email.com";

    const bodyPix = {
      transaction_amount : Number(transaction_amount),
      description        : `Pedido #${pedido_id}`,
      payment_method_id  : "pix",
      payer              : { email: emailPagador },
      external_reference : String(pedido_id)
    };

    const notificationUrl = getNotificationUrl();
    if (notificationUrl) {
      bodyPix.notification_url = notificationUrl;
    }

    const resposta = await payment.create({
      body           : bodyPix,
      requestOptions : { idempotencyKey: crypto.randomUUID() }
    });

    await db.promise().query(
      `UPDATE pedidos
       SET status_pagamento = ?, mercado_pago_payment_id = ?
       WHERE id = ?`,
      [resposta.status, resposta.id, pedido_id]
    );

    res.json({
      id             : resposta.id,
      status         : resposta.status,
      qr_code        : resposta.point_of_interaction?.transaction_data?.qr_code        || null,
      qr_code_base64 : resposta.point_of_interaction?.transaction_data?.qr_code_base64 || null,
      ticket_url     : resposta.point_of_interaction?.transaction_data?.ticket_url     || null
    });

  } catch (erro) {
    console.error("ERRO PIX:", erro.message);
    res.status(500).json({ erro: erro.message || "Erro ao gerar Pix" });
  }
});

// ─── Cartão ───────────────────────────────────────────────────────────────────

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

    if (!pedido_id || !transaction_amount || !token || !payment_method_id) {
      return res.status(400).json({ erro: "Dados do pagamento inválidos." });
    }

    const payment = new Payment(criarClienteMP());

    const emailPagador = req.session?.usuario?.email
      || process.env.MP_EMAIL_TESTE
      || "teste@email.com";

    const bodyCartao = {
      transaction_amount : Number(transaction_amount),
      token,
      installments       : Number(installments || 1),
      payment_method_id,
      issuer_id,
      description        : `Pedido #${pedido_id}`,
      payer              : { email: emailPagador },
      external_reference : String(pedido_id)
    };

    const notificationUrl = getNotificationUrl();
    if (notificationUrl) {
      bodyCartao.notification_url = notificationUrl;
    }

    const resposta = await payment.create({
      body           : bodyCartao,
      requestOptions : { idempotencyKey: crypto.randomUUID() }
    });

    await db.promise().query(
      `UPDATE pedidos
       SET status_pagamento = ?, mercado_pago_payment_id = ?
       WHERE id = ?`,
      [resposta.status, resposta.id, pedido_id]
    );

    res.json({
      id            : resposta.id,
      status        : resposta.status,
      status_detail : resposta.status_detail
    });

  } catch (erro) {
    console.error("ERRO CARTÃO:", erro.message);
    res.status(500).json({ erro: erro.message || "Erro ao processar cartão" });
  }
});
// No seu routes — atualiza pagamento de pedido já criado
router.put("/pedido/:id/pagamento", (req, res) => {
  const { tipo_pagamento, forma_pagamento_detalhe, status_pagamento, precisa_troco, troco_para } = req.body;

  db.query(
    `UPDATE pedidos SET tipo_pagamento=?, forma_pagamento_detalhe=?, status_pagamento=?, precisa_troco=?, troco_para=? WHERE id=?`,
    [tipo_pagamento, forma_pagamento_detalhe, status_pagamento, precisa_troco, troco_para, req.params.id],
    (err) => {
      if (err) return res.status(500).json({ erro: "Erro ao atualizar pagamento" });
      res.json({ sucesso: true });
    }
  );
});
// ─── Webhook ──────────────────────────────────────────────────────────────────
// Chamado automaticamente pelo Mercado Pago quando o status do pagamento muda.
// Só funciona em produção com APP_URL configurado com https no .env

router.post("/pagamentos/webhook", async (req, res) => {
  res.sendStatus(200);

  try {
    const { type, data } = req.body;

    if (type !== "payment" || !data?.id) return;

    const payment  = new Payment(criarClienteMP());
    const detalhes = await payment.get({ id: data.id });

    const novoStatus  = detalhes.status;
    const pedidoId    = detalhes.external_reference;
    const metodoPagto = detalhes.payment_type_id;

    if (!pedidoId) {
      console.warn("Webhook sem external_reference. payment_id:", data.id);
      return;
    }

    await db.promise().query(
      `UPDATE pedidos
       SET status_pagamento = ?, mercado_pago_payment_id = ?
       WHERE id = ?`,
      [novoStatus, data.id, pedidoId]
    );

    await db.promise().query(
      `INSERT INTO pagamentos_notificacoes (pedido_id, payment_id, status, tipo, payload)
       VALUES (?, ?, ?, ?, ?)`,
      [pedidoId, data.id, novoStatus, metodoPagto, JSON.stringify(detalhes)]
    );

    if (novoStatus === "approved") {
      await liberarPedido(pedidoId);
    }

    if (novoStatus === "rejected" || novoStatus === "cancelled") {
      await cancelarPedido(pedidoId);
    }

  } catch (erro) {
    console.error("ERRO WEBHOOK:", erro.message);
  }
});

// ─── Lógica de negócio ────────────────────────────────────────────────────────

async function liberarPedido(pedidoId) {
  await db.promise().query(
    `UPDATE pedidos SET status = 'confirmado' WHERE id = ?`,
    [pedidoId]
  );
  console.log(`✅ Pedido #${pedidoId} confirmado após pagamento aprovado.`);
}

async function cancelarPedido(pedidoId) {
  await db.promise().query(
    `UPDATE pedidos SET status = 'cancelado' WHERE id = ?`,
    [pedidoId]
  );
  console.log(`❌ Pedido #${pedidoId} cancelado após pagamento recusado.`);
}
router.get("/pagamentos/status/:pedidoId", async (req, res) => {
  try {
    const { pedidoId } = req.params;

    const [rows] = await db.promise().query(
      `SELECT id, status, status_pagamento, mercado_pago_payment_id
       FROM pedidos
       WHERE id = ?`,
      [pedidoId]
    );

    if (!rows.length) {
      return res.status(404).json({ erro: "Pedido não encontrado." });
    }

    res.json(rows[0]);
  } catch (erro) {
    console.error("ERRO AO CONSULTAR STATUS:", erro);
    res.status(500).json({ erro: "Erro ao consultar status do pagamento." });
  }
});
module.exports = router;