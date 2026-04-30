const express = require("express");
const router = express.Router();
const db = require("../../models/db");

const { register, login } = require("../controllers/authController");

router.post("/register", register);
router.post("/login", login);

router.get("/dashboard/resumo", (req, res) => {
  const sql = `
    SELECT 
      0 AS totalPedidos,
      0 AS totalPagoHoje,
      (SELECT COUNT(*) FROM usuarios) AS totalClientes
  `;

  db.query(sql, (erro, resultado) => {
    if (erro) {
      console.log("ERRO DASHBOARD:", erro);
      return res.status(500).json({ erro: "Erro ao buscar resumo" });
    }

    res.json(resultado[0]);
  });
});
module.exports = router;