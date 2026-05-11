const mysql = require("mysql2");

const db = mysql.createPool({
  uri: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

db.getConnection((err, conn) => {
  if (err) {
    console.error("❌ ERRO AO CONECTAR:", err);
  } else {
    console.log("✅ CONECTADO AO BANCO!");
    conn.release();
  }
});

module.exports = db;