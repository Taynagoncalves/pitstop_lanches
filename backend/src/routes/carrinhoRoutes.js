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
      ), 0) AS total_adicionais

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
// ALTERAR QUANTIDADE
router.put("/carrinho/item/:id", (req, res) => {
  const { id } = req.params;
  const { quantidade } = req.body;

  const sql = `UPDATE carrinho_itens SET quantidade = ? WHERE id = ?`;

  db.query(sql, [quantidade, id], (err) => {
    if (err) {
      console.log(err);
      return res.status(500).json({ erro: "Erro ao atualizar quantidade" });
    }

    res.json({ sucesso: true });
  });
});

// REMOVER ITEM
router.delete("/carrinho/item/:id", (req, res) => {
  const { id } = req.params;

  const sql = `DELETE FROM carrinho_itens WHERE id = ?`;

  db.query(sql, [id], (err) => {
    if (err) {
      console.log(err);
      return res.status(500).json({ erro: "Erro ao remover item" });
    }

    res.json({ sucesso: true });
  });
});

module.exports = router;