"use strict";

const router = require("express").Router();
const pool = require("../db");
const { autenticarToken, soloAdministrador } = require("../middleware/auth.middleware");
const { idValido } = require("../services/accesoProyecto");
const { analizarFiltrosFecha } = require("../services/filtrosFecha");

router.use(autenticarToken);

async function consultar(req, pendientes = false) {
  const { q = "", estado = "", prioridad = "", responsable = "", desde, hasta } = req.query;
  const rango = analizarFiltrosFecha(desde, hasta);
  if (rango.error || [q, estado, prioridad, responsable].some(v => typeof v !== "string" || v.length > 180)
      || (responsable && !idValido(responsable))) {
    throw Object.assign(new Error(rango.error || "Los filtros no son válidos."), { status: 400 });
  }
  const admin = req.usuario.rol === "Administrador";
  const { rows } = await pool.query(
    `SELECT p.id_proyecto, p.codigo, p.nombre, c.nombre_razon_social AS cliente,
            e.nombre AS estado, pr.nombre AS prioridad, u.id_usuario AS id_responsable,
            NULLIF(concat_ws(' ', u.nombre, u.apellidos), '') AS responsable,
            p.fecha_inicio::text, p.fecha_compromiso::text,
            CASE WHEN e.nombre IN ('Finalizado', 'Archivado') THEN NULL
                 WHEN p.fecha_compromiso < hoy.fecha THEN 'Vencido'
                 WHEN p.fecha_compromiso <= hoy.fecha + 7 THEN 'Próximo a vencer' END AS alerta
            ${admin ? ", f.moneda, f.monto_acordado, f.total_pagado, f.saldo_pendiente" : ""}
       FROM proyectos p
       JOIN clientes c USING (id_cliente)
       JOIN estados_proyecto e USING (id_estado)
       JOIN prioridades_proyecto pr USING (id_prioridad)
       LEFT JOIN LATERAL (
         SELECT id_usuario FROM proyecto_usuarios
         WHERE id_proyecto = p.id_proyecto AND activo AND es_responsable_principal
         ORDER BY id_usuario LIMIT 1
       ) principal ON TRUE
       LEFT JOIN usuarios u USING (id_usuario)
       CROSS JOIN (SELECT (CURRENT_TIMESTAMP AT TIME ZONE 'America/Costa_Rica')::date AS fecha) hoy
       ${admin ? "LEFT JOIN saldo_financiero_proyecto f USING (id_proyecto)" : ""}
      WHERE ($1 OR EXISTS (SELECT 1 FROM proyecto_usuarios a
              WHERE a.id_proyecto = p.id_proyecto AND a.id_usuario = $2 AND a.activo))
        AND ($3 = '' OR strpos(lower(concat_ws(' ', p.codigo, p.nombre, c.nombre_razon_social)), lower($3)) > 0)
        AND ($4 = '' OR e.nombre = $4) AND ($5 = '' OR pr.nombre = $5)
        AND ($6::int IS NULL OR u.id_usuario = $6)
        AND ($7::date IS NULL OR p.fecha_compromiso >= $7)
        AND ($8::date IS NULL OR p.fecha_compromiso <= $8)
        ${pendientes ? "AND f.saldo_pendiente > 0" : ""}
      ORDER BY p.fecha_compromiso NULLS LAST, p.id_proyecto DESC`,
    [admin, req.usuario.idUsuario, q.trim(), estado, prioridad, responsable || null, rango.desde, rango.hasta]
  );
  return rows;
}

const columnas = [
  ["Código", "codigo"], ["Proyecto", "nombre"], ["Cliente", "cliente"], ["Estado", "estado"],
  ["Prioridad", "prioridad"], ["Responsable", "responsable"], ["Compromiso", "fecha_compromiso"], ["Alerta", "alerta"],
];
function celdaCsv(valor) {
  const texto = String(valor ?? "");
  const seguro = /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(texto) ? "'" + texto : texto;
  return '"' + seguro.replaceAll('"', '""') + '"';
}

function responder(handler) {
  return async (req, res) => {
    try { await handler(req, res); }
    catch (error) {
      if (!error.status) console.error("Error en consultas de proyectos:", error);
      res.status(error.status || 500).json({ mensaje: error.status ? error.message : "No fue posible consultar la cartera." });
    }
  };
}

router.get("/proyectos", responder(async (req, res) => {
  const proyectos = await consultar(req);
  res.json({ proyectos, actualizado_en: new Date().toISOString() });
}));

router.get("/saldos-pendientes", soloAdministrador, responder(async (req, res) => {
  res.json(await consultar(req, true));
}));

router.get("/proyectos.csv", soloAdministrador, responder(async (req, res) => {
  const proyectos = await consultar(req);
  if (!proyectos.length) return res.status(404).json({ mensaje: "No hay resultados para exportar." });
  const filas = [columnas.map(([titulo]) => titulo), ...proyectos.map(p => columnas.map(([, campo]) => p[campo]))];
  res.attachment("cartera-riccati.csv").type("text/csv").send("\uFEFF" + filas.map(f => f.map(celdaCsv).join(",")).join("\r\n"));
}));

module.exports = router;
