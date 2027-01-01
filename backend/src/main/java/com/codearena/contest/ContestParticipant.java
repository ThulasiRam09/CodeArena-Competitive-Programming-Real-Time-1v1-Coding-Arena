package com.codearena.contest;

import com.codearena.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "contest_participants", uniqueConstraints = {
        @UniqueConstraint(name = "uk_contest_user", columnNames = {"contest_id", "user_id"})
})
public class ContestParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "contest_id", nullable = false)
    private Contest contest;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private int score = 0;

    @Column(nullable = false)
    private int penaltyMinutes = 0;

    @Column
    private Integer solvedCount = 0;

    @Column(nullable = false)
    private Instant registeredAt = Instant.now();

    public UUID getId() { return id; }
    public Contest getContest() { return contest; }
    public void setContest(Contest contest) { this.contest = contest; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public int getScore() { return score; }
    public void setScore(int score) { this.score = score; }
    public int getPenaltyMinutes() { return penaltyMinutes; }
    public void setPenaltyMinutes(int penaltyMinutes) { this.penaltyMinutes = penaltyMinutes; }
    public int getSolvedCount() { return solvedCount == null ? 0 : solvedCount; }
    public void setSolvedCount(Integer solvedCount) { this.solvedCount = solvedCount; }
    public Instant getRegisteredAt() { return registeredAt; }
}
