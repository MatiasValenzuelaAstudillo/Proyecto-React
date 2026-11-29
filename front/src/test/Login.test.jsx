
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Login } from '../pages/Pages';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { iniciarSesion } from '../api/authApi';

vi.mock('../api/authApi', () => ({
  iniciarSesion: vi.fn(),
  renovarSesion: vi.fn().mockResolvedValue(null),
  cerrarSesionEnServidor: vi.fn().mockResolvedValue(undefined)
}));


function EstadoUsuario() {
  const { usuario } = useAuth();
  return (
    <span data-testid="usuario">
      {usuario?.email || 'sin sesión'}
    </span>
  );
}

function renderLogin() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <Login />
        <EstadoUsuario />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Formulario de inicio de sesión', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('muestra correo y contraseña', () => {
    renderLogin();

    expect(screen.getByLabelText(/correo electrónico/i))
      .toBeInTheDocument();
    expect(screen.getByLabelText(/contraseña/i))
      .toBeInTheDocument();
  });

  it('rechaza los campos vacíos', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(
      screen.getByRole('button', { name: /iniciar sesión/i })
    );

    expect(iniciarSesion).not.toHaveBeenCalled();
  });

  it('inicia sesión con credenciales correctas', async () => {
    iniciarSesion.mockResolvedValue({
      id: 1,
      nombre: 'Cliente Prueba',
      email: 'cliente@correo.cl',
      rol: 'CLIENTE',
      accessToken: 'token-de-prueba'
    });

    const user = userEvent.setup();
    renderLogin();

    await user.type(
      screen.getByLabelText(/correo electrónico/i),
      'cliente@correo.cl'
    );

    await user.type(
      screen.getByLabelText(/contraseña/i),
      'ClavePrueba2026!'
    );

    await user.click(
      screen.getByRole('button', { name: /iniciar sesión/i })
    );

    await waitFor(() => {
      expect(screen.getByTestId('usuario'))
        .toHaveTextContent('cliente@correo.cl');
    });

    expect(iniciarSesion).toHaveBeenCalledWith(
      'cliente@correo.cl',
      'ClavePrueba2026!'
    );
  });

  it('rechaza las credenciales incorrectas', async () => {
    iniciarSesion.mockRejectedValue(
      new Error('Correo o contraseña incorrectos.')
    );

    const user = userEvent.setup();
    renderLogin();

    await user.type(
      screen.getByLabelText(/correo electrónico/i),
      'cliente@correo.cl'
    );

    await user.type(
      screen.getByLabelText(/contraseña/i),
      'ClaveIncorrecta'
    );

    await user.click(
      screen.getByRole('button', { name: /iniciar sesión/i })
    );

    expect(await screen.findByRole('alert'))
      .toHaveTextContent('Correo o contraseña incorrectos.');

    expect(screen.getByTestId('usuario'))
      .toHaveTextContent('sin sesión');
  });
});
