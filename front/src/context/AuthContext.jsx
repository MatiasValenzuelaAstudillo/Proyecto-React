import {
  createContext,
  useContext,
  useState
} from 'react';

import { iniciarSesion } from '../api/authApi';

// Creamos el contexto de autenticación
const AuthContext = createContext(null);

// Proveedor de autenticación
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [token, setToken] = useState(null);

  // Iniciar sesión
  const login = async (email, password) => {
    const datos = await iniciarSesion(email, password);

    setUsuario({
      id: datos.id,
      nombre: datos.nombre,
      email: datos.email,
      rol: datos.rol
    });

    setToken(datos.accessToken);

    return datos;
  };

  // Cerrar sesión
  const logout = () => {
    setUsuario(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        token,
        login,
        logout,
        autenticado: Boolean(token)
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Hook para acceder al contexto
export function useAuth() {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error('AuthProvider no encontrado');
  }

  return contexto;
}
