package com.codearena.arena;

import com.codearena.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "room_participants", uniqueConstraints = {
        @UniqueConstraint(name = "uk_room_participant", columnNames = {"match_id", "user_id"})
})
public class RoomParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "match_id", nullable = false)
    private ArenaMatch match;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private int score = 0;

    @Column(nullable = false)
    private int problemsSolved = 0;

    @Column(nullable = false)
    private int submissionsCount = 0;

    @Column(length = 500)
    private String solvedSlugsCsv = "";

    @Column(nullable = false, updatable = false)
    private Instant joinedAt = Instant.now();

    private Instant lastSolvedAt;

    public UUID getId() { return id; }
    public ArenaMatch getMatch() { return match; }
    public void setMatch(ArenaMatch match) { this.match = match; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public int getScore() { return score; }
    public void setScore(int score) { this.score = score; }
    public int getProblemsSolved() { return problemsSolved; }
    public void setProblemsSolved(int problemsSolved) { this.problemsSolved = problemsSolved; }
    public int getSubmissionsCount() { return submissionsCount; }
    public void setSubmissionsCount(int submissionsCount) { this.submissionsCount = submissionsCount; }
    public String getSolvedSlugsCsv() { return solvedSlugsCsv == null ? "" : solvedSlugsCsv; }
    public void setSolvedSlugsCsv(String solvedSlugsCsv) { this.solvedSlugsCsv = solvedSlugsCsv; }
    public Instant getJoinedAt() { return joinedAt; }
    public Instant getLastSolvedAt() { return lastSolvedAt; }
    public void setLastSolvedAt(Instant lastSolvedAt) { this.lastSolvedAt = lastSolvedAt; }
}
