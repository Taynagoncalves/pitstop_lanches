const express = require("express");
const router = express.Router();
const db = require("../../models/db");

function calcularDistanciaKm(lat1, lon1, lat2, lon2) {
  const R = 6371;

  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;

  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

async function geocodificarEndereco(endereco) {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=br&q=${encodeURIComponent(endereco)}`;

  const resposta = await fetch(url, {
    headers: {
      "User-Agent": "AvenidaoContainer/1.0 avenidaocontainer@gmail.com",
      "Accept": "application/json"
    }
  });

  const texto = await resposta.text();

  if (!resposta.ok) {
    console.log("ERRO MAPA:", texto);
    throw new Error("Serviço de mapa indisponível no momento.");
  }

  let dados;

  try {
    dados = JSON.parse(texto);
  } catch {
    console.log("RESPOSTA NÃO JSON DO MAPA:", texto);
    throw new Error("Não foi possível calcular a entrega agora.");
  }

  if (!dados.length) return null;

  return {
    lat: Number(dados[0].lat),
    lon: Number(dados[0].lon)
  };
}

async function calcularTaxaEntrega({ rua, numero, bairro }) {
  const enderecoLoja = "Avenida Papagaios, 2191, Floresta, Cascavel, Paraná, Brasil";

  const tentativasCliente = [
    `${rua}, ${numero}, ${bairro}, Cascavel, Paraná, Brasil`,
    `${rua}, ${bairro}, Cascavel, Paraná, Brasil`,
    `${bairro}, Cascavel, Paraná, Brasil`
  ];

  const loja = await geocodificarEndereco(enderecoLoja);

  if (!loja) {
    throw new Error("Não foi possível localizar o endereço da loja");
  }

  let cliente = null;

  for (const endereco of tentativasCliente) {
    cliente = await geocodificarEndereco(endereco);

    if (cliente) break;
  }

  if (!cliente) {
    throw new Error("Não foi possível localizar o endereço do cliente");
  }

  const distancia = calcularDistanciaKm(
    loja.lat,
    loja.lon,
    cliente.lat,
    cliente.lon
  );

  const [faixas] = await db.promise().query(
    `
      SELECT *
      FROM faixas_entrega
      WHERE distancia_km >= ?
      ORDER BY distancia_km ASC
      LIMIT 1
    `,
    [distancia]
  );

  if (!faixas.length) {
    return null;
  }

  return {
    distancia,
    valor: Number(faixas[0].valor)
  };
}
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

// ALTERAR SOMENTE RETIRADA
router.put("/area-entrega/config", (req, res) => {
  const { somente_retirada } = req.body;

  db.query(
    "UPDATE configuracoes_entrega SET somente_retirada = ? WHERE id = 1",
    [somente_retirada],
    (erro) => {
      if (erro) {
        console.log(erro);
        return res.status(500).json({ erro: "Erro ao atualizar configuração" });
      }

      res.json({ sucesso: true });
    }
  );
});

// LISTAR FAIXAS
router.get("/area-entrega/faixas", (req, res) => {
  db.query(
    "SELECT * FROM faixas_entrega ORDER BY distancia_km ASC",
    (erro, resultado) => {
      if (erro) {
        console.log(erro);
        return res.status(500).json({ erro: "Erro ao buscar faixas" });
      }

      res.json(resultado);
    }
  );
});

// CRIAR FAIXA
router.post("/area-entrega/faixas", (req, res) => {
  const { distancia_km, valor } = req.body;

  if (!distancia_km || !valor) {
    return res.status(400).json({ erro: "Preencha distância e valor" });
  }

  db.query(
    "INSERT INTO faixas_entrega (distancia_km, valor) VALUES (?, ?)",
    [distancia_km, valor],
    (erro) => {
      if (erro) {
        console.log(erro);
        return res.status(500).json({ erro: "Erro ao criar faixa" });
      }

      res.json({ sucesso: true });
    }
  );
});

// EXCLUIR FAIXA
router.delete("/area-entrega/faixas/:id", (req, res) => {
  const { id } = req.params;

  db.query("DELETE FROM faixas_entrega WHERE id = ?", [id], (erro) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao excluir faixa" });
    }

    res.json({ sucesso: true });
  });
});

router.post("/area-entrega/calcular", async (req, res) => {
  const { rua, numero, bairro } = req.body;

  try {
    const entrega = await calcularTaxaEntrega({ rua, numero, bairro });

    if (!entrega) {
      return res.status(400).json({
        erro: "Não entregamos nesse endereço."
      });
    }

    res.json({
      distancia: entrega.distancia,
      taxa_entrega: entrega.valor
    });

  } catch (erro) {
    console.log("ERRO AO CALCULAR ENTREGA:", erro.message);

    res.status(500).json({
      erro: erro.message || "Erro ao calcular entrega"
    });
  }
});

router.get("/area-entrega/bairros", (req, res) => {
  db.query(
    "SELECT * FROM taxas_bairro ORDER BY bairro ASC",
    (erro, bairros) => {
      if (erro) return res.status(500).json({ erro: "Erro ao buscar bairros" });
      res.json(bairros);
    }
  );
});

router.post("/area-entrega/bairros", (req, res) => {
  const { bairro, valor } = req.body;

  if (!bairro || !valor) {
    return res.status(400).json({ erro: "Preencha bairro e valor" });
  }

  db.query(
    "INSERT INTO taxas_bairro (bairro, valor) VALUES (?, ?)",
    [bairro.trim(), valor],
    (erro) => {
      if (erro) return res.status(500).json({ erro: "Erro ao salvar bairro" });
      res.json({ sucesso: true });
    }
  );
});

router.delete("/area-entrega/bairros/:id", (req, res) => {
  db.query(
    "DELETE FROM taxas_bairro WHERE id = ?",
    [req.params.id],
    (erro) => {
      if (erro) return res.status(500).json({ erro: "Erro ao excluir bairro" });
      res.json({ sucesso: true });
    }
  );
});

router.post("/area-entrega/calcular", (req, res) => {
  const { bairro } = req.body;

  const sql = `
    SELECT valor
    FROM taxas_bairro
    WHERE LOWER(bairro) = LOWER(?)
    AND ativo = 1
    LIMIT 1
  `;

  db.query(sql, [bairro], (erro, resultado) => {
    if (erro) return res.status(500).json({ erro: "Erro ao calcular entrega" });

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