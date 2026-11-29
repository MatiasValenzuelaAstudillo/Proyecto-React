
import { act, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import App from '../App';

// Simulamos los servicios de autenticación
vi.mock('../api/authApi', () => ({
  iniciarSesion: vi.fn(),
  renovarSesion: vi.fn().mockResolvedValue(null),
  cerrarSesionEnServidor: vi.fn().mockResolvedValue(undefined)
}));

describe('App', () => {

  it('renderiza sin errores', async () => {

    await act(async () => {
      render(<App />);
    });

    expect(
      screen.getByRole('heading', {
        name: /Del campo a tu mesa/i
      })
    ).toBeInTheDocument();

  });

});
