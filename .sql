-- RESET
DROP DATABASE IF EXISTS avenidao_container;
CREATE DATABASE avenidao_container
CHARACTER SET utf8mb4
COLLATE utf8mb4_general_ci;

USE avenidao_container;

-- =========================
-- USUÁRIOS
-- =========================
CREATE TABLE usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100),
  email VARCHAR(100) UNIQUE,
  telefone VARCHAR(20),
  senha VARCHAR(255),
  termos_aceitos TINYINT(1) DEFAULT 0,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =========================
-- GRUPOS DE ADICIONAIS
-- =========================
CREATE TABLE grupos_adicionais (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  ativo TINYINT(1) DEFAULT 1
);

-- =========================
-- CATEGORIAS
-- =========================
CREATE TABLE categorias (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,

  contem_adicionais TINYINT(1) DEFAULT 0,
  grupo_adicional_id INT NULL,

  FOREIGN KEY (grupo_adicional_id)
    REFERENCES grupos_adicionais(id)
    ON DELETE SET NULL
);

-- =========================
-- PRODUTOS
-- =========================
CREATE TABLE produtos (
  id INT AUTO_INCREMENT PRIMARY KEY,

  nome VARCHAR(150) NOT NULL,
  descricao TEXT,
  preco DECIMAL(10,2) NOT NULL,
  imagem VARCHAR(255),

  categoria_id INT NOT NULL,
  grupo_adicional_id INT NULL,

  ativo TINYINT(1) DEFAULT 1,

  FOREIGN KEY (categoria_id)
    REFERENCES categorias(id)
    ON DELETE CASCADE,

  FOREIGN KEY (grupo_adicional_id)
    REFERENCES grupos_adicionais(id)
    ON DELETE SET NULL
);
-- =========================
-- ADICIONAIS
-- =========================
CREATE TABLE adicionais (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  valor DECIMAL(10,2) NOT NULL,

  grupo_id INT NOT NULL,
  ativo TINYINT(1) DEFAULT 1,

  FOREIGN KEY (grupo_id)
    REFERENCES grupos_adicionais(id)
    ON DELETE CASCADE
);

-- =========================
-- PEDIDOS
-- =========================
CREATE TABLE pedidos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT,
  total DECIMAL(10,2),
  status ENUM('novo','preparo','entrega','concluido') DEFAULT 'novo',
  tipo_pagamento ENUM('online','entrega'),
  tipo_entrega ENUM('entrega','retirar'),
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (usuario_id)
    REFERENCES usuarios(id)
    ON DELETE SET NULL
);

-- =========================
-- ITENS DO PEDIDO
-- =========================
CREATE TABLE pedido_itens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pedido_id INT,
  produto_id INT,
  quantidade INT,

  FOREIGN KEY (pedido_id)
    REFERENCES pedidos(id)
    ON DELETE CASCADE,

  FOREIGN KEY (produto_id)
    REFERENCES produtos(id)
    ON DELETE CASCADE
);

-- =========================
-- ADICIONAIS DO ITEM
-- =========================
CREATE TABLE pedido_item_adicionais (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pedido_item_id INT,
  adicional_id INT,

  FOREIGN KEY (pedido_item_id)
    REFERENCES pedido_itens(id)
    ON DELETE CASCADE,

  FOREIGN KEY (adicional_id)
    REFERENCES adicionais(id)
    ON DELETE CASCADE
);

CREATE TABLE configuracoes_loja (
  id INT AUTO_INCREMENT PRIMARY KEY,
  loja_aberta TINYINT(1) DEFAULT 1
);

INSERT INTO configuracoes_loja (loja_aberta) VALUES (1);
ALTER TABLE categorias ADD ativo TINYINT(1) DEFAULT 1;

CREATE TABLE carrinhos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NULL,
  nome_cliente VARCHAR(100),
  telefone VARCHAR(20),
  tipo_entrega ENUM('retirar','entrega') DEFAULT 'retirar',
  rua VARCHAR(150),
  numero VARCHAR(20),
  complemento VARCHAR(150),
  forma_pagamento VARCHAR(50),
  status ENUM('aberto','finalizado') DEFAULT 'aberto',
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (usuario_id)
    REFERENCES usuarios(id)
    ON DELETE SET NULL
);

CREATE TABLE carrinho_itens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  carrinho_id INT NOT NULL,
  produto_id INT NOT NULL,
  quantidade INT DEFAULT 1,
  observacao TEXT,

  FOREIGN KEY (carrinho_id)
    REFERENCES carrinhos(id)
    ON DELETE CASCADE,

  FOREIGN KEY (produto_id)
    REFERENCES produtos(id)
    ON DELETE CASCADE
);

CREATE TABLE carrinho_item_adicionais (
  id INT AUTO_INCREMENT PRIMARY KEY,
  carrinho_item_id INT NOT NULL,
  adicional_id INT NOT NULL,
  quantidade INT DEFAULT 1,

  FOREIGN KEY (carrinho_item_id)
    REFERENCES carrinho_itens(id)
    ON DELETE CASCADE,

  FOREIGN KEY (adicional_id)
    REFERENCES adicionais(id)
    ON DELETE CASCADE
);

ALTER TABLE pedidos
ADD nome_cliente VARCHAR(100),
ADD telefone_cliente VARCHAR(20),
ADD cep VARCHAR(20),
ADD rua VARCHAR(150),
ADD bairro VARCHAR(100),
ADD numero VARCHAR(20),
ADD complemento VARCHAR(150),
ADD forma_pagamento_detalhe VARCHAR(50),
ADD precisa_troco TINYINT DEFAULT 0,
ADD troco_para DECIMAL(10,2) NULL;

ALTER TABLE pedidos
MODIFY tipo_pagamento ENUM('online','entrega','balcao');

ALTER TABLE pedido_itens
ADD observacao TEXT NULL;

ALTER TABLE pedido_item_adicionais
ADD quantidade INT DEFAULT 1;


ALTER TABLE pedidos 
MODIFY status ENUM('novo','preparo','entrega','pronto','concluido') DEFAULT 'novo';

CREATE TABLE configuracoes_entrega (
  id INT AUTO_INCREMENT PRIMARY KEY,
  somente_retirada TINYINT(1) DEFAULT 0,
  endereco_loja VARCHAR(255) DEFAULT 'Avenida Papagaios, 2191 - Floresta, Cascavel - PR'
);

INSERT INTO configuracoes_entrega (somente_retirada)
VALUES (0);

CREATE TABLE faixas_entrega (
  id INT AUTO_INCREMENT PRIMARY KEY,
  distancia_km DECIMAL(10,2) NOT NULL,
  valor DECIMAL(10,2) NOT NULL
);

ALTER TABLE pedidos
ADD taxa_entrega DECIMAL(10,2) DEFAULT 0;

CREATE TABLE IF NOT EXISTS taxas_bairro (
  id INT AUTO_INCREMENT PRIMARY KEY,
  bairro VARCHAR(100) NOT NULL,
  valor DECIMAL(10,2) NOT NULL,
  ativo TINYINT(1) DEFAULT 1
);

ALTER TABLE pedidos
ADD COLUMN status_pagamento VARCHAR(50) DEFAULT 'aguardando',
ADD COLUMN mercado_pago_payment_id VARCHAR(100) NULL;


CREATE TABLE IF NOT EXISTS mesas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  numero INT NOT NULL,
  nome VARCHAR(50) NULL,
  status ENUM('livre', 'ocupada', 'fechando') DEFAULT 'livre',
  ativo TINYINT(1) DEFAULT 1,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS comandas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  mesa_id INT NOT NULL,
  status ENUM('aberta', 'fechada', 'cancelada') DEFAULT 'aberta',
  total DECIMAL(10,2) DEFAULT 0,
  garcom_nome VARCHAR(100) NULL,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fechado_em DATETIME NULL,
  FOREIGN KEY (mesa_id) REFERENCES mesas(id)
);