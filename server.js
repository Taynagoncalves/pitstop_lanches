require("dotenv").config();
const express = require("express");
const path = require("path");
const app = express();
const session = require("express-session");
const authRoutes = require("./backend/src/routes/authRoutes");
const categoriasRoutes = require("./backend/src/routes/categoriasRoutes");
const produtosRoutes = require("./backend/src/routes/produtosRoutes");
const adicionaisRoutes = require("./backend/src/routes/adicionaisRoutes");
const configuracoesRoutes = require("./backend/src/routes/configuracoesRoutes");
const carrinhoRoutes = require("./backend/src/routes/carrinhoRoutes");
const areaEntregaRoutes = require("./backend/src/routes/areaEntregaRoutes");
const pedidosRoutes = require("./backend/src/routes/pedidosRoutes");
const adminAuthRoutes = require("./backend/src/routes/adminAuthRoutes");
const pagamentoRoutes = require("./backend/src/routes/pagamentoRoutes");

// MIDDLEWARES
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: "avenidao_admin_seguro_2026",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 8
  }
}));

// UPLOADS
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ROTAS BACKEND
app.use("/", authRoutes);
app.use("/", categoriasRoutes);
app.use("/", produtosRoutes);
app.use("/", adicionaisRoutes);
app.use("/", configuracoesRoutes);
app.use("/", carrinhoRoutes);
app.use("/", areaEntregaRoutes);
app.use("/", pedidosRoutes);
app.use("/", adminAuthRoutes);
app.use("/", pagamentoRoutes);
// FRONTEND CLIENTE
app.use(express.static(path.join(__dirname, "frontendCliente")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "frontendCliente/pages/login.html"));
});

app.get("/cadastro", (req, res) => {
  res.sendFile(path.join(__dirname, "frontendCliente/pages/cadastro.html"));
});

app.get("/home", (req, res) => {
  res.sendFile(path.join(__dirname, "frontendCliente/pages/home.html"));
});
app.get("/produto", (req, res) => {
  res.sendFile(path.join(__dirname, "frontendCliente/pages/produto.html"));
});
app.get("/carrinho", (req, res) => {
  res.sendFile(path.join(__dirname, "frontendCliente/pages/carrinho.html"));
});
app.get("/pedidos", (req, res) => {
  res.sendFile(path.join(__dirname, "frontendCliente/pages/pedidos.html"));
});
app.get("/perfil", (req, res) => {
  res.sendFile(path.join(__dirname, "frontendCliente/pages/perfil.html"));
});

function protegerAdmin(req, res, next) {
  if (req.session && req.session.adminLogado) {
    return next();
  }

  return res.redirect("/admin");
}
// FRONTEND ADMIN
app.use(
  "/admin/assets",
  express.static(path.join(__dirname, "frontendAdmin/assets"))
);

app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "frontendAdmin/pages/login.html"));
});

app.get("/admin/index", protegerAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, "frontendAdmin/pages/index.html"));
});

app.get("/admin/cardapio", protegerAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, "frontendAdmin/pages/cardapio.html"));
});

app.get("/admin/novo-produto", protegerAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, "frontendAdmin/pages/novo-produto.html"));
});

app.get("/admin/editar-produto", protegerAdmin,  (req, res) => {
  res.sendFile(path.join(__dirname, "frontendAdmin/pages/editar-produto.html"));
});

app.get("/admin/categorias", protegerAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, "frontendAdmin/pages/categorias.html"));
});

app.get("/admin/adicionais", protegerAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, "frontendAdmin/pages/adicionais.html"));
});

app.get("/admin/area-entrega", protegerAdmin,  (req, res) => {
  res.sendFile(path.join(__dirname, "frontendAdmin/pages/area-entrega.html"));
});
app.get("/admin/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/admin");
  });
});

// SERVIDOR
app.listen(8000, () => {
  console.log("Servidor rodando em http://localhost:8000");
});