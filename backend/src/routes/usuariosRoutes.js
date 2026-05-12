const express = require("express");
const router = express.Router();
const db = require("../../models/db");

// EDITAR PERFIL DO USUÁRIO
router.put("/usuarios/:id", async (req, res) => {
  const { id } = req.params;
  const { nome, telefone } = req.body;

  if (!nome || !telefone) {
    return res.status(400).json({
      erro: "Nome e telefone são obrigatórios"
    });
  }

  if (nome.trim().length < 3) {
    return res.status(400).json({
      erro: "Nome inválido"
    });
  }

  const telefoneNumeros = telefone.replace(/\D/g, "");

  if (
    telefoneNumeros.length < 10 ||
    telefoneNumeros.length > 11 ||
    /^(\d)\1+$/.test(telefoneNumeros)
  ) {
    return res.status(400).json({
      erro: "Telefone inválido"
    });
  }

  try {
    const sql = `
      UPDATE usuarios
      SET nome = ?, telefone = ?
      WHERE id = ?
    `;

    const [resultado] = await db.query(sql, [
      nome.trim(),
      telefone.trim(),
      id
    ]);

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        erro: "Usuário não encontrado"
      });
    }

    return res.json({
      mensagem: "Perfil atualizado com sucesso",
      usuario: {
        id: Number(id),
        nome: nome.trim(),
        telefone: telefone.trim()
      }
    });

  } catch (erro) {
    console.error("Erro ao atualizar perfil:", erro);

    return res.status(500).json({
      erro: "Erro interno ao atualizar perfil"
    });
  }
});

module.exports = router;