const express = require("express");
const router = express.Router();
const db = require("../../models/db");

/* DETALHES PEDIDO */
router.get("/admin/pedidos/:id/detalhes", async (req, res) => {

  const { id } = req.params;

  try {

    const [pedidos] = await db.promise().query(
  `
  SELECT
    id,
    nome_cliente,
    telefone_cliente,
    tipo_entrega,
    rua,
    numero,
    bairro,
    complemento,
    taxa_entrega,
    tipo_pagamento,
    forma_pagamento_detalhe,
    total,
    precisa_troco,
    troco_para
  FROM pedidos
  WHERE id = ?
  `,
  [id]
);
    if (!pedidos.length) {
      return res.status(404).json({
        erro: "Pedido não encontrado"
      });
    }

    const pedido = pedidos[0];

    const [itens] = await db.promise().query(
      `
      SELECT 
        pi.id,
        pi.quantidade,
        pi.observacao,
        p.nome,
        p.preco,

        (
          SELECT GROUP_CONCAT(
            CONCAT(' + ', pia.quantidade,  a.nome)
            SEPARATOR ', '
          )
          FROM pedido_item_adicionais pia
          INNER JOIN adicionais a
            ON a.id = pia.adicional_id
          WHERE pia.pedido_item_id = pi.id
        ) AS adicionais

      FROM pedido_itens pi

      INNER JOIN produtos p
        ON p.id = pi.produto_id

      WHERE pi.pedido_id = ?
      `,
      [id]
    );

    pedido.itens = itens;

    res.json(pedido);

  } catch (erro) {

    console.log("ERRO DETALHES PEDIDO:", erro);

    res.status(500).json({
      erro: "Erro ao buscar detalhes do pedido"
    });
  }
});

module.exports = router;