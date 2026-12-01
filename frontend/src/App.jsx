import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Usuarios from "./pages/Usuarios";
import Clientes from "./pages/Clientes";
import Proyectos from "./pages/Proyectos";
import Perfil from "./pages/Perfil";
import Bitacora from "./pages/Bitacora";
import Documentos from "./pages/Documentos";
import Finanzas from "./pages/Finanzas";
import Consultas from "./pages/Consultas";

import RutaProtegida from "./components/RutaProtegida";

function App() {
  return (
    <Routes>

      {/* LOGIN */}

      <Route
        path="/"
        element={<Login />}
      />


      {/* DASHBOARD */}

      <Route
        path="/dashboard"
        element={
          <RutaProtegida>
            <Dashboard />
          </RutaProtegida>
        }
      />


      {/* USUARIOS - SOLO ADMIN */}

      <Route
        path="/usuarios"
        element={
          <RutaProtegida
            soloAdministrador={true}
          >
            <Usuarios />
          </RutaProtegida>
        }
      />


      {/* CLIENTES */}

      <Route
        path="/clientes"
        element={
          <RutaProtegida>
            <Clientes />
          </RutaProtegida>
        }
      />


      {/* PROYECTOS */}

      <Route
        path="/proyectos"
        element={
          <RutaProtegida>
            <Proyectos />
          </RutaProtegida>
        }
      />


      {/* M04 - BITÁCORA / SPRINT 2 */}
      <Route path="/bitacora" element={<RutaProtegida><Bitacora /></RutaProtegida>} />

      {/* M05 - DOCUMENTOS / SPRINT 3 */}
      <Route path="/documentos" element={<RutaProtegida><Documentos /></RutaProtegida>} />

      {/* M06 - FINANZAS / SPRINT 3 - SOLO ADMIN */}
      <Route path="/finanzas" element={<RutaProtegida soloAdministrador={true}><Finanzas /></RutaProtegida>} />
  <Route path="/consultas" element={<RutaProtegida><Consultas /></RutaProtegida>} />

      {/* MI CUENTA - ambos roles */}
      <Route path="/perfil" element={
        <RutaProtegida><Perfil /></RutaProtegida>
      } />

      {/* CUALQUIER OTRA RUTA */}

      <Route
        path="*"
        element={
          <Navigate
            to="/dashboard"
            replace
          />
        }
      />

    </Routes>
  );
}

export default App;