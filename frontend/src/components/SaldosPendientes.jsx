import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { solicitudConsulta } from "../services/consultasService";
import { formatoMoneda } from "../services/finanzasService";
import Pagination from "./Pagination";
import "../styles/consultas.css";

function Lista({ revision }) {
  const [resultado, setResultado] = useState(null);
  const [pagina, setPagina] = useState(1);
  useEffect(() => {
    const controller = new AbortController();
    solicitudConsulta("/consultas/saldos-pendientes", { signal: controller.signal })
      .then(r => r.json())
      .then(filas => { if (!controller.signal.aborted) setResultado({ revision, filas }); })
      .catch(error => { if (!controller.signal.aborted) setResultado({ revision, error: error.message }); });
    return () => controller.abort();
  }, [revision]);
  if (resultado?.revision !== revision) return <p role="status">Cargando saldos…</p>;
  if (resultado.error) return <p role="alert" className="login-error">{resultado.error}</p>;
  if (!resultado.filas.length) return <p>No hay proyectos con saldo pendiente.</p>;
  const actual = Math.min(pagina, Math.ceil(resultado.filas.length / 10));
  return <>
    <div className="riccati-table-wrapper"><table className="riccati-table">
      <thead><tr><th>Código</th><th>Proyecto</th><th>Cliente</th><th>Estado</th><th>Saldo pendiente</th><th>Acciones</th></tr></thead>
      <tbody>{resultado.filas.slice((actual - 1) * 10, actual * 10).map(p => <tr key={p.id_proyecto}>
        <td>{p.codigo}</td><td>{p.nombre}</td><td>{p.cliente}</td><td>{p.estado}</td><td>{formatoMoneda(p.saldo_pendiente, p.moneda)}</td>
        <td><Link className="riccati-button-secondary rp-accion" to={`/finanzas?proyecto=${p.id_proyecto}`}>Ver pagos</Link></td>
      </tr>)}</tbody>
    </table></div>
    <Pagination total={resultado.filas.length} page={actual} onChange={setPagina} noun="proyectos"/>
  </>;
}

export default function SaldosPendientes({ revision }) {
  const [mostrar, setMostrar] = useState(false);
  return <section className="riccati-panel consultas-panel">
    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
      <h2>Proyectos con saldo pendiente</h2>
      <button type="button" className="riccati-button-secondary" aria-expanded={mostrar} onClick={() => setMostrar(v => !v)}>{mostrar ? "Ocultar cartera de cobros" : "Ver cartera de cobros"}</button>
    </div>
    {mostrar && <Lista revision={revision}/>}
  </section>;
}
