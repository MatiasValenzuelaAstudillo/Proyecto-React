import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback
} from 'react';

import { obtenerProductos } from '../api/productoApi';

const ProductosContext = createContext(null);

export function ProductosProvider({ children }) {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');


  const recargarProductos = useCallback(async () => {
    try {
      const datos = await obtenerProductos();

      setProductos(datos);
      setError('');

      return datos;
    } catch (err) {
      setError(
        err.message || 'No se pudo actualizar el catálogo.'
      );

      throw err;
    }
  }, []);

  useEffect(() => {
    let cancelado = false;

    obtenerProductos()
      .then((datos) => {
        if (!cancelado) setProductos(datos);
      })
      .catch((err) => {
        if (!cancelado) setError(err.message);
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, []);

  return (
    <ProductosContext.Provider
      value={{
        productos,
        cargando,
        error,
        recargarProductos
      }}
    >
      {children}
    </ProductosContext.Provider>
  );
}

export function useProductos() {
  const contexto = useContext(ProductosContext);

  if (!contexto) {
    throw new Error('ProductosProvider no encontrado');
  }

  return contexto;
}

export function useProductosOpcional() {
  return useContext(ProductosContext);
}
