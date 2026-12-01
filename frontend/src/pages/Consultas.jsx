import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Eye } from "lucide-react";
import RiccatiLayout from "../components/RiccatiLayout";
import PageHeader from "../components/PageHeader";
import Pagination from "../components/Pagination";
import { solicitudConsulta } from "../services/consultasService";
import { formatoMoneda } from "../services/finanzasService";
import "../styles/consultas.css";

const vacio = { q: "", estado: "", prioridad: "", responsable: "", desde: "", hasta: "" };
const activos = ["Registrado", "En curso", "Suspendido"];
const prioridades = ["Alta", "Media", "Baja"];
const columnas = [
  ["Código", "codigo"], ["Proyecto", "nombre"], ["Cliente", "cliente"], ["Estado", "estado"],
  ["Prioridad", "prioridad"], ["Responsable", "responsable"], ["Compromiso", "fecha_compromiso"], ["Alerta", "alerta"],
];

function Grupo({ titulo, filas, campo, base = [] }) {
  const conteo = new Map(base.map(n => [n, 0]));
  filas.forEach(fila => {
    const nombre = fila[campo] || "Sin asignar";
    conteo.set(nombre, (conteo.get(nombre) || 0) + 1);
  });
  return <div><h3>{titulo}</h3><dl>{[...conteo].map(([nombre, total]) =>
    <div key={nombre}><dt>{nombre}</dt><dd>{total}</dd></div>)}</dl>
    {!conteo.size && <p>0 proyectos</p>}
  </div>;
}

function Indicadores({ filas, fecha, admin }) {
  const vigentes = filas.filter(p => activos.includes(p.estado));
  const montos = [["Monto acordado", "monto_acordado"], ["Pagos vigentes", "total_pagado"], ["Saldo pendiente", "saldo_pendiente"]];
  return <section className="riccati-panel consultas-panel">
    <h2>Panel de proyectos activos</h2>
    <p>{vigentes.length} proyectos activos · Actualizado {new Date(fecha).toLocaleString("es-CR")}</p>
    <div className="consultas-grid">
      <Grupo titulo="Por estado" filas={vigentes} campo="estado" base={activos}/>
      <Grupo titulo="Por prioridad" filas={vigentes} campo="prioridad" base={prioridades}/>
      <Grupo titulo="Por responsable" filas={vigentes} campo="responsable"/>
    </div>
    {admin && <><h2 className="mt-4">Indicadores financieros</h2><div className="consultas-grid">
      {["CRC", "USD"].map(moneda => <div key={moneda}><h3>{moneda}</h3><dl>
        {montos.map(([titulo, campo]) => <div key={campo}><dt>{titulo}</dt><dd>{formatoMoneda(
          filas.filter(p => p.moneda === moneda).reduce((total, p) => total + Math.round(Number(p[campo]) * 100), 0) / 100, moneda
        )}</dd></div>)}
      </dl></div>)}
    </div></>}
  </section>;
}

export default function Consultas() {
  const admin = JSON.parse(localStorage.getItem("usuarioRiccati") || "null")?.rol === "Administrador";
  const [form, setForm] = useState(vacio);
  const [busqueda, setBusqueda] = useState({ query: "" });
  const [resultado, setResultado] = useState(null);
  const [personas, setPersonas] = useState([]);
  const [pagina, setPagina] = useState(1);
  const [exportando, setExportando] = useState(false);
  const [errorCsv, setErrorCsv] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    solicitudConsulta(`/consultas/proyectos?${busqueda.query}`, { signal: controller.signal })
      .then(r => r.json())
      .then(datos => {
        if (controller.signal.aborted) return;
        setResultado({ busqueda, datos });
        if (!busqueda.query) setPersonas([...new Map(datos.proyectos.filter(p => p.id_responsable)
          .map(p => [p.id_responsable, p.responsable]))]);
      })
      .catch(error => { if (!controller.signal.aborted) setResultado({ busqueda, error: error.message }); });
    return () => controller.abort();
  }, [busqueda]);

  const actual = resultado?.busqueda === busqueda ? resultado : null;
  const filas = actual?.datos?.proyectos || [];
  const cambiar = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));
  const buscar = filtros => {
    setPagina(1);
    setErrorCsv("");
    setBusqueda({ query: new URLSearchParams(Object.entries(filtros).filter(([, v]) => v)).toString() });
  };
  async function exportar() {
    setExportando(true);
    setErrorCsv("");
    try {
      const respuesta = await solicitudConsulta(`/consultas/proyectos.csv?${busqueda.query}`);
      const url = URL.createObjectURL(await respuesta.blob());
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = "cartera-riccati.csv";
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) { setErrorCsv(error.message); }
    finally { setExportando(false); }
  }

  return <RiccatiLayout>
    <PageHeader titulo="Consultas e indicadores" descripcion="Busca expedientes y revisa compromisos de la cartera."/>
    <section className="riccati-panel consultas-panel">
      <form className="consultas-grid consultas-filtros" role="search" onSubmit={e => { e.preventDefault(); buscar(form); }}>
        <label>Buscar proyecto<input className="riccati-input" type="search" name="q" value={form.q} onChange={cambiar} maxLength={180} placeholder="Código, proyecto o cliente"/></label>
        <label>Estado<select className="riccati-select" name="estado" value={form.estado} onChange={cambiar}><option value="">Todos</option>{[...activos, "Finalizado", "Archivado"].map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Prioridad<select className="riccati-select" name="prioridad" value={form.prioridad} onChange={cambiar}><option value="">Todas</option>{prioridades.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Responsable<select className="riccati-select" name="responsable" value={form.responsable} onChange={cambiar}><option value="">Todos</option>{personas.map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}</select></label>
        <label>Compromiso desde<input className="riccati-input" type="date" name="desde" value={form.desde} max={form.hasta || undefined} onChange={cambiar}/></label>
        <label>Compromiso hasta<input className="riccati-input" type="date" name="hasta" value={form.hasta} min={form.desde || undefined} onChange={cambiar}/></label>
        <div className="rp-action-group"><button className="riccati-button-primary" type="submit">Buscar</button>
          <button className="riccati-button-secondary" type="button" onClick={() => { setForm(vacio); buscar(vacio); }}>Limpiar filtros</button></div>
      </form>
    </section>
    {!actual && <p role="status">Cargando cartera…</p>}
    {actual?.error && <p className="login-error" role="alert">{actual.error}</p>}
    {actual?.datos && <>
      <Indicadores filas={filas} fecha={actual.datos.actualizado_en} admin={admin}/>
      <section className="riccati-panel">
        <header className="riccati-panel-header"><h2>Resultados de la consulta</h2>
          {admin && <button type="button" className="riccati-button-secondary rp-accion" disabled={!filas.length || exportando} onClick={exportar}><Download size={16} aria-hidden="true"/> {exportando ? "Exportando…" : "Exportar CSV"}</button>}
        </header>
        {errorCsv && <p role="alert" className="login-error">{errorCsv}</p>}
        {filas.length ? <><div className="riccati-table-wrapper"><table className="riccati-table">
          <thead><tr>{columnas.map(([titulo]) => <th key={titulo} scope="col">{titulo}</th>)}<th scope="col">Acciones</th></tr></thead>
          <tbody>{filas.slice((pagina - 1) * 10, pagina * 10).map(p => <tr key={p.id_proyecto}>
            {columnas.map(([, campo]) => <td key={campo}>{campo === "alerta" && p.alerta
              ? <span className={`riccati-badge ${p.alerta === "Vencido" ? "riccati-badge-red" : "riccati-badge-orange"}`}>{p.alerta}</span>
              : p[campo] || "—"}</td>)}
            <td><Link className="riccati-button-secondary rp-accion" to={`/proyectos?ficha=${p.id_proyecto}`}><Eye size={16} aria-hidden="true"/> Ver ficha</Link></td>
          </tr>)}</tbody></table></div>
          <Pagination total={filas.length} page={pagina} onChange={setPagina} noun="proyectos"/>
        </> : <p className="consultas-panel">No hay proyectos que coincidan con los filtros.</p>}
      </section>
    </>}
  </RiccatiLayout>;
}
