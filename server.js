require("dotenv").config();
const express = require("express");
const path    = require("path");
const app     = express();
const session = require("express-session");

const authRoutes          = require("./backend/src/routes/authRoutes");
const categoriasRoutes    = require("./backend/src/routes/categoriasRoutes");
const produtosRoutes      = require("./backend/src/routes/produtosRoutes");
const adicionaisRoutes    = require("./backend/src/routes/adicionaisRoutes");
const configuracoesRoutes = require("./backend/src/routes/configuracoesRoutes");
const carrinhoRoutes      = require("./backend/src/routes/carrinhoRoutes");
const areaEntregaRoutes   = require("./backend/src/routes/areaEntregaRoutes");
const pedidosRoutes       = require("./backend/src/routes/pedidosRoutes");
const adminAuthRoutes     = require("./backend/src/routes/adminAuthRoutes");
const pagamentoRoutes     = require("./backend/src/routes/pagamentoRoutes");
const usuariosRoutes = require("./backend/src/routes/usuariosRoutes");
const mesasRoutes = require("./backend/src/routes/mesasRoutes");
const comandasRoutes = require("./backend/src/routes/comandasRoutes");
// ─── Middlewares ──────────────────────────────────────────────────────────────

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret           : process.env.SESSION_SECRET || "avenidao_admin_seguro_2026",
  resave           : false,
  saveUninitialized: false,
  cookie           : { httpOnly: true, maxAge: 1000 * 60 * 60 * 8 }
}));

// ─── Arquivos estáticos ───────────────────────────────────────────────────────

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ─── Rotas de API ─────────────────────────────────────────────────────────────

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
app.use("/", usuariosRoutes); 
app.use("/", mesasRoutes);
app.use("/", comandasRoutes);  // ← inclui PIX, cartão, webhook e /admin/api/mp-config

// ─── Frontend cliente ─────────────────────────────────────────────────────────

app.use(express.static(path.join(__dirname, "frontendCliente")));

app.get("/",        (req, res) => res.sendFile(path.join(__dirname, "frontendCliente/pages/home.html")));
app.get("/login",   (req, res) => res.sendFile(path.join(__dirname, "frontendCliente/pages/login.html")));
app.get("/cadastro",(req, res) => res.sendFile(path.join(__dirname, "frontendCliente/pages/cadastro.html")));
app.get("/home",    (req, res) => res.sendFile(path.join(__dirname, "frontendCliente/pages/home.html")));
app.get("/esqueci-senha", (req, res) => {
  res.sendFile(path.join(__dirname, "frontendCliente/pages/esqueci-senha.html"));
});

app.get("/redefinir-senha", (req, res) => {
  res.sendFile(path.join(__dirname, "frontendCliente/pages/redefinir-senha.html"));
});
app.get("/produto", (req, res) => res.sendFile(path.join(__dirname, "frontendCliente/pages/produto.html")));
app.get("/carrinho",(req, res) => res.sendFile(path.join(__dirname, "frontendCliente/pages/carrinho.html")));
app.get("/pedidos", (req, res) => res.sendFile(path.join(__dirname, "frontendCliente/pages/pedidos.html")));
app.get("/perfil",  (req, res) => res.sendFile(path.join(__dirname, "frontendCliente/pages/perfil.html")));
app.get("/garcom", (req, res) => { res.sendFile(path.join(__dirname, "frontendCliente/pages/garcom.html"));
});
// ─── Middleware de proteção do admin ─────────────────────────────────────────

function protegerAdmin(req, res, next) {
  if (req.session?.adminLogado) return next();
  return res.redirect("/admin");
}

// ─── Frontend admin ───────────────────────────────────────────────────────────

app.use("/admin/assets", express.static(path.join(__dirname, "frontendAdmin/assets")));

app.get("/admin",                (req, res) => res.sendFile(path.join(__dirname, "frontendAdmin/pages/login.html")));
app.get("/admin/index",          protegerAdmin, (req, res) => res.sendFile(path.join(__dirname, "frontendAdmin/pages/index.html")));
app.get("/admin/cardapio",       protegerAdmin, (req, res) => res.sendFile(path.join(__dirname, "frontendAdmin/pages/cardapio.html")));
app.get("/admin/novo-produto",   protegerAdmin, (req, res) => res.sendFile(path.join(__dirname, "frontendAdmin/pages/novo-produto.html")));
app.get("/admin/editar-produto", protegerAdmin, (req, res) => res.sendFile(path.join(__dirname, "frontendAdmin/pages/editar-produto.html")));
app.get("/admin/categorias",     protegerAdmin, (req, res) => res.sendFile(path.join(__dirname, "frontendAdmin/pages/categorias.html")));
app.get("/admin/adicionais",     protegerAdmin, (req, res) => res.sendFile(path.join(__dirname, "frontendAdmin/pages/adicionais.html")));
app.get("/admin/area-entrega",   protegerAdmin, (req, res) => res.sendFile(path.join(__dirname, "frontendAdmin/pages/area-entrega.html")));
app.get("/admin/mesas", protegerAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, "frontendAdmin/pages/mesas.html"));
});

// ── Nova página: configuração do Mercado Pago ────────────────────────────────
app.get("/admin/mercadopago",    protegerAdmin, (req, res) => res.sendFile(path.join(__dirname, "frontendAdmin/pages/mercadopago.html")));

app.get("/admin/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/admin"));
});

// ─── Servidor ─────────────────────────────────────────────────────────────────

app.listen(8000, () => {
  console.log("Servidor rodando em http://localhost:8000");
});