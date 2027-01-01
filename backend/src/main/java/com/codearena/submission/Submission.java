package com.codearena.submission;

import com.codearena.problem.Problem;
import com.codearena.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "submissions", indexes = {
        @Index(name = "idx_submissions_user", columnList = "user_id"),
        @Index(name = "idx_submissions_problem", columnList = "problem_id"),
        @Index(name = "idx_submissions_created", columnList = "submittedAt")
})
public class Submission {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "problem_id", nullable = false)
    private Problem problem;

    @Column(nullable = false, length = 32)
    private String language;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String sourceCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private Verdict verdict = Verdict.PENDING;

    @Column(nullable = false)
    private int passedTests = 0;

    @Column(nullable = false)
    private int totalTests = 0;

    @Column(nullable = false)
    private int runtimeMs = 0;

    @Column(nullable = false)
    private int memoryKb = 0;

    @Column(length = 2000)
    private String errorOutput = "";

    @Column(nullable = false)
    private boolean runOnly = false;

    @Column(nullable = false, updatable = false)
    private Instant submittedAt = Instant.now();

    public UUID getId() { return id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public Problem getProblem() { return problem; }
    public void setProblem(Problem problem) { this.problem = problem; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public String getSourceCode() { return sourceCode; }
    public void setSourceCode(String sourceCode) { this.sourceCode = sourceCode; }
    public Verdict getVerdict() { return verdict; }
    public void setVerdict(Verdict verdict) { this.verdict = verdict; }
    public int getPassedTests() { return passedTests; }
    public void setPassedTests(int passedTests) { this.passedTests = passedTests; }
    public int getTotalTests() { return totalTests; }
    public void setTotalTests(int totalTests) { this.totalTests = totalTests; }
    public int getRuntimeMs() { return runtimeMs; }
    public void setRuntimeMs(int runtimeMs) { this.runtimeMs = runtimeMs; }
    public int getMemoryKb() { return memoryKb; }
    public void setMemoryKb(int memoryKb) { this.memoryKb = memoryKb; }
    public String getErrorOutput() { return errorOutput; }
    public void setErrorOutput(String errorOutput) { this.errorOutput = errorOutput; }
    public boolean isRunOnly() { return runOnly; }
    public void setRunOnly(boolean runOnly) { this.runOnly = runOnly; }
    public Instant getSubmittedAt() { return submittedAt; }
}
