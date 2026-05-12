const express = require("express");
const router = express.Router();
const db = require("../../models/db");

// EDITAR PERFIL DO USUÁRIO
router.put("/usuarios/:id", (req, res) => {
  const { id } = req.params;
  const { nome, telefone } = req.body;

  if (!id) {
    return res.status(400).json({
      erro: "ID do usuário não informado"
    });
  }

  if (!nome || !telefone) {
    return res.status(400).json({
      erro: "Nome e telefone são obrigatórios"
    });
  }

  const nomeLimpo = nome.trim();
  const telefoneLimpo = telefone.trim();
  const telefoneNumeros = telefoneLimpo.replace(/\D/g, "");

  if (nomeLimpo.length < 3) {
    return res.status(400).json({
      erro: "Nome inválido"
    });
  }

  if (
    telefoneNumeros.length < 10 ||
    telefoneNumeros.length > 11 ||
    /^(\d)\1+$/.test(telefoneNumeros)
  ) {
    return res.status(400).json({
      erro: "Telefone inválido"
    });
  }

  const sql = `
    UPDATE usuarios
    SET nome = ?, telefone = ?
    WHERE id = ?
  `;

  db.query(sql, [nomeLimpo, telefoneLimpo, id], (erro, resultado) => {
    if (erro) {
      console.error("Erro ao atualizar perfil:", erro);

      return res.status(500).json({
        erro: "Erro interno ao atualizar perfil",
        detalhe: erro.message
      });
    }

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        erro: "Usuário não encontrado"
      });
    }

    return res.json({
      mensagem: "Perfil atualizado com sucesso",
      usuario: {
        id: Number(id),
        nome: nomeLimpo,
        telefone: telefoneLimpo
      }
    });
  });
});

module.exports = router;