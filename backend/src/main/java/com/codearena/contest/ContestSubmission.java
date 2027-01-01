package com.codearena.contest;

import com.codearena.problem.Problem;
import com.codearena.submission.Submission;
import com.codearena.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "contest_submissions", indexes = {
        @Index(name = "idx_csub_contest_user", columnList = "contest_id,user_id")
})
public class ContestSubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "contest_id", nullable = false)
    private Contest contest;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "problem_id", nullable = false)
    private Problem problem;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "submission_id", nullable = false)
    private Submission submission;

    @Column(nullable = false)
    private boolean accepted = false;

    @Column(nullable = false)
    private int penaltyMinutes = 0;

    @Column(nullable = false, updatable = false)
    private Instant submittedAt = Instant.now();

    public UUID getId() { return id; }
    public Contest getContest() { return contest; }
    public void setContest(Contest contest) { this.contest = contest; }
    public Problem getProblem() { return problem; }
    public void setProblem(Problem problem) { this.problem = problem; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public Submission getSubmission() { return submission; }
    public void setSubmission(Submission submission) { this.submission = submission; }
    public boolean isAccepted() { return accepted; }
    public void setAccepted(boolean accepted) { this.accepted = accepted; }
    public int getPenaltyMinutes() { return penaltyMinutes; }
    public void setPenaltyMinutes(int penaltyMinutes) { this.penaltyMinutes = penaltyMinutes; }
    public Instant getSubmittedAt() { return submittedAt; }
}
