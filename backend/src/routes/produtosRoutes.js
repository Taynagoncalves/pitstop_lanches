const express = require("express");
const router = express.Router();
const db = require("../../models/db");
const multer = require("multer");
const path = require("path");

// DEPOIS (Cloudinary — persiste entre deploys)
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");

cloudinary.config({
  cloud_name : process.env.CLOUDINARY_CLOUD_NAME,
  api_key    : process.env.CLOUDINARY_API_KEY,
  api_secret : process.env.CLOUDINARY_API_SECRET
});

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder        : "produtos",           // pasta no Cloudinary
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    transformation : [{ width: 800, crop: "limit" }]  // redimensiona automaticamente
  }
});

const upload = multer({ storage });

// CRIAR PRODUTO
router.post("/produtos", upload.single("imagem"), (req, res) => {
  let { nome, descricao, preco, categoria_id, grupo_adicional_id } = req.body;

  grupo_adicional_id = grupo_adicional_id || null;

  const imagem = req.file ? `/uploads/${req.file.filename}` : null;

  if (!nome || !preco || !categoria_id) {
    return res.status(400).json({ erro: "Preencha os campos obrigatórios" });
  }

  const sql = `
    INSERT INTO produtos 
    (nome, descricao, preco, imagem, categoria_id, grupo_adicional_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  db.query(
    sql,
    [
      nome,
      descricao,
      preco,
      imagem,
      categoria_id,
      grupo_adicional_id || null
    ],
    (erro, resultado) => {
      if (erro) {
        console.log("ERRO AO SALVAR PRODUTO:", erro);
        return res.status(500).json({ erro: "Erro ao salvar produto" });
      }

      res.status(201).json({
        mensagem: "Produto salvo",
        id: resultado.insertId
      });
    }
  );
});
// LISTAR PRODUTOS
router.get("/produtos", (req, res) => {
  const sql = `
    SELECT p.*, c.nome AS categoria_nome
    FROM produtos p
    INNER JOIN categorias c ON p.categoria_id = c.id
    ORDER BY p.id DESC
  `;

  db.query(sql, (erro, resultado) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao buscar produtos" });
    }

    res.json(resultado);
  });
});


// BUSCAR UM PRODUTO
router.get("/produtos/:id", (req, res) => {
  const { id } = req.params;

  const sql = `
    SELECT 
      p.*,
      c.nome AS categoria_nome,
      c.contem_adicionais
    FROM produtos p
    INNER JOIN categorias c ON p.categoria_id = c.id
    WHERE p.id = ?
  `;

  db.query(sql, [id], (erro, resultado) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao buscar produto" });
    }

    if (resultado.length === 0) {
      return res.status(404).json({ erro: "Produto não encontrado" });
    }

    res.json(resultado[0]);
  });
});
// EDITAR PRODUTO
router.put(
  "/produtos/:id",
  upload.single("imagem"),
  (req, res) => {

    const {
      nome,
      descricao,
      preco,
      categoria_id
    } = req.body;

    const id = req.params.id;

    // PEGA NOVA IMAGEM
    let imagem = null;

    if (req.file) {
      imagem =
        "/uploads/" + req.file.filename;
    }

    // SE TROCOU IMAGEM
    if (imagem) {

      const sql = `
        UPDATE produtos
        SET
          nome = ?,
          descricao = ?,
          preco = ?,
          categoria_id = ?,
          imagem = ?
        WHERE id = ?
      `;

      db.query(
        sql,
        [
          nome,
          descricao,
          preco,
          categoria_id,
          imagem,
          id
        ],
        (err) => {

          if (err) {
            console.log(err);

            return res.status(500).json({
              erro:
                "Erro ao atualizar produto"
            });
          }

          res.json({
            sucesso: true
          });
        }
      );

    } else {

      // SEM TROCAR IMAGEM
      const sql = `
        UPDATE produtos
        SET
          nome = ?,
          descricao = ?,
          preco = ?,
          categoria_id = ?
        WHERE id = ?
      `;

      db.query(
        sql,
        [
          nome,
          descricao,
          preco,
          categoria_id,
          id
        ],
        (err) => {

          if (err) {
            console.log(err);

            return res.status(500).json({
              erro:
                "Erro ao atualizar produto"
            });
          }

          res.json({
            sucesso: true
          });
        }
      );
    }
  }
);
// ATIVAR / DESATIVAR PRODUTO
router.put("/produtos/:id/status", (req, res) => {
  const { id } = req.params;
  const { ativo } = req.body;

  const sql = "UPDATE produtos SET ativo = ? WHERE id = ?";

  db.query(sql, [ativo, id], (erro) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao alterar status" });
    }

    res.json({ mensagem: "Status alterado com sucesso" });
  });
});

// EXCLUIR PRODUTO
router.delete("/produtos/:id", (req, res) => {
  const { id } = req.params;

  const sql = "DELETE FROM produtos WHERE id = ?";

  db.query(sql, [id], (erro) => {
    if (erro) {
      console.log(erro);
      return res.status(500).json({ erro: "Erro ao excluir produto" });
    }

    res.json({ mensagem: "Produto excluído com sucesso" });
  });
});



module.exports = router;