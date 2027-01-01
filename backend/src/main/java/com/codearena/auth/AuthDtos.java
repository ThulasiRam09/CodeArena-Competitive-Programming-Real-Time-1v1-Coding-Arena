package com.codearena.auth;

import com.codearena.user.UserDto;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank @Size(min = 3, max = 32)
            @Pattern(regexp = "^[a-zA-Z0-9_.-]+$", message = "Username may only contain letters, numbers, _, ., or -")
            String username,
            @NotBlank @Size(min = 2, max = 80)
            String fullName,
            @NotBlank @Email @Size(max = 120)
            String email,
            @NotBlank @Size(min = 8, max = 100)
            String password,
            String preferredLanguage,
            String experienceLevel
    ) {}

    public record LoginRequest(
            @NotBlank @Email
            String email,
            @NotBlank
            String password
    ) {}

    public record RefreshRequest(
            @NotBlank
            String refreshToken
    ) {}

    public record AuthResponse(
            String accessToken,
            String refreshToken,
            long expiresInMs,
            UserDto user
    ) {}
}
