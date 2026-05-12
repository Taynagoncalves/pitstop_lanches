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

// LISTAR GRUPOS
router.get("/grupos-adicionais", (req, res) => {
  const sql = `
    SELECT *
    FROM grupos_adicionais
    ORDER BY ordem ASC, id ASC
  `;

  db.query(sql, (erro, resultado) => {
    if (erro) {
      console.log("ERRO AO BUSCAR GRUPOS:", erro);
      return res.status(500).json({
        erro: "Erro ao buscar grupos",
        detalhe: erro.message
      });
    }

    res.json(resultado);
  });
});

// CRIAR GRUPO
router.post("/grupos-adicionais", (req, res) => {
  const { nome } = req.body;

  if (!nome || !nome.trim()) {
    return res.status(400).json({
      erro: "Nome do grupo é obrigatório"
    });
  }

  const sql = `
    INSERT INTO grupos_adicionais
    (nome, ativo, ordem)
    SELECT ?, 1, COALESCE(MAX(ordem), 0) + 1
    FROM grupos_adicionais
  `;

  db.query(sql, [nome.trim()], (erro, resultado) => {
    if (erro) {
      console.log("ERRO AO CRIAR GRUPO:", erro);
      return res.status(500).json({
        erro: "Erro ao criar grupo",
        detalhe: erro.message
      });
    }

    res.status(201).json({
      mensagem: "Grupo criado com sucesso",
      id: resultado.insertId
    });
  });
});

// REORDENAR GRUPOS
router.put("/grupos-adicionais/reordenar", async (req, res) => {
  const { ids } = req.body;

  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({
      erro: "Lista de grupos inválida"
    });
  }

  try {
    for (let i = 0; i < ids.length; i++) {
      await query(
        "UPDATE grupos_adicionais SET ordem = ? WHERE id = ?",
        [i + 1, ids[i]]
      );
    }

    res.json({
      mensagem: "Ordem dos grupos atualizada com sucesso"
    });

  } catch (erro) {
    console.log("ERRO AO REORDENAR GRUPOS:", erro);

    res.status(500).json({
      erro: "Erro ao reordenar grupos",
      detalhe: erro.message
    });
  }
});

// LISTAR ADICIONAIS
router.get("/adicionais", (req, res) => {
  const sql = `
    SELECT a.*, g.nome AS grupo_nome
    FROM adicionais a
    INNER JOIN grupos_adicionais g ON a.grupo_id = g.id
    ORDER BY g.ordem ASC, g.id ASC, a.ordem ASC, a.id ASC
  `;

  db.query(sql, (erro, resultado) => {
    if (erro) {
      console.log("ERRO AO BUSCAR ADICIONAIS:", erro);
      return res.status(500).json({
        erro: "Erro ao buscar adicionais",
        detalhe: erro.message
      });
    }

    res.json(resultado);
  });
});

// CRIAR ADICIONAL
router.post("/adicionais", (req, res) => {
  const { nome, valor, grupo_id } = req.body;

  if (!nome || !valor || !grupo_id) {
    return res.status(400).json({
      erro: "Preencha todos os campos"
    });
  }

  const sql = `
    INSERT INTO adicionais
    (nome, valor, grupo_id, ativo, ordem)
    SELECT ?, ?, ?, 1, COALESCE(MAX(ordem), 0) + 1
    FROM adicionais
    WHERE grupo_id = ?
  `;

  db.query(
    sql,
    [nome.trim(), valor, grupo_id, grupo_id],
    (erro, resultado) => {
      if (erro) {
        console.log("ERRO AO CRIAR ADICIONAL:", erro);
        return res.status(500).json({
          erro: "Erro ao criar adicional",
          detalhe: erro.message
        });
      }

      res.status(201).json({
        mensagem: "Adicional criado com sucesso",
        id: resultado.insertId
      });
    }
  );
});

// REORDENAR ADICIONAIS
router.put("/adicionais/reordenar", async (req, res) => {
  const { grupo_id, ids } = req.body;

  if (!grupo_id) {
    return res.status(400).json({
      erro: "Grupo não informado"
    });
  }

  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({
      erro: "Lista de adicionais inválida"
    });
  }

  try {
    for (let i = 0; i < ids.length; i++) {
      await query(
        "UPDATE adicionais SET ordem = ? WHERE id = ? AND grupo_id = ?",
        [i + 1, ids[i], grupo_id]
      );
    }

    res.json({
      mensagem: "Ordem dos adicionais atualizada com sucesso"
    });

  } catch (erro) {
    console.log("ERRO AO REORDENAR ADICIONAIS:", erro);

    res.status(500).json({
      erro: "Erro ao reordenar adicionais",
      detalhe: erro.message
    });
  }
});

// EDITAR GRUPO
router.put("/grupos-adicionais/:id", (req, res) => {
  const { id } = req.params;
  const { nome } = req.body;

  if (!nome || !nome.trim()) {
    return res.status(400).json({
      erro: "Nome do grupo é obrigatório"
    });
  }

  const sql = "UPDATE grupos_adicionais SET nome = ? WHERE id = ?";

  db.query(sql, [nome.trim(), id], (erro) => {
    if (erro) {
      console.log("ERRO AO EDITAR GRUPO:", erro);
      return res.status(500).json({
        erro: "Erro ao editar grupo",
        detalhe: erro.message
      });
    }

    res.json({
      mensagem: "Grupo editado com sucesso"
    });
  });
});

// ATIVAR / DESATIVAR GRUPO
router.put("/grupos-adicionais/:id/status", (req, res) => {
  const { id } = req.params;
  const { ativo } = req.body;

  const sql = "UPDATE grupos_adicionais SET ativo = ? WHERE id = ?";

  db.query(sql, [ativo, id], (erro) => {
    if (erro) {
      console.log("ERRO AO ALTERAR STATUS DO GRUPO:", erro);
      return res.status(500).json({
        erro: "Erro ao alterar status do grupo",
        detalhe: erro.message
      });
    }

    res.json({
      mensagem: "Status do grupo alterado"
    });
  });
});

// EXCLUIR GRUPO
router.delete("/grupos-adicionais/:id", (req, res) => {
  const { id } = req.params;

  const sql = "DELETE FROM grupos_adicionais WHERE id = ?";

  db.query(sql, [id], (erro) => {
    if (erro) {
      console.log("ERRO AO EXCLUIR GRUPO:", erro);
      return res.status(500).json({
        erro: "Erro ao excluir grupo",
        detalhe: erro.message
      });
    }

    res.json({
      mensagem: "Grupo excluído com sucesso"
    });
  });
});

// EDITAR ADICIONAL
router.put("/adicionais/:id", (req, res) => {
  const { id } = req.params;
  const { nome, valor, grupo_id } = req.body;

  if (!nome || !valor || !grupo_id) {
    return res.status(400).json({
      erro: "Preencha todos os campos"
    });
  }

  const sql = `
    UPDATE adicionais
    SET nome = ?, valor = ?, grupo_id = ?
    WHERE id = ?
  `;

  db.query(sql, [nome.trim(), valor, grupo_id, id], (erro) => {
    if (erro) {
      console.log("ERRO AO EDITAR ADICIONAL:", erro);
      return res.status(500).json({
        erro: "Erro ao editar adicional",
        detalhe: erro.message
      });
    }

    res.json({
      mensagem: "Adicional editado com sucesso"
    });
  });
});

// ATIVAR / DESATIVAR ADICIONAL
router.put("/adicionais/:id/status", (req, res) => {
  const { id } = req.params;
  const { ativo } = req.body;

  const sql = "UPDATE adicionais SET ativo = ? WHERE id = ?";

  db.query(sql, [ativo, id], (erro) => {
    if (erro) {
      console.log("ERRO AO ALTERAR STATUS DO ADICIONAL:", erro);
      return res.status(500).json({
        erro: "Erro ao alterar status do adicional",
        detalhe: erro.message
      });
    }

    res.json({
      mensagem: "Status do adicional alterado"
    });
  });
});

// EXCLUIR ADICIONAL
router.delete("/adicionais/:id", (req, res) => {
  const { id } = req.params;

  const sql = "DELETE FROM adicionais WHERE id = ?";

  db.query(sql, [id], (erro) => {
    if (erro) {
      console.log("ERRO AO EXCLUIR ADICIONAL:", erro);
      return res.status(500).json({
        erro: "Erro ao excluir adicional",
        detalhe: erro.message
      });
    }

    res.json({
      mensagem: "Adicional excluído com sucesso"
    });
  });
});

module.exports = router;