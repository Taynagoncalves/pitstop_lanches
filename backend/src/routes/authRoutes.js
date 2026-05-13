const express = require("express");
const router = express.Router();
const db = require("../../models/db");
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const { Resend } = require("resend");

const { register, login } = require("../controllers/authController");

router.post("/register", register);
router.post("/login", login);

// ─── CONFIGURAÇÃO DO RESEND ──────────────────────────────────────────────────

function criarClienteEmail() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY não configurada no .env");
  }

  return new Resend(process.env.RESEND_API_KEY);
}

function getEmailFrom() {
  return process.env.EMAIL_FROM || "Pedidos Online <onboarding@resend.dev>";
}

// ─── ESQUECI MINHA SENHA ─────────────────────────────────────────────────────

router.post("/esqueci-senha", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        erro: "Informe seu e-mail."
      });
    }

    const emailLimpo = email.trim().toLowerCase();

    const [usuarios] = await db.promise().query(
      "SELECT id, nome, email FROM usuarios WHERE email = ? LIMIT 1",
      [emailLimpo]
    );

    // Resposta genérica por segurança
    if (!usuarios.length) {
      return res.json({
        mensagem: "Se este e-mail estiver cadastrado, enviaremos um link para redefinir a senha."
      });
    }

    const usuario = usuarios[0];

    const token = crypto.randomBytes(32).toString("hex");

    const expira = new Date(Date.now() + 1000 * 60 * 30); // 30 minutos

    await db.promise().query(
      `
        UPDATE usuarios
        SET reset_token = ?, reset_token_expira = ?
        WHERE id = ?
      `,
      [token, expira, usuario.id]
    );

    const appUrl = process.env.APP_URL || "http://localhost:8000";
    const link = `${appUrl}/redefinir-senha?token=${token}`;

    const resend = criarClienteEmail();

    const { data, error } = await resend.emails.send({
      from: getEmailFrom(),
      to: usuario.email,
      subject: "Redefinição de senha",
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #222;">
          <h2 style="color:#d32f2f;">Redefinição de senha</h2>

          <p>Olá, ${usuario.nome || "cliente"}.</p>

          <p>Recebemos uma solicitação para redefinir sua senha.</p>

          <p>Clique no botão abaixo para criar uma nova senha:</p>

          <p>
            <a href="${link}"
               style="
                background:#d32f2f;
                color:#fff;
                padding:12px 18px;
                text-decoration:none;
                border-radius:8px;
                display:inline-block;
                font-weight:bold;
               ">
              Redefinir senha
            </a>
          </p>

          <p>Este link expira em <b>30 minutos</b>.</p>

          <p>Se você não solicitou isso, ignore este e-mail.</p>
        </div>
      `
    });

    if (error) {
      console.error("ERRO RESEND:", error);

      return res.status(500).json({
        erro: "Erro ao enviar e-mail de recuperação."
      });
    }

    console.log("EMAIL DE RECUPERAÇÃO ENVIADO:", data);

    return res.json({
      mensagem: "Se este e-mail estiver cadastrado, enviaremos um link para redefinir a senha."
    });

  } catch (erro) {
    console.error("ERRO ESQUECI SENHA:", erro);

    return res.status(500).json({
      erro: "Erro ao solicitar redefinição de senha."
    });
  }
});

// ─── VALIDAR TOKEN ───────────────────────────────────────────────────────────

router.get("/validar-token-senha/:token", async (req, res) => {
  try {
    const { token } = req.params;

    const [usuarios] = await db.promise().query(
      `
        SELECT id
        FROM usuarios
        WHERE reset_token = ?
        AND reset_token_expira > NOW()
        LIMIT 1
      `,
      [token]
    );

    if (!usuarios.length) {
      return res.status(400).json({
        erro: "Link inválido ou expirado."
      });
    }

    return res.json({
      valido: true
    });

  } catch (erro) {
    console.error("ERRO VALIDAR TOKEN:", erro);

    return res.status(500).json({
      erro: "Erro ao validar link."
    });
  }
});

// ─── REDEFINIR SENHA ─────────────────────────────────────────────────────────

router.post("/redefinir-senha", async (req, res) => {
  try {
    const { token, senha } = req.body;

    if (!token || !senha) {
      return res.status(400).json({
        erro: "Token e senha são obrigatórios."
      });
    }

    if (senha.length < 6) {
      return res.status(400).json({
        erro: "A senha precisa ter no mínimo 6 caracteres."
      });
    }

    const [usuarios] = await db.promise().query(
      `
        SELECT id
        FROM usuarios
        WHERE reset_token = ?
        AND reset_token_expira > NOW()
        LIMIT 1
      `,
      [token]
    );

    if (!usuarios.length) {
      return res.status(400).json({
        erro: "Link inválido ou expirado."
      });
    }

    const usuario = usuarios[0];

    const senhaCriptografada = await bcrypt.hash(senha, 10);

    await db.promise().query(
      `
        UPDATE usuarios
        SET senha = ?,
            reset_token = NULL,
            reset_token_expira = NULL
        WHERE id = ?
      `,
      [senhaCriptografada, usuario.id]
    );

    return res.json({
      mensagem: "Senha redefinida com sucesso."
    });

  } catch (erro) {
    console.error("ERRO REDEFINIR SENHA:", erro);

    return res.status(500).json({
      erro: "Erro ao redefinir senha."
    });
  }
});

// ─── DASHBOARD ───────────────────────────────────────────────────────────────

router.get("/dashboard/resumo", (req, res) => {
  const sql = `
    SELECT 
      (SELECT COUNT(*) FROM pedidos) AS totalPedidos,

      (SELECT COALESCE(SUM(total), 0)
       FROM pedidos
       WHERE tipo_pagamento = 'online'
       AND DATE(criado_em) = CURDATE()
      ) AS totalPagoHoje,

      (SELECT COUNT(*) FROM usuarios) AS totalClientes
  `;

  db.query(sql, (erro, resultado) => {
    if (erro) {
      console.log("ERRO DASHBOARD:", erro);

      return res.status(500).json({
        erro: "Erro ao buscar resumo"
      });
    }

    return res.json(resultado[0]);
  });
});

module.exports = router;