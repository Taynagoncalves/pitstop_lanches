const express = require("express");
const router = express.Router();
const db = require("../../models/db");

// ADICIONAR AO CARRINHO
router.post("/carrinho/adicionar", (req, res) => {
  const {
    usuario_id,
    produto_id,
    quantidade,
    observacao,
    adicionais
  } = req.body;

  if (!produto_id) {
    return res.status(400).json({ erro: "Produto é obrigatório" });
  }

  const qtd = quantidade || 1;
  const usuarioId = usuario_id || null;

  const buscarCarrinho = `
    SELECT * FROM carrinhos 
    WHERE (usuario_id = ? OR usuario_id IS NULL) 
    AND status = 'aberto'
    LIMIT 1
  `;

  db.query(buscarCarrinho, [usuarioId], (err, carrinhos) => {
    if (err) {
      console.log("ERRO AO BUSCAR CARRINHO:", err);
      return res.status(500).json({ erro: "Erro ao buscar carrinho" });
    }

    const criarItem = (carrinho_id) => {
      const sqlItem = `
        INSERT INTO carrinho_itens 
        (carrinho_id, produto_id, quantidade, observacao)
        VALUES (?, ?, ?, ?)
      `;

      db.query(
        sqlItem,
        [carrinho_id, produto_id, qtd, observacao || null],
        (err, result) => {
          if (err) {
            console.log("ERRO AO ADICIONAR ITEM:", err);
            return res.status(500).json({ erro: "Erro ao adicionar item" });
          }

          const itemId = result.insertId;

          if (adicionais && adicionais.length > 0) {
            const valores = adicionais.map((a) => [
              itemId,
              a.adicional_id,
              a.quantidade || 1
            ]);

            const sqlAdicionais = `
              INSERT INTO carrinho_item_adicionais 
              (carrinho_item_id, adicional_id, quantidade)
              VALUES ?
            `;

            db.query(sqlAdicionais, [valores], (err) => {
              if (err) {
                console.log("ERRO AO SALVAR ADICIONAIS:", err);
                return res.status(500).json({ erro: "Erro ao salvar adicionais" });
              }

              return res.json({ sucesso: true });
            });
          } else {
            return res.json({ sucesso: true });
          }
        }
      );
    };

    if (carrinhos.length === 0) {
      const sqlNovo = `
        INSERT INTO carrinhos (usuario_id, status)
        VALUES (?, 'aberto')
      `;

      db.query(sqlNovo, [usuarioId], (err, result) => {
        if (err) {
          console.log("ERRO AO CRIAR CARRINHO:", err);
          return res.status(500).json({ erro: "Erro ao criar carrinho" });
        }

        criarItem(result.insertId);
      });
    } else {
      criarItem(carrinhos[0].id);
    }
  });
});

// CONTADOR DO CARRINHO
router.get("/carrinho/contador/:usuario_id", (req, res) => {
  const { usuario_id } = req.params;

  const sql = `
    SELECT SUM(ci.quantidade) AS total
    FROM carrinhos c
    JOIN carrinho_itens ci ON ci.carrinho_id = c.id
    WHERE c.usuario_id = ? AND c.status = 'aberto'
  `;

  db.query(sql, [usuario_id], (err, result) => {
    if (err) {
      console.log("ERRO AO CONTAR CARRINHO:", err);
      return res.status(500).json({ erro: "Erro ao contar carrinho" });
    }

    res.json({ total: result[0].total || 0 });
  });
});

// LISTAR CARRINHO
router.get("/carrinho/:usuario_id", (req, res) => {
  const { usuario_id } = req.params;

  const sql = `
    SELECT 
      ci.id,
      ci.produto_id,
      ci.quantidade,
      ci.observacao,
      p.nome,
      p.preco,
      p.imagem,

      COALESCE((
        SELECT SUM(a.valor * cia.quantidade)
        FROM carrinho_item_adicionais cia
        INNER JOIN adicionais a ON a.id = cia.adicional_id
        WHERE cia.carrinho_item_id = ci.id
      ), 0) AS total_adicionais,

      (
        SELECT GROUP_CONCAT(
          CONCAT(a.nome, ' +', cia.quantidade)
          SEPARATOR ', '
        )
        FROM carrinho_item_adicionais cia
        INNER JOIN adicionais a ON a.id = cia.adicional_id
        WHERE cia.carrinho_item_id = ci.id
      ) AS adicionais_nomes

    FROM carrinhos c
    JOIN carrinho_itens ci ON ci.carrinho_id = c.id
    JOIN produtos p ON p.id = ci.produto_id
    WHERE c.usuario_id = ? AND c.status = 'aberto'
  `;

  db.query(sql, [usuario_id], (err, itens) => {
    if (err) {
      console.log(err);
      return res.status(500).json({ erro: "Erro ao buscar carrinho" });
    }

    res.json(itens);
  });
});



function calcularDistanciaKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;

  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

async function geocodificarEndereco(endereco) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(endereco)}`;

  const resposta = await fetch(url, {
    headers: {
      "User-Agent": "AvenidaoContainer/1.0"
    }
  });

  const dados = await resposta.json();

  if (!dados.length) return null;

  return {
    lat: Number(dados[0].lat),
    lon: Number(dados[0].lon)
  };
}

async function calcularTaxaEntrega({ rua, numero, bairro }) {
  const enderecoLoja = "Avenida Papagaios, 2191, Floresta, Cascavel, Paraná";
  const enderecoCliente = `${rua}, ${numero}, ${bairro}, Cascavel, Paraná`;

  const loja = await geocodificarEndereco(enderecoLoja);
  const cliente = await geocodificarEndereco(enderecoCliente);

  if (!loja || !cliente) {
    throw new Error("Não foi possível calcular a distância");
  }

  const distancia = calcularDistanciaKm(
    loja.lat,
    loja.lon,
    cliente.lat,
    cliente.lon
  );

  const [faixas] = await db.promise().query(
    `
      SELECT *
      FROM faixas_entrega
      WHERE distancia_km >= ?
      ORDER BY distancia_km ASC
      LIMIT 1
    `,
    [distancia]
  );

  if (!faixas.length) {
    return null;
  }

  return {
    distancia,
    valor: Number(faixas[0].valor)
  };
}

router.post("/pedido/finalizar", async (req, res) => {
  const {
    usuario_id,
    nome_cliente,
    telefone_cliente,
    tipo_entrega,
    tipo_pagamento,
    forma_pagamento_detalhe,
    status_pagamento,
    cep,
    rua,
    bairro,
    numero,
    complemento,
    precisa_troco,
    troco_para,
    taxa_entrega
  } = req.body;

  const conn = db.promise();

  try {
    const [carrinhos] = await conn.query(
      "SELECT id FROM carrinhos WHERE usuario_id = ? AND status = 'aberto' LIMIT 1",
      [usuario_id]
    );

    if (!carrinhos.length) {
      return res.status(400).json({ erro: "Carrinho vazio" });
    }

    const carrinhoId = carrinhos[0].id;

    const [itens] = await conn.query(
      `
      SELECT 
        ci.id AS carrinho_item_id,
        ci.produto_id,
        ci.quantidade,
        ci.observacao,
        p.preco,
        COALESCE(SUM(a.valor * cia.quantidade), 0) AS total_adicionais
      FROM carrinho_itens ci
      JOIN produtos p ON p.id = ci.produto_id
      LEFT JOIN carrinho_item_adicionais cia ON cia.carrinho_item_id = ci.id
      LEFT JOIN adicionais a ON a.id = cia.adicional_id
      WHERE ci.carrinho_id = ?
      GROUP BY ci.id
      `,
      [carrinhoId]
    );

    if (!itens.length) {
      return res.status(400).json({ erro: "Carrinho vazio" });
    }

    let taxaEntrega = 0;

    if (tipo_entrega === "entrega") {
      taxaEntrega = Number(taxa_entrega || 0);

      if (taxaEntrega <= 0) {
        return res.status(400).json({
          erro: "Taxa de entrega não calculada. Verifique o endereço."
        });
      }
    }

    const subtotal = itens.reduce((soma, item) => {
      return soma + (Number(item.preco) + Number(item.total_adicionais)) * Number(item.quantidade);
    }, 0);

    const total = subtotal + taxaEntrega;

    const statusPagamentoFinal =
      tipo_pagamento === "online"
        ? "aguardando_pagamento"
        : "presencial";

    const [pedidoResult] = await conn.query(
      `
      INSERT INTO pedidos
      (
        usuario_id,
        total,
        taxa_entrega,
        status,
        tipo_pagamento,
        tipo_entrega,
        nome_cliente,
        telefone_cliente,
        cep,
        rua,
        bairro,
        numero,
        complemento,
        forma_pagamento_detalhe,
        precisa_troco,
        troco_para,
        status_pagamento
      )
      VALUES (?, ?, ?, 'novo', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        usuario_id,
        total,
        taxaEntrega,
        tipo_pagamento,
        tipo_entrega,
        nome_cliente,
        telefone_cliente,
        cep || null,
        rua || null,
        bairro || null,
        numero || null,
        complemento || null,
        forma_pagamento_detalhe,
        precisa_troco ? 1 : 0,
        troco_para || null,
        statusPagamentoFinal
      ]
    );

    const pedidoId = pedidoResult.insertId;

    const valoresItens = itens.map((item) => [
      pedidoId,
      item.produto_id,
      item.quantidade,
      item.observacao || null
    ]);

    await conn.query(
      `
      INSERT INTO pedido_itens
      (pedido_id, produto_id, quantidade, observacao)
      VALUES ?
      `,
      [valoresItens]
    );

    const [pedidoItens] = await conn.query(
      `
      SELECT id, produto_id
      FROM pedido_itens
      WHERE pedido_id = ?
      `,
      [pedidoId]
    );

    const [adicionaisCarrinho] = await conn.query(
      `
      SELECT 
        ci.produto_id,
        cia.adicional_id,
        cia.quantidade
      FROM carrinho_item_adicionais cia
      JOIN carrinho_itens ci ON ci.id = cia.carrinho_item_id
      WHERE ci.carrinho_id = ?
      `,
      [carrinhoId]
    );

    const valoresAdicionais = [];

    adicionaisCarrinho.forEach((adc) => {
      const pedidoItem = pedidoItens.find((pi) => pi.produto_id === adc.produto_id);

      if (pedidoItem) {
        valoresAdicionais.push([
          pedidoItem.id,
          adc.adicional_id,
          adc.quantidade
        ]);
      }
    });

    if (valoresAdicionais.length > 0) {
      await conn.query(
        `
        INSERT INTO pedido_item_adicionais
        (pedido_item_id, adicional_id, quantidade)
        VALUES ?
        `,
        [valoresAdicionais]
      );
    }

    await conn.query(
      "UPDATE carrinhos SET status = 'finalizado' WHERE id = ?",
      [carrinhoId]
    );

    res.json({
      sucesso: true,
      pedido_id: pedidoId
    });

  } catch (erro) {
    console.log("ERRO AO FINALIZAR PEDIDO:", erro);
    res.status(500).json({ erro: "Erro ao finalizar pedido" });
  }
});

// LISTAR PEDIDOS NO ADMIN
router.get("/admin/pedidos", (req, res) => {
  const sql = `
    SELECT 
      id,
      nome_cliente,
      telefone_cliente,
      total,
      status,
      status_pagamento,
      mercado_pago_payment_id,
      tipo_pagamento,
      tipo_entrega,
      forma_pagamento_detalhe,
      rua,
      bairro,
      numero,
      complemento,
      criado_em
    FROM pedidos
    WHERE 
      tipo_pagamento != 'online'
      OR status_pagamento = 'approved'
    ORDER BY id DESC
  `;

  db.query(sql, (erro, pedidos) => {
    if (erro) {
      console.log("ERRO AO BUSCAR PEDIDOS:", erro);
      return res.status(500).json({ erro: "Erro ao buscar pedidos" });
    }

    res.json(pedidos);
  });
});

// ATUALIZAR STATUS DO PEDIDO
router.put("/admin/pedido/:id/status", (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const sql = `UPDATE pedidos SET status = ? WHERE id = ?`;

  db.query(sql, [status, id], (erro) => {
    if (erro) {
      console.log("ERRO AO ATUALIZAR STATUS:", erro);
      return res.status(500).json({ erro: "Erro ao atualizar status" });
    }

    res.json({ sucesso: true });
  });
});

// PEDIDOS DO CLIENTE
router.get("/cliente/pedidos/:usuario_id", async (req, res) => {
  const { usuario_id } = req.params;

  try {
    const [pedidos] = await db.promise().query(
      `
      SELECT *
      FROM pedidos
      WHERE usuario_id = ?
        AND (tipo_pagamento != 'online' OR status_pagamento = 'approved')
      ORDER BY id DESC
      `,
      [usuario_id]
    );

    for (const pedido of pedidos) {
      const [itens] = await db.promise().query(
        `
        SELECT 
          pi.id,
          pi.quantidade,
          pi.observacao,
          p.nome,
          p.preco,
          (
            SELECT GROUP_CONCAT(CONCAT(a.nome, ' +', pia.quantidade) SEPARATOR ', ')
            FROM pedido_item_adicionais pia
            INNER JOIN adicionais a ON a.id = pia.adicional_id
            WHERE pia.pedido_item_id = pi.id
          ) AS adicionais
        FROM pedido_itens pi
        INNER JOIN produtos p ON p.id = pi.produto_id
        WHERE pi.pedido_id = ?
        `,
        [pedido.id]
      );

      pedido.itens = itens;
    }

    res.json(pedidos);

  } catch (erro) {
    console.log("ERRO PEDIDOS CLIENTE:", erro);
    res.status(500).json({ erro: "Erro ao buscar pedidos" });
  }
});

// ATUALIZAR FORMA DE PAGAMENTO (troca após pedido criado)
router.put("/pedido/:id/pagamento", (req, res) => {
  const { id } = req.params;
  const {
    tipo_pagamento,
    forma_pagamento_detalhe,
    status_pagamento,
    precisa_troco,
    troco_para
  } = req.body;

  const sql = `
    UPDATE pedidos
    SET
      tipo_pagamento          = ?,
      forma_pagamento_detalhe = ?,
      status_pagamento        = ?,
      precisa_troco           = ?,
      troco_para              = ?
    WHERE id = ?
  `;

  db.query(
    sql,
    [
      tipo_pagamento,
      forma_pagamento_detalhe,
      status_pagamento,
      precisa_troco ? 1 : 0,
      troco_para || null,
      id
    ],
    (erro) => {
      if (erro) {
        console.log("ERRO AO ATUALIZAR PAGAMENTO:", erro);
        return res.status(500).json({ erro: "Erro ao atualizar forma de pagamento" });
      }

      res.json({ sucesso: true });
    }
  );
});

// CLIENTE CONCLUIR PEDIDO
router.put("/cliente/pedido/:id/concluir", (req, res) => {
  const { id } = req.params;

  const sql = `
    UPDATE pedidos
    SET status = 'concluido'
    WHERE id = ?
  `;

  db.query(sql, [id], (erro) => {
    if (erro) {
      console.log("ERRO AO CONCLUIR PEDIDO:", erro);
      return res.status(500).json({ erro: "Erro ao concluir pedido" });
    }

    res.json({ sucesso: true });
  });
});
// CONTADOR DE PEDIDOS ATIVOS DO CLIENTE
router.get("/cliente/pedidos/contador/:usuario_id", (req, res) => {
  const { usuario_id } = req.params;

  const sql = `
    SELECT COUNT(*) AS total
    FROM pedidos
    WHERE usuario_id = ?
      AND status != 'concluido'
      AND (tipo_pagamento != 'online' OR status_pagamento = 'approved')
  `;

  db.query(sql, [usuario_id], (erro, resultado) => {
    if (erro) {
      console.log("ERRO AO CONTAR PEDIDOS:", erro);
      return res.status(500).json({ erro: "Erro ao contar pedidos" });
    }

    res.json({ total: resultado[0].total || 0 });
  });
});

// BUSCAR ITEM PARA EDITAR
router.get("/carrinho/item/:id", (req, res) => {
  const { id } = req.params;

  const sqlItem = `
    SELECT *
    FROM carrinho_itens
    WHERE id = ?
  `;

  db.query(sqlItem, [id], (err, result) => {
    if (err) {
      console.log("ERRO AO BUSCAR ITEM:", err);
      return res.status(500).json({ erro: "Erro ao buscar item" });
    }

    if (!result.length) {
      return res.status(404).json({ erro: "Item não encontrado" });
    }

    const item = result[0];

    const sqlAdicionais = `
      SELECT adicional_id, quantidade
      FROM carrinho_item_adicionais
      WHERE carrinho_item_id = ?
    `;

    db.query(sqlAdicionais, [id], (err2, adicionais) => {
      if (err2) {
        console.log("ERRO AO BUSCAR ADICIONAIS:", err2);
        return res.status(500).json({ erro: "Erro ao buscar adicionais" });
      }

      item.adicionais = adicionais || [];
      res.json(item);
    });
  });
});

// EDITAR ITEM
router.put("/carrinho/item/:id/editar", async (req, res) => {
  const { id } = req.params;
  const { observacao, adicionais } = req.body;

  const conn = db.promise();

  try {
    await conn.query(
      "UPDATE carrinho_itens SET observacao = ? WHERE id = ?",
      [observacao || null, id]
    );

    await conn.query(
      "DELETE FROM carrinho_item_adicionais WHERE carrinho_item_id = ?",
      [id]
    );

    if (adicionais && adicionais.length > 0) {
      for (const adicional of adicionais) {
        await conn.query(
          `
          INSERT INTO carrinho_item_adicionais
          (carrinho_item_id, adicional_id, quantidade)
          VALUES (?, ?, ?)
          `,
          [id, adicional.adicional_id, adicional.quantidade || 1]
        );
      }
    }

    res.json({ sucesso: true });
  } catch (erro) {
    console.log("ERRO AO EDITAR ITEM:", erro);
    res.status(500).json({ erro: "Erro ao editar item" });
  }
});

// ALTERAR QUANTIDADE
router.put("/carrinho/item/:id/quantidade", (req, res) => {
  const { id } = req.params;
  const { quantidade } = req.body;

  const sql = `
    UPDATE carrinho_itens
    SET quantidade = ?
    WHERE id = ?
  `;

  db.query(sql, [quantidade, id], (err) => {
    if (err) {
      console.log("ERRO AO ALTERAR QUANTIDADE:", err);
      return res.status(500).json({ erro: "Erro ao alterar quantidade" });
    }

    res.json({ sucesso: true });
  });
});

// REMOVER ITEM
router.delete("/carrinho/item/:id", (req, res) => {
  const { id } = req.params;

  db.query("DELETE FROM carrinho_itens WHERE id = ?", [id], (err) => {
    if (err) {
      console.log("ERRO AO REMOVER ITEM:", err);
      return res.status(500).json({ erro: "Erro ao remover item" });
    }

    res.json({ sucesso: true });
  });
});

module.exports = router;