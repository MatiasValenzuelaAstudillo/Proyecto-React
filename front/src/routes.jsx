
import { Routes, Route } from 'react-router-dom';

import {
  Home,
  Productos,
  Carrito,
  Nosotros,
  Login,
  Registro,
  Perfil
} from './pages/Pages';

import RutaProtegida from './components/RutaProtegida';
import Administracion from './pages/Administracion';

export default function Rutas() {
  return (
    <Routes>
      {/* Rutas públicas */}
      <Route path="/" element={<Home />} />
      <Route path="/productos" element={<Productos />} />
      <Route path="/carrito" element={<Carrito />} />
      <Route path="/nosotros" element={<Nosotros />} />
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Registro />} />

      {/* Requiere iniciar sesión */}
      <Route element={<RutaProtegida />}>
        <Route path="/perfil" element={<Perfil />} />
      </Route>

      {/* Exclusiva del administrador */}
      <Route
        element={
          <RutaProtegida rolesPermitidos={['ADMIN']} />
        }
      >
        <Route
          path="/admin"
          element={<Administracion />}
        />
      </Route>

      <Route path="*" element={<Home />} />
    </Routes>
  );
}
