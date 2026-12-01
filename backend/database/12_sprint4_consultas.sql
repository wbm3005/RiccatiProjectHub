BEGIN;

ALTER TABLE pagos_proyecto ADD COLUMN IF NOT EXISTS metodo VARCHAR(30)
  CHECK (metodo IN ('Transferencia bancaria', 'SINPE Móvil', 'Efectivo', 'Cheque', 'Depósito bancario', 'Otro'));

CREATE TABLE IF NOT EXISTS proyecto_archivo_historial (
  id_movimiento BIGSERIAL PRIMARY KEY,
  id_proyecto INTEGER NOT NULL REFERENCES proyectos(id_proyecto),
  id_usuario INTEGER NOT NULL REFERENCES usuarios(id_usuario),
  accion TEXT NOT NULL CHECK (accion IN ('archivar', 'reactivar')),
  justificacion TEXT CHECK (length(justificacion) <= 1000),
  fecha TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE OR REPLACE VIEW saldo_financiero_proyecto AS
SELECT f.id_proyecto, f.moneda, f.monto_acordado,
       COALESCE(SUM(p.monto), 0) AS total_pagado,
       GREATEST(f.monto_acordado - COALESCE(SUM(p.monto), 0), 0) AS saldo_pendiente
FROM finanzas_proyecto f
LEFT JOIN pagos_proyecto p ON p.id_proyecto = f.id_proyecto AND p.estado = 'VIGENTE'
GROUP BY f.id_proyecto;

COMMIT;
