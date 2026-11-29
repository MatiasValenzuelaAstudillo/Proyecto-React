
import {
  createContext,
  useContext,
  useEffect,
  useState
} from 'react';

import {
  iniciarSesion,
  renovarSesion,
  cerrarSesionEnServidor
} from '../api/authApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [token, setToken] = useState(null);

  const [cargandoSesion, setCargandoSesion] = useState(true);
  const [errorSesion, setErrorSesion] = useState('');

  const guardarSesion = (datos) => {
    setUsuario({
      id: datos.id,
      nombre: datos.nombre,
      email: datos.email,
      rol: datos.rol
    });

    setToken(datos.accessToken);
    setErrorSesion('');
  };

  // Recuperar la sesión al abrir o recargar React
  useEffect(() => {
    let activo = true;

    renovarSesion()
      .then(datos => {
        if (activo && datos?.accessToken) {
          guardarSesion(datos);
        }
      })
      .catch(error => {
        if (activo) {
          console.error('Error al recuperar sesión:', error);
          setErrorSesion(
            'No se pudo comprobar la sesión.'
          );
        }
      })
      .finally(() => {
        if (activo) {
          setCargandoSesion(false);
        }
      });

    return () => {
      activo = false;
    };
  }, []);

  // Inicio de sesión
  const login = async (email, password) => {
    const datos = await iniciarSesion(email, password);

    guardarSesion(datos);

    return datos;
  };

  // Cierre de sesión en el backend y frontend
  const logout = async () => {
    await cerrarSesionEnServidor();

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
        autenticado: Boolean(token),
        cargandoSesion,
        errorSesion
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error('AuthProvider no encontrado');
  }

  return contexto;
}
