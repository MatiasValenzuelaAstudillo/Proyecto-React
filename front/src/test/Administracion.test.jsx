import {
  render,
  screen,
  fireEvent,
  waitFor
} from '@testing-library/react';

import {
  describe,
  it,
  expect,
  vi,
  beforeEach
} from 'vitest';

import Administracion from '../pages/Administracion';

import {
  listarProductosAdmin,
  listarCategoriasAdmin,
  crearProductoAdmin,
  editarProductoAdmin,
  eliminarProductoAdmin
} from '../api/adminProductosApi';

// Simular un administrador autenticado
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    usuario: {
      nombre: 'Administrador Prueba',
      rol: 'ADMIN'
    },
    token: 'jwt-de-prueba'
  })
}));

// Simular peticiones al backend
vi.mock('../api/adminProductosApi', () => ({
  listarProductosAdmin: vi.fn(),
  listarCategoriasAdmin: vi.fn(),
  crearProductoAdmin: vi.fn(),
  editarProductoAdmin: vi.fn(),
  eliminarProductoAdmin: vi.fn()
}));

const productosPrueba = [
  {
    idProducto: 1,
    nombreProducto: 'Manzana Roja',
    precio: 1500,
    stock: 20,
    unidad: 'kg',
    imagen: '/img/manzana-roja.jpg',
    idCategoria: 1,
    nombreCategoria: 'Frutas'
  }
];

const categoriasPrueba = [
  {
    idCategoria: 1,
    nombreCategoria: 'Frutas'
  }
];

beforeEach(() => {
  vi.resetAllMocks();

  listarProductosAdmin.mockResolvedValue(productosPrueba);
  listarCategoriasAdmin.mockResolvedValue(categoriasPrueba);
  crearProductoAdmin.mockResolvedValue({});
  editarProductoAdmin.mockResolvedValue({});
  eliminarProductoAdmin.mockResolvedValue(undefined);
});

describe('Panel de administración', () => {

  // TEST 1: GET
  it('muestra los productos registrados', async () => {
    render(<Administracion />);

    expect(
      await screen.findByText('Manzana Roja')
    ).toBeInTheDocument();

    expect(listarProductosAdmin).toHaveBeenCalled();

    expect(
      screen.getByText('Administrador Prueba', {
        exact: false
      })
    ).toBeInTheDocument();
  });

  // TEST 2: POST
  it('permite crear un producto', async () => {
    render(<Administracion />);

    await screen.findByText('Manzana Roja');

    fireEvent.change(
      screen.getByLabelText('Nombre del producto'),
      { target: { value: 'Pera Verde' } }
    );

    fireEvent.change(
      screen.getByLabelText('Precio'),
      { target: { value: '2000' } }
    );

    fireEvent.change(
      screen.getByLabelText('Stock'),
      { target: { value: '15' } }
    );

    fireEvent.change(
      screen.getByLabelText('Categoría'),
      { target: { value: '1' } }
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Crear producto'
      })
    );

    await waitFor(() => {
      expect(crearProductoAdmin).toHaveBeenCalledWith(
        expect.objectContaining({
          nombreProducto: 'Pera Verde',
          precio: 2000,
          stock: 15,
          idCategoria: 1
        }),
        'jwt-de-prueba'
      );
    });
  });

  // TEST 3: PUT
  it('permite editar un producto', async () => {
    render(<Administracion />);

    await screen.findByText('Manzana Roja');

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Editar'
      })
    );

    fireEvent.change(
      screen.getByLabelText('Precio'),
      { target: { value: '2500' } }
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Guardar cambios'
      })
    );

    await waitFor(() => {
      expect(editarProductoAdmin).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          nombreProducto: 'Manzana Roja',
          precio: 2500
        }),
        'jwt-de-prueba'
      );
    });
  });

  // TEST 4: DELETE
  it('permite eliminar un producto', async () => {
    const confirmacion = vi.spyOn(window, 'confirm')
      .mockReturnValue(true);

    try {
      render(<Administracion />);

      await screen.findByText('Manzana Roja');

      fireEvent.click(
        screen.getByRole('button', {
          name: 'Eliminar'
        })
      );

      await waitFor(() => {
        expect(eliminarProductoAdmin)
          .toHaveBeenCalledWith(
            1,
            'jwt-de-prueba'
          );
      });
    } finally {
      confirmacion.mockRestore();
    }
  });

});
