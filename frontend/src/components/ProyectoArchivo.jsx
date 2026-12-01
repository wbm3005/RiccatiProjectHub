import { useState } from "react";
import { createPortal } from "react-dom";
import { cambiarArchivoProyecto } from "../services/consultasService";
import { formatoMoneda } from "../services/finanzasService";

export default function ProyectoArchivo({ proyecto, onCerrar, onGuardar }) {
  const reactivar = proyecto.estado === "Archivado";
  const titulo = reactivar ? "Reactivar proyecto" : "Archivar proyecto";
  const [saldo, setSaldo] = useState(null);
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [guardado, setGuardado] = useState(false);
  async function confirmar(event) {
    event.preventDefault();
    setGuardando(true);
    setError("");
    try {
      await cambiarArchivoProyecto(proyecto.id_proyecto, reactivar ? "reactivar" : "archivar", motivo.trim());
      setGuardado(true);
      await onGuardar();
      onCerrar();
    } catch (e) {
      if (e.datos?.codigo === "SALDO_PENDIENTE") setSaldo(e.datos);
      else setError(e.message);
    } finally { setGuardando(false); }
  }
  return createPortal(<div className="riccati-modal-backdrop">
    <div className="riccati-modal" role="dialog" aria-modal="true" aria-labelledby="titulo-archivo-proyecto">
      <header className="riccati-modal-header"><h3 id="titulo-archivo-proyecto">{titulo}</h3><p>{proyecto.nombre}</p></header>
      <form onSubmit={confirmar}>
        <div className="riccati-modal-body">
          <p>{reactivar ? "El proyecto volverá al estado Finalizado." : "El expediente se conservará en el historial de proyectos."}</p>
          {saldo && <div role="alert"><p>Saldo pendiente de {formatoMoneda(saldo.saldo_pendiente, saldo.moneda)}. Justifica por qué deseas archivar el proyecto.</p>
            <label htmlFor="motivo-archivo">Justificación *</label>
            <textarea id="motivo-archivo" className="riccati-input" value={motivo} onChange={e => setMotivo(e.target.value)} required maxLength={1000}/></div>}
          {error && <p className="login-error" role="alert">{error}</p>}
        </div>
        <footer className="riccati-modal-footer">
          <button type="button" className="riccati-button-secondary" onClick={onCerrar} disabled={guardando}>{guardado ? "Cerrar" : "Cancelar"}</button>
          {!guardado && <button type="submit" className={reactivar ? "riccati-button-primary" : "riccati-button-danger"} disabled={guardando || (saldo && !motivo.trim())}>{guardando ? "Guardando…" : titulo}</button>}
        </footer>
      </form>
    </div>
  </div>, document.body);
}
