const express = require("express");
const router = express.Router();
const db = require("../../models/db");

// LISTAR CATEGORIAS
router.get("/categorias", (req, res) => {
  const sql = `
    SELECT c.*, g.nome AS grupo_nome
    FROM categorias c
    LEFT JOIN grupos_adicionais g ON c.grupo_adicional_id = g.id
    ORDER BY c.id DESC
  `;

  db.query(sql, (erro, resultado) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao buscar categorias" });
    }

    res.json(resultado);
  });
});
//cliente
router.get("/categorias/ativas", (req, res) => {
  const sql = `
    SELECT c.*, g.nome AS grupo_nome
    FROM categorias c
    LEFT JOIN grupos_adicionais g ON c.grupo_adicional_id = g.id
    WHERE c.ativo = 1
    ORDER BY c.id DESC
  `;

  db.query(sql, (erro, resultado) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao buscar categorias ativas" });
    }

    res.json(resultado);
  });
});
// CRIAR CATEGORIA
router.post("/categorias", (req, res) => {
  const { nome, contem_adicionais, grupo_adicional_id } = req.body;

  if (!nome) {
    return res.status(400).json({ erro: "Nome é obrigatório" });
  }

  const sql = `
    INSERT INTO categorias 
    (nome, contem_adicionais, grupo_adicional_id, ativo)
    VALUES (?, ?, ?, 1)
  `;

  db.query(
    sql,
    [nome, contem_adicionais || 0, grupo_adicional_id || null],
    (erro, resultado) => {
      if (erro) {
        console.log(erro);
        return res.status(500).json({ erro: "Erro ao criar categoria" });
      }

      res.status(201).json({
        mensagem: "Categoria criada com sucesso",
        id: resultado.insertId
      });
    }
  );
});

// EDITAR CATEGORIA
router.put("/categorias/:id", (req, res) => {
  const { id } = req.params;
  const { nome, contem_adicionais, grupo_adicional_id } = req.body;

  if (!nome) {
    return res.status(400).json({ erro: "Nome é obrigatório" });
  }

  const sql = `
    UPDATE categorias 
    SET nome = ?, contem_adicionais = ?, grupo_adicional_id = ?
    WHERE id = ?
  `;

  db.query(
    sql,
    [nome, contem_adicionais || 0, grupo_adicional_id || null, id],
    (erro) => {
      if (erro) {
        console.log(erro);
        return res.status(500).json({ erro: "Erro ao editar categoria" });
      }

      res.json({ mensagem: "Categoria editada com sucesso" });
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
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao alterar status" });
    }

    res.json({ mensagem: "Status alterado com sucesso" });
  });
});

// EXCLUIR CATEGORIA
router.delete("/categorias/:id", (req, res) => {
  const { id } = req.params;

  const sql = "DELETE FROM categorias WHERE id = ?";

  db.query(sql, [id], (erro) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao excluir categoria" });
    }

    res.json({ mensagem: "Categoria excluída com sucesso" });
  });
});

module.exports = router;