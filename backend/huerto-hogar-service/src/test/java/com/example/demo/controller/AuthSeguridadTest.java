package com.example.demo.controller;

import com.example.demo.config.SecurityConfig;
import com.example.demo.services.UsuarioService;
import com.example.demo.services.RefreshTokenService;

import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;

import org.springframework.security.oauth2.jwt.JwtDecoder;

import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import org.springframework.web.server.ResponseStatusException;

import static org.hamcrest.Matchers.containsString;

import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.*;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.example.demo.dto.LoginRequest;
import com.example.demo.dto.LoginResponse;
import org.springframework.http.MediaType;
import static org.mockito.ArgumentMatchers.any;

@WebMvcTest(AuthController.class)
@Import(SecurityConfig.class)
class AuthSeguridadTest {

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private UsuarioService usuarioService;

    @MockitoBean
    private RefreshTokenService refreshTokenService;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    // TEST 1: Obtener CSRF públicamente
    @Test
    void permiteObtenerTokenCsrf() throws Exception {

        mvc.perform(get("/api/auth/csrf"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty());
    }

    // TEST 2: Renovación sin CSRF
    @Test
    void rechazaRefreshSinCsrf() throws Exception {

        mvc.perform(post("/api/auth/refresh"))
            .andExpect(status().isForbidden());

        verifyNoInteractions(refreshTokenService);
    }

    // TEST 3: Renovación con CSRF inválido
    @Test
    void rechazaRefreshConCsrfInvalido() throws Exception {

        mvc.perform(
            post("/api/auth/refresh")
                .with(csrf().useInvalidToken())
        )
        .andExpect(status().isForbidden());

        verifyNoInteractions(refreshTokenService);
    }

    // TEST 4: CSRF válido, pero sin cookie de sesión
    @Test
    void rechazaRefreshSinCookie() throws Exception {

        when(refreshTokenService.renovar(isNull()))
            .thenThrow(new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Token no proporcionado"
            ));

        mvc.perform(
            post("/api/auth/refresh")
                .with(csrf())
        )
        .andExpect(status().isUnauthorized());
    }

    // TEST 5: Logout sin CSRF
    @Test
    void rechazaLogoutSinCsrf() throws Exception {

        mvc.perform(post("/api/auth/logout"))
            .andExpect(status().isForbidden());

        verifyNoInteractions(refreshTokenService);
    }

    // TEST 6: Logout correcto
    @Test
    void permiteLogoutConCsrf() throws Exception {

        mvc.perform(
            post("/api/auth/logout")
                .with(csrf())
                .cookie(new Cookie(
                    "hh_refresh",
                    "token-prueba"
                ))
        )
        .andExpect(status().isNoContent())
        .andExpect(
            header().string(
                HttpHeaders.SET_COOKIE,
                containsString("Max-Age=0")
            )
        );

        verify(refreshTokenService)
            .cerrarSesion("token-prueba");
    }
}
