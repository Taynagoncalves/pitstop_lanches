const express = require("express");
const router = express.Router();
const db = require("../../models/db");

function query(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (erro, resultado) => {
      if (erro) reject(erro);
      else resolve(resultado);
    });
  });
}

// LISTAR CATEGORIAS - ADMIN
router.get("/categorias", (req, res) => {
  const sql = `
    SELECT c.*, g.nome AS grupo_nome
    FROM categorias c
    LEFT JOIN grupos_adicionais g ON c.grupo_adicional_id = g.id
    ORDER BY c.ordem ASC, c.id ASC
  `;

  db.query(sql, (erro, resultado) => {
    if (erro) {
      console.log("ERRO AO BUSCAR CATEGORIAS:", erro);
      return res.status(500).json({
        erro: "Erro ao buscar categorias",
        detalhe: erro.message
      });
    }

    res.json(resultado);
  });
});

// LISTAR CATEGORIAS ATIVAS - CLIENTE
router.get("/categorias/ativas", (req, res) => {
  const sql = `
    SELECT c.*, g.nome AS grupo_nome
    FROM categorias c
    LEFT JOIN grupos_adicionais g ON c.grupo_adicional_id = g.id
    WHERE c.ativo = 1
    ORDER BY c.ordem ASC, c.id ASC
  `;

  db.query(sql, (erro, resultado) => {
    if (erro) {
      console.log("ERRO AO BUSCAR CATEGORIAS ATIVAS:", erro);
      return res.status(500).json({
        erro: "Erro ao buscar categorias ativas",
        detalhe: erro.message
      });
    }

    res.json(resultado);
  });
});

// CRIAR CATEGORIA
router.post("/categorias", (req, res) => {
  const { nome, contem_adicionais, grupo_adicional_id } = req.body;

  if (!nome || !nome.trim()) {
    return res.status(400).json({
      erro: "Nome é obrigatório"
    });
  }

  const sql = `
    INSERT INTO categorias
    (nome, contem_adicionais, grupo_adicional_id, ativo, ordem)
    SELECT ?, ?, ?, 1, COALESCE(MAX(ordem), 0) + 1
    FROM categorias
  `;

  db.query(
    sql,
    [
      nome.trim(),
      contem_adicionais || 0,
      grupo_adicional_id || null
    ],
    (erro, resultado) => {
      if (erro) {
        console.log("ERRO AO CRIAR CATEGORIA:", erro);
        return res.status(500).json({
          erro: "Erro ao criar categoria",
          detalhe: erro.message
        });
      }

      res.status(201).json({
        mensagem: "Categoria criada com sucesso",
        id: resultado.insertId
      });
    }
  );
});

// REORDENAR CATEGORIAS
router.put("/categorias/reordenar", async (req, res) => {
  const { ids } = req.body;

  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({
      erro: "Lista de categorias inválida"
    });
  }

  try {
    for (let i = 0; i < ids.length; i++) {
      await query(
        "UPDATE categorias SET ordem = ? WHERE id = ?",
        [i + 1, ids[i]]
      );
    }

    res.json({
      mensagem: "Ordem das categorias atualizada com sucesso"
    });

  } catch (erro) {
    console.log("ERRO AO REORDENAR CATEGORIAS:", erro);

    res.status(500).json({
      erro: "Erro ao reordenar categorias",
      detalhe: erro.message
    });
  }
});

// EDITAR CATEGORIA
router.put("/categorias/:id", (req, res) => {
  const { id } = req.params;
  const { nome, contem_adicionais, grupo_adicional_id } = req.body;

  if (!nome || !nome.trim()) {
    return res.status(400).json({
      erro: "Nome é obrigatório"
    });
  }

  const sql = `
    UPDATE categorias
    SET nome = ?, contem_adicionais = ?, grupo_adicional_id = ?
    WHERE id = ?
  `;

  db.query(
    sql,
    [
      nome.trim(),
      contem_adicionais || 0,
      grupo_adicional_id || null,
      id
    ],
    (erro) => {
      if (erro) {
        console.log("ERRO AO EDITAR CATEGORIA:", erro);
        return res.status(500).json({
          erro: "Erro ao editar categoria",
          detalhe: erro.message
        });
      }

      res.json({
        mensagem: "Categoria editada com sucesso"
      });
    }
  );
});

// ATIVAR / DESATIVAR CATEGORIA
router.put("/categorias/:id/status", (req, res) => {
  const { id } = req.params;
  const { ativo } = req.body;

  const sql = "UPDATE categorias SET ativo = ? WHERE id = ?";

  db.query(sql, [ativo, id], (erro) => {
    if (erro) {
      console.log("ERRO AO ALTERAR STATUS:", erro);
      return res.status(500).json({
        erro: "Erro ao alterar status",
        detalhe: erro.message
      });
    }

    res.json({
      mensagem: "Status alterado com sucesso"
    });
  });
});

// EXCLUIR CATEGORIA
router.delete("/categorias/:id", (req, res) => {
  const { id } = req.params;

  const sql = "DELETE FROM categorias WHERE id = ?";

  db.query(sql, [id], (erro) => {
    if (erro) {
      console.log("ERRO AO EXCLUIR CATEGORIA:", erro);
      return res.status(500).json({
        erro: "Erro ao excluir categoria",
        detalhe: erro.message
      });
    }

    res.json({
      mensagem: "Categoria excluída com sucesso"
    });
  });
});

module.exports = router;