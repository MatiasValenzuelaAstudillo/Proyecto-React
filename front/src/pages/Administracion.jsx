
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Administracion() {
  const { usuario } = useAuth();

  return (
    <main className="container">
      <h1>Panel de administración</h1>

      <p>
        Bienvenido, {usuario?.nombre}.
      </p>

      <p>
        Has iniciado sesión con el rol ADMIN.
      </p>

      <h2>Gestión de HuertoHogar</h2>

      <p>
        Desde aquí podrás administrar los productos
        y categorías de la tienda.
      </p>

      <Link to="/productos" className="btn btn-primary">
        Ver catálogo
      </Link>
    </main>
  );
}
