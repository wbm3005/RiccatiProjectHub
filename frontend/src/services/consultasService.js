import { API_BASE } from "./api.js";
const API = `${API_BASE}`;

export async function solicitudConsulta(ruta, opciones = {}) {
  const respuesta = await fetch(API + ruta, {
    ...opciones,
    headers: { Authorization: `Bearer ${localStorage.getItem("tokenRiccati")}`, ...(opciones.headers || {}) },
  });
  if (respuesta.ok) return respuesta;
  if (respuesta.status === 401) {
    localStorage.removeItem("tokenRiccati");
    localStorage.removeItem("usuarioRiccati");
    window.location.assign("/");
  }
  const datos = await respuesta.json().catch(() => ({}));
  throw Object.assign(new Error(datos.mensaje || "No se pudo completar la solicitud."), { datos });
}

export function cambiarArchivoProyecto(id, accion, justificacion) {
  return solicitudConsulta(`/proyectos/${id}/archivo`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accion, confirmar: true, justificacion }),
  });
}
