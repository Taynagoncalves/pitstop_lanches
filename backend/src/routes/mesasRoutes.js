const express = require("express");
const router = express.Router();
const db = require("../../models/db");

// LISTAR MESAS
router.get("/mesas", (req, res) => {
  const sql = `
    SELECT *
    FROM mesas
    ORDER BY numero ASC
  `;

  db.query(sql, (erro, mesas) => {
    if (erro) {
      console.error("ERRO AO LISTAR MESAS:", erro);
      return res.status(500).json({ erro: "Erro ao buscar mesas" });
    }

    res.json(mesas);
  });
});

// CADASTRAR MESA
router.post("/mesas", (req, res) => {
  const { numero, nome } = req.body;

  if (!numero) {
    return res.status(400).json({ erro: "Informe o número da mesa." });
  }

  const sqlVerificar = `
    SELECT id
    FROM mesas
    WHERE numero = ?
    LIMIT 1
  `;

  db.query(sqlVerificar, [numero], (erro, resultado) => {
    if (erro) {
      console.error("ERRO AO VERIFICAR MESA:", erro);
      return res.status(500).json({ erro: "Erro ao verificar mesa" });
    }

    if (resultado.length > 0) {
      return res.status(400).json({ erro: "Já existe uma mesa com esse número." });
    }

    const sql = `
      INSERT INTO mesas (numero, nome)
      VALUES (?, ?)
    `;

    db.query(sql, [numero, nome || `Mesa ${numero}`], (erro) => {
      if (erro) {
        console.error("ERRO AO CADASTRAR MESA:", erro);
        return res.status(500).json({ erro: "Erro ao cadastrar mesa" });
      }

      res.json({ sucesso: true });
    });
  });
});

// EDITAR MESA
router.put("/mesas/:id", (req, res) => {
  const { id } = req.params;
  const { numero, nome } = req.body;

  if (!numero) {
    return res.status(400).json({ erro: "Informe o número da mesa." });
  }

  const sql = `
    UPDATE mesas
    SET numero = ?, nome = ?
    WHERE id = ?
  `;

  db.query(sql, [numero, nome || `Mesa ${numero}`, id], (erro) => {
    if (erro) {
      console.error("ERRO AO EDITAR MESA:", erro);
      return res.status(500).json({ erro: "Erro ao editar mesa" });
    }

    res.json({ sucesso: true });
  });
});

// ATIVAR / DESATIVAR MESA
router.put("/mesas/:id/status", (req, res) => {
  const { id } = req.params;
  const { ativo } = req.body;

  const sql = `
    UPDATE mesas
    SET ativo = ?
    WHERE id = ?
  `;

  db.query(sql, [ativo ? 1 : 0, id], (erro) => {
    if (erro) {
      console.error("ERRO AO ALTERAR STATUS DA MESA:", erro);
      return res.status(500).json({ erro: "Erro ao alterar status da mesa" });
    }

    res.json({ sucesso: true });
  });
});

// EXCLUIR MESA
router.delete("/mesas/:id", (req, res) => {
  const { id } = req.params;

  const sql = `
    DELETE FROM mesas
    WHERE id = ?
  `;

  db.query(sql, [id], (erro) => {
    if (erro) {
      console.error("ERRO AO EXCLUIR MESA:", erro);
      return res.status(500).json({ erro: "Erro ao excluir mesa" });
    }

    res.json({ sucesso: true });
  });
});

module.exports = router;