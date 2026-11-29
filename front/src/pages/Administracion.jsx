
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useProductosOpcional } from '../context/ProductosContext';

import {
  listarProductosAdmin,
  listarCategoriasAdmin,
  crearProductoAdmin,
  editarProductoAdmin,
  eliminarProductoAdmin
} from '../api/adminProductosApi';

const formularioInicial = {
  nombreProducto: '',
  precio: '',
  unidad: 'kg',
  stock: '',
  imagen: '',
  idCategoria: ''
};

export default function Administracion() {
  const { usuario, token } = useAuth();
  const recargarCatalogo =
    useProductosOpcional()?.recargarProductos;

  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);

  const [formulario, setFormulario] =
    useState(formularioInicial);

  const [productoEditandoId, setProductoEditandoId] =
    useState(null);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [eliminandoId, setEliminandoId] = useState(null);

  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  // Cargar los datos desde MySQL
  useEffect(() => {
    let activo = true;

    Promise.all([
      listarProductosAdmin(),
      listarCategoriasAdmin()
    ])
      .then(([datosProductos, datosCategorias]) => {
        if (activo) {
          setProductos(datosProductos);
          setCategorias(datosCategorias);
        }
      })
      .catch(err => {
        if (activo) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (activo) {
          setCargando(false);
        }
      });

    return () => {
      activo = false;
    };
  }, []);

  const cambiarCampo = (event) => {
    const { name, value } = event.target;

    setFormulario(actual => ({
      ...actual,
      [name]: value
    }));
  };

  // Cargar un producto existente en el formulario
  const comenzarEdicion = (producto) => {
    setProductoEditandoId(producto.idProducto);

    setFormulario({
      nombreProducto: producto.nombreProducto ?? '',
      precio: String(producto.precio ?? ''),
      unidad: producto.unidad ?? 'kg',
      stock: String(producto.stock ?? ''),
      imagen: producto.imagen ?? '',
      idCategoria: String(producto.idCategoria ?? '')
    });

    setError('');
    setMensaje('');
  };

  // Volver al modo de creación
  const cancelarEdicion = () => {
    setProductoEditandoId(null);
    setFormulario(formularioInicial);
    setError('');
    setMensaje('');
  };

  // Crear o actualizar según el modo del formulario
  const guardarProducto = async (event) => {
    event.preventDefault();

    setError('');
    setMensaje('');

    const datos = {
      nombreProducto: formulario.nombreProducto.trim(),
      precio: Number(formulario.precio),
      unidad: formulario.unidad.trim(),
      stock: Number(formulario.stock),
      imagen: formulario.imagen.trim(),
      idCategoria: Number(formulario.idCategoria)
    };

    if (!datos.nombreProducto || !datos.unidad) {
      setError('Completa el nombre y la unidad.');
      return;
    }

    if (
      formulario.precio === '' ||
      !Number.isFinite(datos.precio) ||
      datos.precio <= 0
    ) {
      setError('El precio debe ser mayor a cero.');
      return;
    }

    if (
      formulario.stock === '' ||
      !Number.isInteger(datos.stock) ||
      datos.stock < 0
    ) {
      setError('El stock debe ser un entero no negativo.');
      return;
    }

    if (!datos.idCategoria) {
      setError('Selecciona una categoría.');
      return;
    }

    setGuardando(true);

    const editando = productoEditandoId !== null;

    try {
      if (editando) {
        await editarProductoAdmin(
          productoEditandoId,
          datos,
          token
        );
      } else {
        await crearProductoAdmin(datos, token);
      }

      const actualizados = await listarProductosAdmin();
      setProductos(actualizados);
      await recargarCatalogo?.();

      setFormulario(formularioInicial);
      setProductoEditandoId(null);

      setMensaje(
        editando
          ? 'Producto actualizado correctamente.'
          : 'Producto creado correctamente.'
      );

    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  };

  // Eliminar producto mediante DELETE
  const eliminarProducto = async (producto) => {
    const confirmado = window.confirm(
      `¿Deseas eliminar "${producto.nombreProducto}"?`
    );

    if (!confirmado) return;

    setError('');
    setMensaje('');
    setEliminandoId(producto.idProducto);

    try {
      await eliminarProductoAdmin(
        producto.idProducto,
        token
      );

      const actualizados = await listarProductosAdmin();
      setProductos(actualizados);
      await recargarCatalogo?.();

      if (productoEditandoId === producto.idProducto) {
        setProductoEditandoId(null);
        setFormulario(formularioInicial);
      }

      setMensaje('Producto eliminado correctamente.');

    } catch (err) {
      setError(err.message);
    } finally {
      setEliminandoId(null);
    }
  };

  const ocupado = guardando || eliminandoId !== null;

  return (
    <main className="container">
      <h1>Panel de administración</h1>

      <p>Bienvenido, {usuario?.nombre}.</p>

      <h2>
        {productoEditandoId !== null
          ? `Editar producto #${productoEditandoId}`
          : 'Crear producto'}
      </h2>

      <form
        onSubmit={guardarProducto}
        className="auth-form"
      >
        <label>
          Nombre del producto
          <input
            type="text"
            name="nombreProducto"
            value={formulario.nombreProducto}
            onChange={cambiarCampo}
            required
          />
        </label>

        <label>
          Precio
          <input
            type="number"
            name="precio"
            min="0.01"
            step="0.01"
            value={formulario.precio}
            onChange={cambiarCampo}
            required
          />
        </label>

        <label>
          Unidad
          <select
            name="unidad"
            value={formulario.unidad}
            onChange={cambiarCampo}
            required
          >
            <option value="kg">Kilogramo (kg)</option>
            <option value="unidad">Unidad</option>
            <option value="paquete">Paquete</option>
          </select>
        </label>

        <label>
          Stock
          <input
            type="number"
            name="stock"
            min="0"
            step="1"
            value={formulario.stock}
            onChange={cambiarCampo}
            required
          />
        </label>

        <label>
          Imagen (ruta)
          <input
            type="text"
            name="imagen"
            value={formulario.imagen}
            onChange={cambiarCampo}
            placeholder="/img/producto.jpg"
          />
        </label>

        <label>
          Categoría
          <select
            name="idCategoria"
            value={formulario.idCategoria}
            onChange={cambiarCampo}
            required
          >
            <option value="">
              Selecciona una categoría
            </option>

            {categorias.map(categoria => (
              <option
                key={categoria.idCategoria}
                value={categoria.idCategoria}
              >
                {categoria.nombreCategoria}
              </option>
            ))}
          </select>
        </label>

        <div
          style={{
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap'
          }}
        >
          <button
            type="submit"
            className="btn btn-primary"
            disabled={
              ocupado || cargando || !categorias.length
            }
          >
            {guardando
              ? 'Guardando...'
              : productoEditandoId !== null
                ? 'Guardar cambios'
                : 'Crear producto'}
          </button>

          {productoEditandoId !== null && (
            <button
              type="button"
              className="btn"
              onClick={cancelarEdicion}
              disabled={ocupado}
            >
              Cancelar edición
            </button>
          )}
        </div>
      </form>

      {mensaje && <p role="status">{mensaje}</p>}
      {error && <p role="alert">{error}</p>}

      <hr />

      <h2>Productos registrados</h2>

      {cargando ? (
        <p>Cargando productos...</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Categoría</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {productos.map(producto => (
                <tr key={producto.idProducto}>
                  <td>{producto.idProducto}</td>
                  <td>{producto.nombreProducto}</td>

                  <td>
                    ${Number(producto.precio)
                      .toLocaleString('es-CL')}
                  </td>

                  <td>{producto.stock}</td>
                  <td>{producto.nombreCategoria}</td>

                  <td>
                    <div
                      style={{
                        display: 'flex',
                        gap: '8px'
                      }}
                    >
                      <button
                        type="button"
                        className="btn"
                        onClick={() =>
                          comenzarEdicion(producto)
                        }
                        disabled={ocupado}
                      >
                        Editar
                      </button>

                      <button
                        type="button"
                        className="btn"
                        onClick={() =>
                          eliminarProducto(producto)
                        }
                        disabled={ocupado}
                      >
                        {eliminandoId === producto.idProducto
                          ? 'Eliminando...'
                          : 'Eliminar'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {productos.length === 0 && (
            <p>No existen productos registrados.</p>
          )}
        </div>
      )}
    </main>
  );
}
