// =====================================================
// MIGRACIONES AUTOMÁTICAS
// Corre los scripts .sql de esta carpeta en orden (01, 02, ...) y anota
// cuáles ya se aplicaron en la tabla schema_migrations, para no repetirlos.
// Se ejecuta solo al arrancar el servidor (server.js) o con: npm run migrate
//
// Para agregar un cambio nuevo a la base: crear el siguiente archivo
// numerado, por ejemplo 13_sprint4_algo.sql. Se aplica en el próximo arranque.
// =====================================================
const fs = require("node:fs");
const path = require("node:path");
const bcrypt = require("bcrypt");
const pool = require("../db");

const CARPETA = __dirname;

async function migrar() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      archivo VARCHAR(200) PRIMARY KEY,
      aplicado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const { rows } = await pool.query("SELECT archivo FROM schema_migrations");
  const aplicados = new Set(rows.map((fila) => fila.archivo));

  const archivos = fs
    .readdirSync(CARPETA)
    .filter((nombre) => /^\d+_.*\.sql$/.test(nombre))
    .sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || a.localeCompare(b));

  for (const archivo of archivos) {
    if (aplicados.has(archivo)) continue;

    const sql = fs.readFileSync(path.join(CARPETA, archivo), "utf8");
    const cliente = await pool.connect();
    try {
      await cliente.query(sql);
      await cliente.query(
        "INSERT INTO schema_migrations (archivo) VALUES ($1) ON CONFLICT DO NOTHING",
        [archivo]
      );
      console.log(`Migración aplicada: ${archivo}`);
    } catch (error) {
      await cliente.query("ROLLBACK").catch(() => {});
      throw new Error(`Falló la migración ${archivo}: ${error.message}`);
    } finally {
      cliente.release();
    }
  }

  await crearAdministradorInicial();
}

// Crea el primer administrador solo si se definen ADMIN_CORREO y ADMIN_PASSWORD
// (variables de entorno) y ese correo todavía no existe.
async function crearAdministradorInicial() {
  const correo = process.env.ADMIN_CORREO;
  const password = process.env.ADMIN_PASSWORD;
  if (!correo || !password) return;

  const existe = await pool.query("SELECT 1 FROM usuarios WHERE correo = $1", [correo]);
  if (existe.rows.length > 0) return;

  const rol = await pool.query("SELECT id_rol FROM roles WHERE nombre = 'Administrador'");
  if (rol.rows.length === 0) {
    console.error("No existe el rol Administrador; no se creó el administrador inicial.");
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await pool.query(
    `INSERT INTO usuarios (id_rol, nombre, apellidos, correo, password_hash, estado)
     VALUES ($1, 'Administrador', 'Riccati', $2, $3, 'ACTIVO')`,
    [rol.rows[0].id_rol, correo, passwordHash]
  );
  console.log(`Administrador inicial creado: ${correo}`);
}

module.exports = migrar;

// Permite correrlo a mano: npm run migrate
if (require.main === module) {
  migrar()
    .then(() => {
      console.log("Migraciones al día.");
      return pool.end();
    })
    .catch((error) => {
      console.error(error.message);
      process.exit(1);
    });
}
