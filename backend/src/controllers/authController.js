const db = require("../../models/db");
const bcrypt = require("bcrypt");

// REGISTER
exports.register = async (req, res) => {
  const {
    email,
    senha,
    termos
  } = req.body;

  if (!email || !senha) {
    return res.status(400).json({
      erro: "Preencha email e senha"
    });
  }

  if (!termos) {
    return res.status(400).json({
      erro: "Você precisa aceitar os termos"
    });
  }

  if (senha.length < 6) {
    return res.status(400).json({
      erro: "A senha precisa ter no mínimo 6 caracteres"
    });
  }

  try {
    const emailLimpo = email.trim().toLowerCase();

    // Como agora não tem nome no cadastro,
    // vamos usar a parte antes do @ como nome inicial.
    const nomeAutomatico = emailLimpo.split("@")[0];

    // Como agora não tem telefone no cadastro,
    // salvamos vazio para não quebrar o banco.
    const telefoneAutomatico = "";

    const senhaHash = await bcrypt.hash(senha, 10);

    const sql = `
      INSERT INTO usuarios
      (nome, email, telefone, senha, termos_aceitos)
      VALUES (?, ?, ?, ?, ?)
    `;

    db.query(
      sql,
      [
        nomeAutomatico,
        emailLimpo,
        telefoneAutomatico,
        senhaHash,
        termos ? 1 : 0
      ],
      (err, result) => {
        if (err) {
          if (err.code === "ER_DUP_ENTRY") {
            return res.status(400).json({
              erro: "Email já cadastrado"
            });
          }

          console.log("ERRO AO CADASTRAR USUÁRIO:", err);

          return res.status(500).json({
            erro: "Erro ao cadastrar usuário",
            detalhe: err.message
          });
        }

        res.json({
          sucesso: true,

          usuario: {
            id: result.insertId,
            nome: nomeAutomatico,
            email: emailLimpo,
            telefone: telefoneAutomatico
          }
        });
      }
    );

  } catch (error) {
    console.log("ERRO INTERNO REGISTER:", error);

    res.status(500).json({
      erro: "Erro interno do servidor"
    });
  }
};

// LOGIN
exports.login = (req, res) => {
  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).json({
      erro: "Preencha email e senha"
    });
  }

  const emailLimpo = email.trim().toLowerCase();

  const sql = "SELECT * FROM usuarios WHERE email = ?";

  db.query(sql, [emailLimpo], async (err, result) => {
    if (err) {
      console.log("ERRO LOGIN:", err);

      return res.status(500).json({
        erro: "Erro interno do servidor"
      });
    }

    if (result.length === 0) {
      return res.status(400).json({
        erro: "Usuário não encontrado"
      });
    }

    const usuario = result[0];

    const senhaValida = await bcrypt.compare(
      senha,
      usuario.senha
    );

    if (!senhaValida) {
      return res.status(400).json({
        erro: "Senha incorreta"
      });
    }

    res.json({
      sucesso: true,

      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        telefone: usuario.telefone
      }
    });
  });
};