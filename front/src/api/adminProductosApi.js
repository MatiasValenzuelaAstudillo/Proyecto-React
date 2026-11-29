
const API_URL = import.meta.env.VITE_API_BASE_URL || '/api';

// Obtener productos de MySQL
export async function listarProductosAdmin() {
  const respuesta = await fetch(`${API_URL}/productos`);

  if (!respuesta.ok) {
    throw new Error('No se pudieron cargar los productos.');
  }

  return respuesta.json();
}

// Obtener categorías de MySQL
export async function listarCategoriasAdmin() {
  const respuesta = await fetch(`${API_URL}/categorias`);

  if (!respuesta.ok) {
    throw new Error('No se pudieron cargar las categorías.');
  }

  return respuesta.json();
}

// Crear un producto utilizando el JWT del administrador
export async function crearProductoAdmin(producto, token) {
  const respuesta = await fetch(`${API_URL}/productos`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(producto)
  });

  if (respuesta.status === 401) {
    throw new Error(
      'Tu sesión expiró. Inicia sesión nuevamente.'
    );
  }

  if (respuesta.status === 403) {
    throw new Error(
      'No tienes permisos para crear productos.'
    );
  }

  if (respuesta.status === 400) {
    throw new Error(
      'Los datos del producto no son válidos.'
    );
  }

  if (!respuesta.ok) {
    throw new Error(
      'No se pudo crear el producto.'
    );
  }

  return respuesta.json();
}


export async function editarProductoAdmin(id, producto, token) {
  const respuesta = await fetch(`${API_URL}/productos/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(producto)
  });

  if (respuesta.status === 401) {
    throw new Error('Tu sesión expiró. Inicia sesión nuevamente.');
  }

  if (respuesta.status === 403) {
    throw new Error('No tienes permisos para editar productos.');
  }

  if (respuesta.status === 404) {
    throw new Error('El producto o la categoría no existe.');
  }

  if (respuesta.status === 400) {
    throw new Error('Los datos ingresados no son válidos.');
  }

  if (!respuesta.ok) {
    throw new Error('No se pudo actualizar el producto.');
  }

  return respuesta.json();
}

export async function eliminarProductoAdmin(id, token) {
  const respuesta = await fetch(`${API_URL}/productos/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (respuesta.status === 401) {
    throw new Error('Tu sesión expiró. Inicia sesión nuevamente.');
  }

  if (respuesta.status === 403) {
    throw new Error('No tienes permisos para eliminar productos.');
  }

  if (respuesta.status === 404) {
    throw new Error('El producto no existe.');
  }

  if (!respuesta.ok) {
    throw new Error('No se pudo eliminar el producto.');
  }
}
