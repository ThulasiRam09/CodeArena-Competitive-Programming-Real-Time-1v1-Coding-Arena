package com.codearena.user;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "users", indexes = {
        @Index(name = "idx_users_email", columnList = "email", unique = true),
        @Index(name = "idx_users_username", columnList = "username", unique = true),
        @Index(name = "idx_users_rating", columnList = "rating")
})
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 32)
    private String username;

    @Column(nullable = false, length = 80)
    private String fullName;

    @Column(nullable = false, unique = true, length = 120)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Role role = Role.USER;

    @Column(nullable = false)
    private boolean suspended = false;

    @Column(nullable = false)
    private int rating = 1200;

    @Column(nullable = false)
    private int xp = 0;

    @Column(nullable = false)
    private int duelWins = 0;

    @Column(nullable = false)
    private int duelMatches = 0;

    @Column(length = 40)
    private String preferredLanguage = "java";

    @Column(length = 40)
    private String experienceLevel = "Intermediate";

    @Column(length = 240)
    private String bio = "";

    @Column(length = 64)
    private String country = "Global";

    @Column(length = 120)
    private String university = "";

    @Column(nullable = false)
    private boolean publicProfile = true;

    @Column(length = 512)
    private String avatarUrl;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public UUID getId() { return id; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    public boolean isSuspended() { return suspended; }
    public void setSuspended(boolean suspended) { this.suspended = suspended; }
    public int getRating() { return rating; }
    public void setRating(int rating) { this.rating = rating; }
    public int getXp() { return xp; }
    public void setXp(int xp) { this.xp = xp; }
    public int getDuelWins() { return duelWins; }
    public void setDuelWins(int duelWins) { this.duelWins = duelWins; }
    public int getDuelMatches() { return duelMatches; }
    public void setDuelMatches(int duelMatches) { this.duelMatches = duelMatches; }
    public String getPreferredLanguage() { return preferredLanguage; }
    public void setPreferredLanguage(String preferredLanguage) { this.preferredLanguage = preferredLanguage; }
    public String getExperienceLevel() { return experienceLevel; }
    public void setExperienceLevel(String experienceLevel) { this.experienceLevel = experienceLevel; }
    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }
    public String getUniversity() { return university; }
    public void setUniversity(String university) { this.university = university; }
    public boolean isPublicProfile() { return publicProfile; }
    public void setPublicProfile(boolean publicProfile) { this.publicProfile = publicProfile; }
    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    public Instant getCreatedAt() { return createdAt; }

    public int getLevel() {
        return Math.max(1, (xp / 250) + 1);
    }
}
