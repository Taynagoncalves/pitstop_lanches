const express = require("express");
const router = express.Router();
const db = require("../../models/db");

// LISTAR GRUPOS
router.get("/grupos-adicionais", (req, res) => {
  const sql = "SELECT * FROM grupos_adicionais ORDER BY id DESC";

  db.query(sql, (erro, resultado) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao buscar grupos" });
    }

    res.json(resultado);
  });
});

// CRIAR GRUPO
router.post("/grupos-adicionais", (req, res) => {
  const { nome } = req.body;

  if (!nome) {
    return res.status(400).json({ erro: "Nome do grupo é obrigatório" });
  }

  const sql = "INSERT INTO grupos_adicionais (nome) VALUES (?)";

  db.query(sql, [nome], (erro, resultado) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao criar grupo" });
    }

    res.status(201).json({
      mensagem: "Grupo criado com sucesso",
      id: resultado.insertId
    });
  });
});

// LISTAR ADICIONAIS
router.get("/adicionais", (req, res) => {
  const sql = `
    SELECT a.*, g.nome AS grupo_nome
    FROM adicionais a
    INNER JOIN grupos_adicionais g ON a.grupo_id = g.id
    ORDER BY a.id DESC
  `;

  db.query(sql, (erro, resultado) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao buscar adicionais" });
    }

    res.json(resultado);
  });
});

// CRIAR ADICIONAL
router.post("/adicionais", (req, res) => {
  const { nome, valor, grupo_id } = req.body;

  if (!nome || !valor || !grupo_id) {
    return res.status(400).json({ erro: "Preencha todos os campos" });
  }

  const sql = `
    INSERT INTO adicionais 
    (nome, valor, grupo_id)
    VALUES (?, ?, ?)
  `;

  db.query(sql, [nome, valor, grupo_id], (erro, resultado) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao criar adicional" });
    }

    res.status(201).json({
      mensagem: "Adicional criado com sucesso",
      id: resultado.insertId
    });
  });
});
// EDITAR GRUPO
router.put("/grupos-adicionais/:id", (req, res) => {
  const { id } = req.params;
  const { nome } = req.body;

  if (!nome) {
    return res.status(400).json({ erro: "Nome do grupo é obrigatório" });
  }

  const sql = "UPDATE grupos_adicionais SET nome = ? WHERE id = ?";

  db.query(sql, [nome, id], (erro) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao editar grupo" });
    }

    res.json({ mensagem: "Grupo editado com sucesso" });
  });
});

// ATIVAR / DESATIVAR GRUPO
router.put("/grupos-adicionais/:id/status", (req, res) => {
  const { id } = req.params;
  const { ativo } = req.body;

  const sql = "UPDATE grupos_adicionais SET ativo = ? WHERE id = ?";

  db.query(sql, [ativo, id], (erro) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao alterar status do grupo" });
    }

    res.json({ mensagem: "Status do grupo alterado" });
  });
});

// EXCLUIR GRUPO
router.delete("/grupos-adicionais/:id", (req, res) => {
  const { id } = req.params;

  const sql = "DELETE FROM grupos_adicionais WHERE id = ?";

  db.query(sql, [id], (erro) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao excluir grupo" });
    }

    res.json({ mensagem: "Grupo excluído com sucesso" });
  });
});

// EDITAR ADICIONAL
router.put("/adicionais/:id", (req, res) => {
  const { id } = req.params;
  const { nome, valor, grupo_id } = req.body;

  if (!nome || !valor || !grupo_id) {
    return res.status(400).json({ erro: "Preencha todos os campos" });
  }

  const sql = `
    UPDATE adicionais 
    SET nome = ?, valor = ?, grupo_id = ?
    WHERE id = ?
  `;

  db.query(sql, [nome, valor, grupo_id, id], (erro) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao editar adicional" });
    }

    res.json({ mensagem: "Adicional editado com sucesso" });
  });
});

// ATIVAR / DESATIVAR ADICIONAL
router.put("/adicionais/:id/status", (req, res) => {
  const { id } = req.params;
  const { ativo } = req.body;

  const sql = "UPDATE adicionais SET ativo = ? WHERE id = ?";

  db.query(sql, [ativo, id], (erro) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao alterar status do adicional" });
    }

    res.json({ mensagem: "Status do adicional alterado" });
  });
});

// EXCLUIR ADICIONAL
router.delete("/adicionais/:id", (req, res) => {
  const { id } = req.params;

  const sql = "DELETE FROM adicionais WHERE id = ?";

  db.query(sql, [id], (erro) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao excluir adicional" });
    }

    res.json({ mensagem: "Adicional excluído com sucesso" });
  });
});


module.exports = router;