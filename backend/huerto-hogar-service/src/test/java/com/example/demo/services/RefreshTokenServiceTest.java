
package com.example.demo.services;

import com.example.demo.models.entities.RefreshToken;
import com.example.demo.models.entities.Rol;
import com.example.demo.models.entities.Usuario;
import com.example.demo.repositories.RefreshTokenRepository;
import com.example.demo.repositories.UsuarioRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceTest {

    @Mock
    private RefreshTokenRepository tokenRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private RefreshTokenService refreshTokenService;

    private Usuario crearUsuario() {
        Usuario usuario = new Usuario();

        usuario.setId(1);
        usuario.setNombre("Usuario Prueba");
        usuario.setEmail("prueba@huertohogar.cl");
        usuario.setRol(Rol.CLIENTE);

        return usuario;
    }

    // TEST 1: Crear sesión
    @Test
    void creaSesionYGuardaSoloElHash() {

        Usuario usuario = crearUsuario();

        when(usuarioRepository.findById(1))
            .thenReturn(Optional.of(usuario));

        String token = refreshTokenService.crearSesion(1);

        ArgumentCaptor<RefreshToken> captor =
            ArgumentCaptor.forClass(RefreshToken.class);

        verify(tokenRepository).save(captor.capture());

        RefreshToken guardado = captor.getValue();

        assertNotNull(token);
        assertFalse(token.isBlank());

        // Nunca guardar el token original
        assertNotEquals(token, guardado.getTokenHash());

        // SHA-256 expresado en hexadecimal
        assertEquals(64, guardado.getTokenHash().length());

        assertEquals(usuario, guardado.getUsuario());
        assertFalse(guardado.isRevocado());
        assertTrue(
            guardado.getFechaExpiracion()
                .isAfter(Instant.now())
        );
    }

    // TEST 2: Token vacío
    @Test
    void rechazaRenovacionSinToken() {

        ResponseStatusException error = assertThrows(
            ResponseStatusException.class,
            () -> refreshTokenService.renovar("")
        );

        assertEquals(401, error.getStatusCode().value());

        verifyNoInteractions(tokenRepository);
    }

    // TEST 3: Token revocado
    @Test
    void revocaFamiliaSiReutilizanToken() {

        RefreshToken anterior = new RefreshToken();

        anterior.setFamiliaId("familia-prueba");
        anterior.setRevocado(true);
        anterior.setFechaExpiracion(
            Instant.now().plus(1, ChronoUnit.DAYS)
        );

        when(tokenRepository.findByTokenHash(any(String.class)))
            .thenReturn(Optional.of(anterior));

        ResponseStatusException error = assertThrows(
            ResponseStatusException.class,
            () -> refreshTokenService.renovar("token-antiguo")
        );

        assertEquals(401, error.getStatusCode().value());

        verify(tokenRepository)
            .revocarFamilia("familia-prueba");
    }

    // TEST 4: Rotación correcta
    @Test
    void renuevaTokenValido() {

        Usuario usuario = crearUsuario();

        RefreshToken anterior = new RefreshToken();
        anterior.setUsuario(usuario);
        anterior.setFamiliaId("familia-prueba");
        anterior.setRevocado(false);
        anterior.setFechaExpiracion(
            Instant.now().plus(1, ChronoUnit.DAYS)
        );

        when(tokenRepository.findByTokenHash(any(String.class)))
            .thenReturn(Optional.of(anterior));

        when(jwtService.generarToken(usuario))
            .thenReturn("nuevo-jwt-prueba");

        RefreshTokenService.Renovacion resultado =
            refreshTokenService.renovar("token-anterior");

        assertTrue(anterior.isRevocado());

        assertNotEquals(
            "token-anterior",
            resultado.refreshToken()
        );

        assertEquals(
            "nuevo-jwt-prueba",
            resultado.accessToken()
        );

        assertEquals("CLIENTE", resultado.rol());

        // Se guarda el token anterior revocado
        // y también el nuevo token.
        verify(tokenRepository, times(2))
            .save(any(RefreshToken.class));
    }
}
