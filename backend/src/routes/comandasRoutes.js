const express = require("express");
const router = express.Router();
const db = require("../../models/db");

// LISTAR MESAS ATIVAS PARA O GARÇOM
router.get("/garcom/mesas", (req, res) => {
  const sql = `
    SELECT id, numero, nome, status
    FROM mesas
    WHERE ativo = 1
    ORDER BY numero ASC
  `;

  db.query(sql, (erro, mesas) => {
    if (erro) {
      console.error("ERRO AO BUSCAR MESAS:", erro);
      return res.status(500).json({ erro: "Erro ao buscar mesas." });
    }

    res.json(mesas);
  });
});

// BUSCAR OU CRIAR COMANDA ABERTA PARA UMA MESA
async function buscarOuCriarComanda(mesa_id, garcom_nome) {
  const [comandas] = await db.promise().query(
    `
      SELECT *
      FROM comandas
      WHERE mesa_id = ?
      AND status = 'aberta'
      LIMIT 1
    `,
    [mesa_id]
  );

  if (comandas.length > 0) {
    return comandas[0];
  }

  const [resultado] = await db.promise().query(
    `
      INSERT INTO comandas (mesa_id, garcom_nome, status, total)
      VALUES (?, ?, 'aberta', 0)
    `,
    [mesa_id, garcom_nome || null]
  );

  await db.promise().query(
    `
      UPDATE mesas
      SET status = 'ocupada'
      WHERE id = ?
    `,
    [mesa_id]
  );

  return {
    id: resultado.insertId,
    mesa_id,
    garcom_nome,
    status: "aberta",
    total: 0
  };
}

// ENVIAR PEDIDO DA MESA PARA COZINHA
router.post("/garcom/pedidos", async (req, res) => {
  const conexao = db.promise();

  try {
    const {
      mesa_id,
      garcom_nome,
      itens
    } = req.body;

    if (!mesa_id) {
      return res.status(400).json({ erro: "Selecione uma mesa." });
    }

    if (!itens || !Array.isArray(itens) || itens.length === 0) {
      return res.status(400).json({ erro: "Adicione pelo menos um item." });
    }

    const [mesas] = await conexao.query(
      `
        SELECT id, numero, nome
        FROM mesas
        WHERE id = ?
        AND ativo = 1
        LIMIT 1
      `,
      [mesa_id]
    );

    if (!mesas.length) {
      return res.status(404).json({ erro: "Mesa não encontrada ou inativa." });
    }

    const mesa = mesas[0];

    const comanda = await buscarOuCriarComanda(mesa_id, garcom_nome);

    let totalPedido = 0;
    const itensCalculados = [];

    for (const item of itens) {
      const produtoId = Number(item.produto_id);
      const quantidade = Number(item.quantidade || 1);
      const observacao = item.observacao || null;

      if (!produtoId || quantidade <= 0) continue;

      const [produtos] = await conexao.query(
        `
          SELECT id, nome, preco
          FROM produtos
          WHERE id = ?
          LIMIT 1
        `,
        [produtoId]
      );

      if (!produtos.length) continue;

      const produto = produtos[0];
      const subtotal = Number(produto.preco) * quantidade;

      totalPedido += subtotal;

      itensCalculados.push({
        produto_id: produto.id,
        nome: produto.nome,
        preco: Number(produto.preco),
        quantidade,
        observacao
      });
    }

    if (!itensCalculados.length) {
      return res.status(400).json({ erro: "Nenhum item válido encontrado." });
    }

    const [pedidoResultado] = await conexao.query(
      `
        INSERT INTO pedidos
        (
          usuario_id,
          total,
          status,
          tipo_pagamento,
          tipo_entrega,
          nome_cliente,
          telefone_cliente,
          forma_pagamento,
          taxa_entrega,
          status_pagamento,
          origem,
          mesa_id,
          comanda_id,
          garcom_nome
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        null,
        totalPedido,
        "novo",
        null,
        null,
        mesa.nome || `Mesa ${mesa.numero}`,
        null,
        "comanda",
        0,
        "pago_na_loja",
        "mesa",
        mesa_id,
        comanda.id,
        garcom_nome || null
      ]
    );

    const pedidoId = pedidoResultado.insertId;

    for (const item of itensCalculados) {
      await conexao.query(
        `
          INSERT INTO pedido_itens
          (pedido_id, produto_id, quantidade, observacao)
          VALUES (?, ?, ?, ?)
        `,
        [
          pedidoId,
          item.produto_id,
          item.quantidade,
          item.observacao
        ]
      );
    }

    await conexao.query(
      `
        UPDATE comandas
        SET total = total + ?
        WHERE id = ?
      `,
      [totalPedido, comanda.id]
    );

    await conexao.query(
      `
        UPDATE mesas
        SET status = 'ocupada'
        WHERE id = ?
      `,
      [mesa_id]
    );

    res.status(201).json({
      sucesso: true,
      pedido_id: pedidoId,
      comanda_id: comanda.id,
      total: totalPedido
    });

  } catch (erro) {
    console.error("ERRO AO CRIAR PEDIDO DE MESA:", erro);

    res.status(500).json({
      erro: "Erro ao enviar pedido da mesa."
    });
  }
});

module.exports = router;