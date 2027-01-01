package com.codearena.user;

import java.time.Instant;
import java.util.UUID;

public record UserDto(
        UUID id,
        String username,
        String fullName,
        String email,
        Role role,
        int rating,
        int xp,
        int level,
        int duelWins,
        int duelMatches,
        String preferredLanguage,
        String experienceLevel,
        String bio,
        String country,
        String university,
        String avatarUrl,
        boolean publicProfile,
        boolean suspended,
        Instant createdAt
) {
    public static UserDto fromPrivate(User u) {
        return new UserDto(
                u.getId(), u.getUsername(), u.getFullName(), u.getEmail(), u.getRole(),
                u.getRating(), u.getXp(), u.getLevel(), u.getDuelWins(), u.getDuelMatches(),
                u.getPreferredLanguage(), u.getExperienceLevel(), u.getBio(),
                u.getCountry(), u.getUniversity(), u.getAvatarUrl(),
                u.isPublicProfile(), u.isSuspended(), u.getCreatedAt()
        );
    }

    public static UserDto fromPublic(User u) {
        return new UserDto(
                u.getId(), u.getUsername(), u.getFullName(), null, u.getRole(),
                u.getRating(), u.getXp(), u.getLevel(), u.getDuelWins(), u.getDuelMatches(),
                u.getPreferredLanguage(), u.getExperienceLevel(), u.getBio(),
                u.getCountry(), u.getUniversity(), u.getAvatarUrl(),
                u.isPublicProfile(), u.isSuspended(), u.getCreatedAt()
        );
    }

    public static UserDto fromMinimal(User u) {
        return new UserDto(
                u.getId(), u.getUsername(), u.getFullName(), null, u.getRole(),
                0, 0, 1, 0, 0,
                "", "", "",
                "", "", u.getAvatarUrl(),
                u.isPublicProfile(), u.isSuspended(), u.getCreatedAt()
        );
    }
}
