const express = require("express");
const router = express.Router();

const bcrypt = require("bcrypt");
const db = require("../../models/db");

router.post("/admin/login", (req, res) => {

  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).json({
      erro: "Preencha todos os campos"
    });
  }

  const sql = "SELECT * FROM admins WHERE email = ?";

  db.query(sql, [email], async (err, result) => {

    if (err) {
      console.log(err);

      return res.status(500).json({
        erro: "Erro interno"
      });
    }

    if (result.length === 0) {
      return res.status(400).json({
        erro: "Admin não encontrado"
      });
    }

    const admin = result[0];

    const senhaValida = await bcrypt.compare(
      senha,
      admin.senha
    );

    if (!senhaValida) {
      return res.status(400).json({
        erro: "Senha incorreta"
      });
    }

    req.session.adminLogado = true;

    res.json({
      sucesso: true
    });

  });

});

module.exports = router;