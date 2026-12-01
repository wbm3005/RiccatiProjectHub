// URL base del backend. En producción (Render) se define VITE_API_URL,
// por ejemplo: https://riccati-api.onrender.com/api
// En desarrollo local se usa http://localhost:3000/api.
export const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:3000/api"
).replace(/\/$/, "");
