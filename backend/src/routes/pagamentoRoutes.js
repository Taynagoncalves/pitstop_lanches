const express = require("express");
const router  = express.Router();
const crypto  = require("crypto");

const db = require("../../models/db");
const { MercadoPagoConfig, Payment } = require("mercadopago");

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Busca as credenciais do MP salvas pelo admin no banco. */
async function getConfigMP() {
  const [rows] = await db.promise().query(
    `SELECT access_token, public_key, ambiente
     FROM configuracoes_mercadopago
     WHERE ativo = 1
     ORDER BY id DESC
     LIMIT 1`
  );

  if (!rows.length || !rows[0].access_token) {
    throw new Error("Mercado Pago não configurado. Acesse o painel admin.");
  }

  return rows[0];
}

/** Cria um cliente MP com o token atual do banco. */
async function criarClienteMP() {
  const config = await getConfigMP();
  return new MercadoPagoConfig({ accessToken: config.access_token });
}

// ─── Rotas públicas ───────────────────────────────────────────────────────────

/** Retorna a public key para o Payment Brick no frontend. */
router.get("/pagamentos/public-key", async (req, res) => {
  try {
    const config = await getConfigMP();
    res.json({ publicKey: config.public_key });
  } catch (erro) {
    res.status(500).json({ erro: erro.message });
  }
});

// ─── PIX ─────────────────────────────────────────────────────────────────────

router.post("/pagamentos/pix", async (req, res) => {
  try {
    const { pedido_id, transaction_amount } = req.body;

    if (!pedido_id || !transaction_amount) {
      return res.status(400).json({ erro: "Pedido ou valor inválido." });
    }

    const cliente  = await criarClienteMP();
    const config   = await getConfigMP();
    const payment  = new Payment(cliente);

    // Em produção use o e-mail real do usuário logado (req.session.usuario?.email)
    const emailPagador = req.session?.usuario?.email
      || process.env.MP_EMAIL_TESTE
      || "teste@email.com";

    const resposta = await payment.create({
      body: {
        transaction_amount : Number(transaction_amount),
        description        : `Pedido #${pedido_id}`,
        payment_method_id  : "pix",
        payer              : { email: emailPagador },
        external_reference : String(pedido_id),
        notification_url   : `${process.env.APP_URL}/pagamentos/webhook`
      },
      requestOptions: { idempotencyKey: crypto.randomUUID() }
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
    console.error("ERRO PIX:", JSON.stringify(erro, null, 2));
    res.status(500).json({ erro: erro.message || "Erro ao gerar Pix" });
  }
});

// ─── Cartão de crédito / débito ───────────────────────────────────────────────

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

    const cliente = await criarClienteMP();
    const payment = new Payment(cliente);

    const emailPagador = req.session?.usuario?.email
      || process.env.MP_EMAIL_TESTE
      || "teste@email.com";

    const resposta = await payment.create({
      body: {
        transaction_amount : Number(transaction_amount),
        token,
        installments       : Number(installments || 1),
        payment_method_id,
        issuer_id,
        description        : `Pedido #${pedido_id}`,
        payer              : { email: emailPagador },
        external_reference : String(pedido_id),
        notification_url   : `${process.env.APP_URL}/pagamentos/webhook`
      },
      requestOptions: { idempotencyKey: crypto.randomUUID() }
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
    console.error("ERRO CARTÃO:", JSON.stringify(erro, null, 2));
    res.status(500).json({ erro: erro.message || "Erro ao processar cartão" });
  }
});

// ─── Webhook ──────────────────────────────────────────────────────────────────
// O Mercado Pago chama esta rota automaticamente quando o status do pagamento muda.
// Requisitos:
//   • URL pública com HTTPS (use ngrok em desenvolvimento)
//   • Deve responder 200 rapidamente — processamento é assíncrono

router.post("/pagamentos/webhook", async (req, res) => {
  // 1. Responde 200 imediatamente para o MP não retentar
  res.sendStatus(200);

  try {
    const { type, data } = req.body;

    // Só nos interessa o evento "payment"
    if (type !== "payment" || !data?.id) return;

    const paymentId = data.id;

    // 2. Consulta o status atualizado direto na API do MP
    const cliente  = await criarClienteMP();
    const payment  = new Payment(cliente);
    const detalhes = await payment.get({ id: paymentId });

    const novoStatus  = detalhes.status;            // "approved" | "pending" | "rejected" …
    const pedidoId    = detalhes.external_reference; // id do pedido enviado na criação
    const metodoPagto = detalhes.payment_type_id;   // "bank_transfer" (pix) | "credit_card" …

    if (!pedidoId) {
      console.warn("Webhook sem external_reference. payment_id:", paymentId);
      return;
    }

    // 3. Atualiza o pedido
    await db.promise().query(
      `UPDATE pedidos
       SET status_pagamento = ?, mercado_pago_payment_id = ?
       WHERE id = ?`,
      [novoStatus, paymentId, pedidoId]
    );

    // 4. Grava o log da notificação (auditoria)
    await db.promise().query(
      `INSERT INTO pagamentos_notificacoes (pedido_id, payment_id, status, tipo, payload)
       VALUES (?, ?, ?, ?, ?)`,
      [pedidoId, paymentId, novoStatus, metodoPagto, JSON.stringify(detalhes)]
    );

    // 5. Lógica de negócio após confirmação
    if (novoStatus === "approved") {
      await liberarPedido(pedidoId);
    }

    if (novoStatus === "rejected" || novoStatus === "cancelled") {
      await cancelarPedido(pedidoId);
    }

  } catch (erro) {
    // NÃO retorna erro HTTP — o MP retentaria chamadas com status 5xx
    console.error("ERRO WEBHOOK:", JSON.stringify(erro, null, 2));
  }
});

// ─── Lógica de negócio ────────────────────────────────────────────────────────

async function liberarPedido(pedidoId) {
  await db.promise().query(
    `UPDATE pedidos SET status = 'confirmado' WHERE id = ?`,
    [pedidoId]
  );
  console.log(`✅ Pedido #${pedidoId} confirmado após pagamento aprovado.`);
  // Aqui você pode: enviar e-mail, notificar via WebSocket, etc.
}

async function cancelarPedido(pedidoId) {
  await db.promise().query(
    `UPDATE pedidos SET status = 'cancelado' WHERE id = ?`,
    [pedidoId]
  );
  console.log(`❌ Pedido #${pedidoId} cancelado após pagamento recusado.`);
}

// ─── Rotas de config (usadas pela página admin) ───────────────────────────────

/** Lê a config atual para preencher o formulário admin. */
router.get("/admin/api/mp-config", async (req, res) => {
  if (!req.session?.adminLogado) {
    return res.status(401).json({ erro: "Não autorizado." });
  }

  try {
    const [rows] = await db.promise().query(
      `SELECT access_token, public_key, ambiente, ativo
       FROM configuracoes_mercadopago
       ORDER BY id DESC LIMIT 1`
    );

    if (!rows.length) {
      return res.json({ access_token: "", public_key: "", ambiente: "sandbox", ativo: 1 });
    }

    res.json(rows[0]);
  } catch (erro) {
    res.status(500).json({ erro: "Erro ao buscar configuração." });
  }
});

/** Salva (upsert) a config do MP. */
router.post("/admin/api/mp-config", async (req, res) => {
  if (!req.session?.adminLogado) {
    return res.status(401).json({ erro: "Não autorizado." });
  }

  const { access_token, public_key, ambiente } = req.body;

  if (!access_token || !public_key) {
    return res.status(400).json({ erro: "Access Token e Public Key são obrigatórios." });
  }

  if (!["sandbox", "producao"].includes(ambiente)) {
    return res.status(400).json({ erro: "Ambiente inválido." });
  }

  try {
    // Verifica se já existe algum registro
    const [rows] = await db.promise().query(
      `SELECT id FROM configuracoes_mercadopago LIMIT 1`
    );

    if (rows.length) {
      await db.promise().query(
        `UPDATE configuracoes_mercadopago
         SET access_token = ?, public_key = ?, ambiente = ?
         WHERE id = ?`,
        [access_token, public_key, ambiente, rows[0].id]
      );
    } else {
      await db.promise().query(
        `INSERT INTO configuracoes_mercadopago (access_token, public_key, ambiente)
         VALUES (?, ?, ?)`,
        [access_token, public_key, ambiente]
      );
    }

    res.json({ mensagem: "Configuração salva com sucesso!" });
  } catch (erro) {
    console.error("ERRO AO SALVAR CONFIG MP:", erro);
    res.status(500).json({ erro: "Erro ao salvar configuração." });
  }
});

module.exports = router;