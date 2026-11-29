
import {
  Navigate,
  Outlet,
  useLocation
} from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

export default function RutaProtegida({
  rolesPermitidos = []
}) {
  const {
    usuario,
    autenticado,
    cargandoSesion,
    errorSesion
  } = useAuth();

  const location = useLocation();

  // Esperar la recuperación de la sesión
  if (cargandoSesion) {
    return (
      <main className="container" role="status">
        <p>Comprobando sesión...</p>
      </main>
    );
  }

  if (errorSesion && !autenticado) {
    return (
      <main className="container" role="alert">
        <p>{errorSesion}</p>
        <p>Revisa la conexión con el servidor y recarga la página.</p>
      </main>
    );
  }

  // Usuario sin autenticar
  if (!autenticado) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  // Comprobar el rol
  if (
    rolesPermitidos.length > 0 &&
    !rolesPermitidos.includes(usuario?.rol)
  ) {
    return <Navigate to="/perfil" replace />;
  }

  return <Outlet />;
}
