const express = require("express");
const cors = require("cors");

require("dotenv").config();

require("./db");
const migrar = require("./database/migrar");

const authRoutes = require(
  "./routes/auth.routes"
);

const usuariosRoutes = require(
  "./routes/usuarios.routes"
);

const clientesRoutes = require(
  "./routes/clientes.routes"
);

const proyectosRoutes = require(
  "./routes/proyectos.routes"
);

const bitacoraRoutes = require("./routes/bitacora.routes");

// Sprint 3 · M05 Gestión documental
const documentosRoutes = require("./routes/documentos.routes");

// Sprint 3 · M06 Control financiero básico (solo administrador)
const finanzasRoutes = require("./routes/finanzas.routes");


const app = express();

const PORT =
  process.env.PORT || 3000;


// =====================================================
// MIDDLEWARE
// =====================================================

// CORS_ORIGIN: URL(s) del frontend separadas por coma (ej. https://riccati.onrender.com).
// Si no se define, se permite cualquier origen (útil en desarrollo).
const origenesPermitidos = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origen) => origen.trim())
  .filter(Boolean);

app.use(
  cors(origenesPermitidos.length ? { origin: origenesPermitidos } : undefined)
);
app.use(express.json());


// =====================================================
// RUTA PRINCIPAL
// =====================================================

app.get("/", (req, res) => {
  res.json({
    mensaje:
      "Riccati Project Hub API funcionando correctamente",
  });
});


// =====================================================
// RUTAS API
// =====================================================

app.use(
  "/api/auth",
  authRoutes
);

app.use(
  "/api/usuarios",
  usuariosRoutes
);

app.use(
  "/api/clientes",
  clientesRoutes
);

app.use(
  "/api/proyectos",
  proyectosRoutes
);

app.use("/api/bitacora", bitacoraRoutes);

app.use("/api/documentos", documentosRoutes);

app.use("/api/finanzas", finanzasRoutes);
app.use("/api/consultas", require("./routes/consultas.routes"));


// =====================================================
// SERVIDOR
// =====================================================

// Primero se aplican las migraciones pendientes y luego se abre el servidor.
migrar()
  .then(() => {
    app.listen(PORT, () => {
      console.log(
        `Servidor ejecutándose en http://localhost:${PORT}`
      );
    });
  })
  .catch((error) => {
    console.error("No se pudo preparar la base de datos:", error.message);
    process.exit(1);
  });
