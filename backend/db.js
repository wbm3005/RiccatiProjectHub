const { Pool } = require("pg");
require("dotenv").config();

// En producción (Render + Neon) se usa DATABASE_URL con SSL.
// En desarrollo local se siguen usando las variables DB_* del .env.
const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    })
  : new Pool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });

// Neon cierra conexiones inactivas: evita que un error del pool tumbe el servidor.
pool.on("error", (error) => {
  console.error("Error inesperado en el pool de PostgreSQL:", error.message);
});

pool
  .connect()
  .then((cliente) => {
    console.log("Conexión a PostgreSQL exitosa");
    cliente.release();
  })
  .catch((error) => {
    console.error(
      "Error al conectar con PostgreSQL:",
      error.message
    );
  });

module.exports = pool;
