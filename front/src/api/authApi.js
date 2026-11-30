
const API_URL = import.meta.env.VITE_API_BASE_URL || '/api';


export async function iniciarSesion(email, password) {
  // Obtener el token CSRF antes del login
  const csrf = await obtenerCsrfToken();

  let respuesta;

  try {
    respuesta = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-XSRF-TOKEN': csrf
      },
      body: JSON.stringify({
        email,
        password
      })
    });
  } catch {
    throw new Error(
      'No se pudo conectar con el servidor.'
    );
  }

  if (respuesta.status === 401) {
    throw new Error(
      'Correo o contraseña incorrectos.'
    );
  }

  if (respuesta.status === 403) {
    throw new Error(
      'No se pudo validar la seguridad de la solicitud.'
    );
  }

  if (!respuesta.ok) {
    throw new Error(
      'No se pudo iniciar sesión.'
    );
  }

  const datos = await respuesta.json();

  if (!datos.accessToken || !datos.rol) {
    throw new Error(
      'Respuesta de autenticación inválida.'
    );
  }

  return datos;
}



async function obtenerCsrfToken() {
  const respuesta = await fetch('/api/auth/csrf', {
    credentials: 'same-origin',
    cache: 'no-store'
  });

  if (!respuesta.ok) {
    throw new Error('No se pudo obtener la protección CSRF.');
  }

  const cookie = document.cookie
    .split('; ')
    .find(c => c.startsWith('XSRF-TOKEN='));

  if (!cookie) {
    throw new Error('No se encontró el token CSRF.');
  }

  return decodeURIComponent(
    cookie.substring('XSRF-TOKEN='.length)
  );
}

// Evita dos renovaciones simultáneas dentro de la aplicación.
let renovacionEnCurso = null;

export function renovarSesion() {
  if (renovacionEnCurso) {
    return renovacionEnCurso;
  }

  renovacionEnCurso = (async () => {
    const csrf = await obtenerCsrfToken();

    const respuesta = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'X-XSRF-TOKEN': csrf
      }
    });

    // No existe una sesión que recuperar.
    if (respuesta.status === 401) {
      return null;
    }

    if (!respuesta.ok) {
      throw new Error(
        `Error al renovar la sesión: ${respuesta.status}`
      );
    }

    return respuesta.json();
  })().finally(() => {
    renovacionEnCurso = null;
  });

  return renovacionEnCurso;
}

export async function cerrarSesionEnServidor() {
  const csrf = await obtenerCsrfToken();

  const respuesta = await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'X-XSRF-TOKEN': csrf
    }
  });

  if (!respuesta.ok) {
    throw new Error('No se pudo cerrar la sesión.');
  }
}

export async function registrarUsuario(nombre, email, password) {
  const API_URL = import.meta.env.VITE_API_BASE_URL || '/api';

  let respuesta;

  try {
    respuesta = await fetch(`${API_URL}/auth/registro`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        nombre,
        email,
        password
      })
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor.');
  }

  if (respuesta.status === 409) {
    throw new Error('Este correo ya está registrado.');
  }

  if (respuesta.status === 400) {
    throw new Error('Revisa los datos ingresados.');
  }

  if (!respuesta.ok) {
    throw new Error('No se pudo completar el registro.');
  }

  return respuesta.json();
}


