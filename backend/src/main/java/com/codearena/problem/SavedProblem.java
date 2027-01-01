package com.codearena.problem;

import com.codearena.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "saved_problems", uniqueConstraints = {
        @UniqueConstraint(name = "uk_saved_user_problem", columnNames = {"user_id", "problem_id"})
})
public class SavedProblem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "problem_id", nullable = false)
    private Problem problem;

    @Column
    private Boolean bookmarked = true;

    @Column
    private Boolean inRevisionList = false;

    @Column(nullable = false, updatable = false)
    private Instant savedAt = Instant.now();

    public UUID getId() { return id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public Problem getProblem() { return problem; }
    public void setProblem(Problem problem) { this.problem = problem; }
    public boolean isBookmarked() { return bookmarked == null || bookmarked; }
    public void setBookmarked(Boolean bookmarked) { this.bookmarked = bookmarked; }
    public boolean isInRevisionList() { return Boolean.TRUE.equals(inRevisionList); }
    public void setInRevisionList(Boolean inRevisionList) { this.inRevisionList = inRevisionList; }
    public Instant getSavedAt() { return savedAt; }
}
