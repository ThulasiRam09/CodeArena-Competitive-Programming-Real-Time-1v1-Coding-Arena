package com.codearena.problem;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "problems", indexes = {
        @Index(name = "idx_problems_slug", columnList = "slug", unique = true),
        @Index(name = "idx_problems_difficulty", columnList = "difficulty"),
        @Index(name = "idx_problems_number", columnList = "problemNumber", unique = true)
})
public class Problem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true)
    private int problemNumber;

    @Column(nullable = false, unique = true, length = 120)
    private String slug;

    @Column(nullable = false, length = 160)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Difficulty difficulty;

    @Column(nullable = false, length = 4000)
    private String description;

    @Column(nullable = false, length = 1000)
    private String inputFormat;

    @Column(nullable = false, length = 1000)
    private String outputFormat;

    @Column(nullable = false, length = 1000)
    private String constraints;

    @Column(nullable = false, length = 1000)
    private String hints = "";

    @Column(length = 4000)
    private String editorial = "";

    @Column(length = 4000)
    private String starterCodeJson;

    @Column(nullable = false, length = 500)
    private String topicsCsv;

    @Column(length = 240)
    private String companiesCsv = "";

    @Column(nullable = false)
    private int timeLimitMs = 2000;

    @Column(nullable = false)
    private int memoryLimitMb = 256;

    @Column(nullable = false)
    private int totalSubmissions = 0;

    @Column(nullable = false)
    private int acceptedSubmissions = 0;

    @Column(nullable = false)
    private int points = 100;

    @OneToMany(mappedBy = "problem", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<TestCase> testCases = new ArrayList<>();

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public UUID getId() { return id; }
    public int getProblemNumber() { return problemNumber; }
    public void setProblemNumber(int problemNumber) { this.problemNumber = problemNumber; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public Difficulty getDifficulty() { return difficulty; }
    public void setDifficulty(Difficulty difficulty) { this.difficulty = difficulty; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getInputFormat() { return inputFormat; }
    public void setInputFormat(String inputFormat) { this.inputFormat = inputFormat; }
    public String getOutputFormat() { return outputFormat; }
    public void setOutputFormat(String outputFormat) { this.outputFormat = outputFormat; }
    public String getConstraints() { return constraints; }
    public void setConstraints(String constraints) { this.constraints = constraints; }
    public String getHints() { return hints; }
    public void setHints(String hints) { this.hints = hints; }
    public String getEditorial() { return editorial; }
    public void setEditorial(String editorial) { this.editorial = editorial; }
    public String getStarterCodeJson() { return starterCodeJson; }
    public void setStarterCodeJson(String starterCodeJson) { this.starterCodeJson = starterCodeJson; }
    public String getTopicsCsv() { return topicsCsv; }
    public void setTopicsCsv(String topicsCsv) { this.topicsCsv = topicsCsv; }
    public String getCompaniesCsv() { return companiesCsv; }
    public void setCompaniesCsv(String companiesCsv) { this.companiesCsv = companiesCsv; }
    public int getTimeLimitMs() { return timeLimitMs; }
    public void setTimeLimitMs(int timeLimitMs) { this.timeLimitMs = timeLimitMs; }
    public int getMemoryLimitMb() { return memoryLimitMb; }
    public void setMemoryLimitMb(int memoryLimitMb) { this.memoryLimitMb = memoryLimitMb; }
    public int getTotalSubmissions() { return totalSubmissions; }
    public void setTotalSubmissions(int totalSubmissions) { this.totalSubmissions = totalSubmissions; }
    public int getAcceptedSubmissions() { return acceptedSubmissions; }
    public void setAcceptedSubmissions(int acceptedSubmissions) { this.acceptedSubmissions = acceptedSubmissions; }
    public int getPoints() { return points; }
    public void setPoints(int points) { this.points = points; }
    public List<TestCase> getTestCases() { return testCases; }
    public Instant getCreatedAt() { return createdAt; }

    public double getAcceptanceRate() {
        if (totalSubmissions == 0) return 0.0;
        return Math.round((acceptedSubmissions * 1000.0) / totalSubmissions) / 10.0;
    }

    public List<String> getTopicsList() {
        if (topicsCsv == null || topicsCsv.isBlank()) return List.of();
        return List.of(topicsCsv.split(",")).stream().map(String::trim).filter(s -> !s.isEmpty()).toList();
    }

    public List<String> getCompaniesList() {
        if (companiesCsv == null || companiesCsv.isBlank()) return List.of();
        return List.of(companiesCsv.split(",")).stream().map(String::trim).filter(s -> !s.isEmpty()).toList();
    }
}
