const express = require("express");
const router = express.Router();
const db = require("../../models/db");

// BUSCAR CONFIGURAÇÃO
router.get("/area-entrega/config", (req, res) => {
  db.query("SELECT * FROM configuracoes_entrega LIMIT 1", (erro, resultado) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao buscar configuração" });
    }

    res.json(resultado[0]);
  });
});

// ALTERAR CONFIGURAÇÃO
router.put("/area-entrega/config", (req, res) => {
  const {
    somente_retirada,
    tempo_retirada,
    tempo_entrega
  } = req.body;

  const sql = `
    UPDATE configuracoes_entrega
    SET 
      somente_retirada = ?,
      tempo_retirada = ?,
      tempo_entrega = ?
    WHERE id = 1
  `;

  db.query(
    sql,
    [
      somente_retirada ? 1 : 0,
      tempo_retirada || "20 a 30 minutos",
      tempo_entrega || "40 a 60 minutos"
    ],
    (erro) => {
      if (erro) {
        console.log(erro);
        return res.status(500).json({ erro: "Erro ao atualizar configuração" });
      }

      res.json({ sucesso: true });
    }
  );
});

// LISTAR BAIRROS
router.get("/area-entrega/bairros", (req, res) => {
  db.query("SELECT * FROM taxas_bairro ORDER BY bairro ASC", (erro, bairros) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao buscar bairros" });
    }

    res.json(bairros);
  });
});

// ADICIONAR BAIRRO
router.post("/area-entrega/bairros", (req, res) => {
  const { bairro, valor } = req.body;

  if (!bairro || !valor) {
    return res.status(400).json({ erro: "Preencha bairro e valor" });
  }

  db.query(
    "INSERT INTO taxas_bairro (bairro, valor) VALUES (?, ?)",
    [bairro.trim(), valor],
    (erro) => {
      if (erro) {
        console.log(erro);
        return res.status(500).json({ erro: "Erro ao salvar bairro" });
      }

      res.json({ sucesso: true });
    }
  );
});

// EXCLUIR BAIRRO
router.delete("/area-entrega/bairros/:id", (req, res) => {
  db.query("DELETE FROM taxas_bairro WHERE id = ?", [req.params.id], (erro) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao excluir bairro" });
    }

    res.json({ sucesso: true });
  });
});

// CALCULAR ENTREGA POR BAIRRO
router.post("/area-entrega/calcular", (req, res) => {
  const { bairro } = req.body;

  if (!bairro) {
    return res.status(400).json({ erro: "Bairro não informado." });
  }

  const sql = `
    SELECT valor
    FROM taxas_bairro
    WHERE LOWER(TRIM(bairro)) = LOWER(TRIM(?))
    AND ativo = 1
    LIMIT 1
  `;

  db.query(sql, [bairro], (erro, resultado) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao calcular entrega" });
    }

    if (!resultado.length) {
      return res.status(400).json({
        erro: "Não entregamos nesse bairro."
      });
    }

    res.json({
      taxa_entrega: Number(resultado[0].valor)
    });
  });
});

module.exports = router;