
const API_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export async function iniciarSesion(email, password) {
  let respuesta;

  try {
    respuesta = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor.');
  }

  if (respuesta.status === 401) {
    throw new Error('Correo o contraseña incorrectos.');
  }

  if (!respuesta.ok) {
    throw new Error('No se pudo iniciar sesión.');
  }

  const datos = await respuesta.json();

  if (!datos.accessToken || !datos.rol) {
    throw new Error('Respuesta de autenticación inválida.');
  }

  return datos;
}
