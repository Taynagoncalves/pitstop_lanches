const express = require("express");
const router = express.Router();
const db = require("../../models/db");

// BUSCAR STATUS DA LOJA
router.get("/configuracoes/loja", (req, res) => {
  const sql = "SELECT loja_aberta FROM configuracoes_loja WHERE id = 1";

  db.query(sql, (erro, resultado) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao buscar status da loja" });
    }

    res.json(resultado[0]);
  });
});

// ALTERAR STATUS DA LOJA
router.put("/configuracoes/loja", (req, res) => {
  const { loja_aberta } = req.body;

  const sql = "UPDATE configuracoes_loja SET loja_aberta = ? WHERE id = 1";

  db.query(sql, [loja_aberta], (erro) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao alterar status da loja" });
    }

    res.json({ mensagem: "Status atualizado com sucesso" });
  });
});

module.exports = router;