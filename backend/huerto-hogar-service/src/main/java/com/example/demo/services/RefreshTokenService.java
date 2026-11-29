package com.example.demo.services;

import com.example.demo.models.entities.RefreshToken;
import com.example.demo.models.entities.Usuario;
import com.example.demo.repositories.RefreshTokenRepository;
import com.example.demo.repositories.UsuarioRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class RefreshTokenService {

    private final RefreshTokenRepository tokenRepository;
    private final UsuarioRepository usuarioRepository;
    private final JwtService jwtService;

    private final SecureRandom secureRandom = new SecureRandom();

    
    public RefreshTokenService(
            RefreshTokenRepository tokenRepository,
            UsuarioRepository usuarioRepository,
            JwtService jwtService) {

        this.tokenRepository = tokenRepository;
        this.usuarioRepository = usuarioRepository;
        this.jwtService = jwtService;
    }


    // Datos que devolveremos al renovar una sesión
    
    public record Renovacion(
        Integer id,
        String nombre,
        String email,
        String rol,
        String refreshToken,
        String accessToken
    ) {}


    // Crear una nueva sesión
    @Transactional
    public String crearSesion(Integer usuarioId) {

        Usuario usuario = usuarioRepository.findById(usuarioId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Usuario no encontrado"
            ));

        String familiaId = UUID.randomUUID().toString();

        return guardarNuevoToken(usuario, familiaId);
    }

    // Renovar y rotar un refresh token
    @Transactional(noRollbackFor = ResponseStatusException.class)
    public Renovacion renovar(String valorToken) {

        if (valorToken == null || valorToken.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Token no proporcionado"
            );
        }

        String hash = calcularHash(valorToken);

        RefreshToken anterior = tokenRepository
            .findByTokenHash(hash)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Token inválido"
            ));

        // Detectar tokens revocados o vencidos
        if (anterior.isRevocado() ||
            !anterior.getFechaExpiracion().isAfter(Instant.now())) {

            tokenRepository.revocarFamilia(
                anterior.getFamiliaId()
            );

            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "La sesión ya no es válida"
            );
        }

        // Invalidar el token anterior
        anterior.setRevocado(true);
        tokenRepository.save(anterior);

        Usuario usuario = anterior.getUsuario();

        // Crear un nuevo token de la misma sesión
        String nuevoToken = guardarNuevoToken(
            usuario,
            anterior.getFamiliaId()
        );

        return new Renovacion(
            usuario.getId(),
            usuario.getNombre(),
            usuario.getEmail(),
            usuario.getRol().name(),
            nuevoToken,
            jwtService.generarToken(usuario)
        );

    }

    // Cerrar y revocar una sesión
    @Transactional
    public void cerrarSesion(String valorToken) {

        if (valorToken == null || valorToken.isBlank()) {
            return;
        }

        tokenRepository
            .findByTokenHash(calcularHash(valorToken))
            .ifPresent(token ->
                tokenRepository.revocarFamilia(
                    token.getFamiliaId()
                )
            );
    }

    // Guardar un nuevo token en MySQL
    private String guardarNuevoToken(
            Usuario usuario,
            String familiaId) {

        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);

        String valor = Base64.getUrlEncoder()
            .withoutPadding()
            .encodeToString(bytes);

        RefreshToken token = new RefreshToken();

        token.setUsuario(usuario);
        token.setTokenHash(calcularHash(valor));
        token.setFamiliaId(familiaId);
        token.setFechaExpiracion(
            Instant.now().plus(7, ChronoUnit.DAYS)
        );
        token.setRevocado(false);

        tokenRepository.save(token);

        return valor;
    }

    // Calcular SHA-256
    private String calcularHash(String valor) {
        try {
            MessageDigest digest =
                MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                valor.getBytes(StandardCharsets.UTF_8)
            );

            return HexFormat.of().formatHex(hash);

        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(
                "No se pudo calcular el hash",
                e
            );
        }
    }
}

