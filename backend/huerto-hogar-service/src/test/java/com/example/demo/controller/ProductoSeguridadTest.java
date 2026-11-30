package com.example.demo.controller;

import com.example.demo.config.SecurityConfig;
import com.example.demo.dto.ProductoRequest;
import com.example.demo.dto.ProductoResponse;
import com.example.demo.services.ProductoService;

import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;

import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;

import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ProductoController.class)
@Import(SecurityConfig.class)
class ProductoSeguridadTest {

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private ProductoService productoService;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    private static final String PRODUCTO = """
        {
          "nombreProducto": "Manzana Roja",
          "precio": 1500,
          "unidad": "kg",
          "stock": 25,
          "imagen": "/img/manzana-roja.jpg",
          "idCategoria": 1
        }
        """;

    // TEST 1: GET público
    @Test
    void visitantePuedeConsultarProductos() throws Exception {

        when(productoService.listar())
            .thenReturn(List.of());

        mvc.perform(get("/api/productos"))
            .andExpect(status().isOk());
    }

    // TEST 2: POST sin autenticación
    @Test
    void visitanteNoPuedeCrearProductos() throws Exception {

        mvc.perform(
            post("/api/productos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(PRODUCTO)
        )
        .andExpect(status().isUnauthorized());
    }

    // TEST 3: POST con rol CLIENTE
    @Test
    void clienteNoPuedeCrearProductos() throws Exception {

        mvc.perform(
            post("/api/productos")
                .with(jwt().authorities(
                    new SimpleGrantedAuthority("ROLE_CLIENTE")
                ))
                .contentType(MediaType.APPLICATION_JSON)
                .content(PRODUCTO)
        )
        .andExpect(status().isForbidden());
    }

    // TEST 4: POST con rol ADMIN
    @Test
    void adminPuedeCrearProductos() throws Exception {

        ProductoResponse respuesta = new ProductoResponse(
            1,
            "Manzana Roja",
            new BigDecimal("1500"),
            "kg",
            25,
            "/img/manzana-roja.jpg",
            1,
            "Frutas"
        );

        when(productoService.crear(any(ProductoRequest.class)))
            .thenReturn(respuesta);

        mvc.perform(
            post("/api/productos")
                .with(jwt().authorities(
                    new SimpleGrantedAuthority("ROLE_ADMIN")
                ))
                .contentType(MediaType.APPLICATION_JSON)
                .content(PRODUCTO)
        )
        .andExpect(status().isCreated());
    }
}
