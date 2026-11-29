package com.example.demo.controller;

import com.example.demo.dto.LoginRequest;
import com.example.demo.dto.LoginResponse;
import com.example.demo.dto.RegistroRequest;
import com.example.demo.dto.RegistroResponse;

import com.example.demo.services.UsuarioService;
import com.example.demo.services.RefreshTokenService;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.security.web.csrf.CsrfToken;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final String COOKIE = "hh_refresh";

    private final UsuarioService usuarioService;
    private final RefreshTokenService refreshTokenService;

    @Value("${security.cookie.secure:false}")
    private boolean cookieSecure;

    public AuthController(
            UsuarioService usuarioService,
            RefreshTokenService refreshTokenService) {

        this.usuarioService = usuarioService;
        this.refreshTokenService = refreshTokenService;
    }

    // Registro
    @PostMapping("/registro")
    @ResponseStatus(HttpStatus.CREATED)
    public RegistroResponse registrar(
            @Valid @RequestBody RegistroRequest request) {

        return usuarioService.registrar(request);
    }

    // Inicio de sesión
    @PostMapping("/login")
    public LoginResponse login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse response) {

        LoginResponse datos =
            usuarioService.iniciarSesion(request);

        String refreshToken =
            refreshTokenService.crearSesion(datos.id());

        escribirCookie(
            response,
            refreshToken,
            Duration.ofDays(7)
        );

        return datos;
    }

    // Obtener token CSRF
    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken csrfToken) {
        return Map.of("token", csrfToken.getToken());
    }

    // Renovar sesión
    @PostMapping("/refresh")
    public LoginResponse refresh(
            @CookieValue(
                value = COOKIE,
                required = false
            ) String refreshToken,
            HttpServletResponse response) {

        try {
            RefreshTokenService.Renovacion datos =
                refreshTokenService.renovar(refreshToken);

            escribirCookie(
                response,
                datos.refreshToken(),
                Duration.ofDays(7)
            );

            return new LoginResponse(
                datos.id(),
                datos.nombre(),
                datos.email(),
                datos.rol(),
                datos.accessToken(),
                "Bearer"
            );

        } catch (ResponseStatusException ex) {
            eliminarCookie(response);
            throw ex;
        }
    }

    // Cerrar sesión
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(
            @CookieValue(
                value = COOKIE,
                required = false
            ) String refreshToken,
            HttpServletResponse response) {

        refreshTokenService.cerrarSesion(refreshToken);
        eliminarCookie(response);
    }

    // Crear cookie HttpOnly
    private void escribirCookie(
            HttpServletResponse response,
            String valor,
            Duration duracion) {

        ResponseCookie cookie = ResponseCookie
            .from(COOKIE, valor)
            .httpOnly(true)
            .secure(cookieSecure)
            .sameSite("Lax")
            .path("/api/auth")
            .maxAge(duracion)
            .build();

        response.addHeader(
            HttpHeaders.SET_COOKIE,
            cookie.toString()
        );
    }

    // Eliminar cookie
    private void eliminarCookie(
            HttpServletResponse response) {

        escribirCookie(response, "", Duration.ZERO);
    }
}
