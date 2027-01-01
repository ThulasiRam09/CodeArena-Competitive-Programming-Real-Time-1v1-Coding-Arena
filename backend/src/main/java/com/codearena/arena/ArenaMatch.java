package com.codearena.arena;

import com.codearena.problem.Difficulty;
import com.codearena.problem.Problem;
import com.codearena.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "arena_matches", indexes = {
        @Index(name = "idx_arena_room_code", columnList = "roomCode", unique = true)
})
public class ArenaMatch {

    public enum MatchStatus { WAITING, ACTIVE, COMPLETED, CANCELLED }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 12)
    private String roomCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private MatchStatus status = MatchStatus.WAITING;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Difficulty difficulty = Difficulty.EASY;

    @Column(nullable = false, length = 24)
    private String mode = "1v1_DUEL";

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "problem_id", nullable = false)
    private Problem problem;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "host_user_id", nullable = false)
    private User hostUser;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "guest_user_id")
    private User guestUser;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "winner_user_id")
    private User winnerUser;

    @Column(nullable = false)
    private int hostSubmissions = 0;

    @Column(nullable = false)
    private int guestSubmissions = 0;

    @Column(nullable = false)
    private int durationSeconds = 900;

    @Column(nullable = false)
    private int ratingDelta = 0;

    @Column
    private Boolean privateRoom = true;

    @Column(length = 500)
    private String problemSlugsCsv;

    @Column(length = 80)
    private String roomName;

    private Instant startedAt;
    private Instant endedAt;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public UUID getId() { return id; }
    public String getRoomCode() { return roomCode; }
    public void setRoomCode(String roomCode) { this.roomCode = roomCode; }
    public MatchStatus getStatus() { return status; }
    public void setStatus(MatchStatus status) { this.status = status; }
    public Difficulty getDifficulty() { return difficulty; }
    public void setDifficulty(Difficulty difficulty) { this.difficulty = difficulty; }
    public String getMode() { return mode; }
    public void setMode(String mode) { this.mode = mode; }
    public Problem getProblem() { return problem; }
    public void setProblem(Problem problem) { this.problem = problem; }
    public User getHostUser() { return hostUser; }
    public void setHostUser(User hostUser) { this.hostUser = hostUser; }
    public User getGuestUser() { return guestUser; }
    public void setGuestUser(User guestUser) { this.guestUser = guestUser; }
    public User getWinnerUser() { return winnerUser; }
    public void setWinnerUser(User winnerUser) { this.winnerUser = winnerUser; }
    public int getHostSubmissions() { return hostSubmissions; }
    public void setHostSubmissions(int hostSubmissions) { this.hostSubmissions = hostSubmissions; }
    public int getGuestSubmissions() { return guestSubmissions; }
    public void setGuestSubmissions(int guestSubmissions) { this.guestSubmissions = guestSubmissions; }
    public int getDurationSeconds() { return durationSeconds; }
    public void setDurationSeconds(int durationSeconds) { this.durationSeconds = durationSeconds; }
    public int getRatingDelta() { return ratingDelta; }
    public void setRatingDelta(int ratingDelta) { this.ratingDelta = ratingDelta; }
    public boolean isPrivateRoom() { return privateRoom == null || privateRoom; }
    public void setPrivateRoom(Boolean privateRoom) { this.privateRoom = privateRoom; }
    public String getProblemSlugsCsv() { return problemSlugsCsv; }
    public void setProblemSlugsCsv(String problemSlugsCsv) { this.problemSlugsCsv = problemSlugsCsv; }
    public String getRoomName() { return roomName; }
    public void setRoomName(String roomName) { this.roomName = roomName; }
    public Instant getStartedAt() { return startedAt; }
    public void setStartedAt(Instant startedAt) { this.startedAt = startedAt; }
    public Instant getEndedAt() { return endedAt; }
    public void setEndedAt(Instant endedAt) { this.endedAt = endedAt; }
    public Instant getCreatedAt() { return createdAt; }
}
