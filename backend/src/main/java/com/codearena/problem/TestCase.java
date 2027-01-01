package com.codearena.problem;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "test_cases", indexes = {
        @Index(name = "idx_test_cases_problem", columnList = "problem_id")
})
public class TestCase {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "problem_id", nullable = false)
    private Problem problem;

    @Column(nullable = false, length = 2000)
    private String input;

    @Column(nullable = false, length = 2000)
    private String expectedOutput;

    @Column(length = 1000)
    private String explanation = "";

    @Column(nullable = false)
    private boolean hidden = false;

    @Column(nullable = false)
    private int sortOrder = 0;

    public UUID getId() { return id; }
    public Problem getProblem() { return problem; }
    public void setProblem(Problem problem) { this.problem = problem; }
    public String getInput() { return input; }
    public void setInput(String input) { this.input = input; }
    public String getExpectedOutput() { return expectedOutput; }
    public void setExpectedOutput(String expectedOutput) { this.expectedOutput = expectedOutput; }
    public String getExplanation() { return explanation; }
    public void setExplanation(String explanation) { this.explanation = explanation; }
    public boolean isHidden() { return hidden; }
    public void setHidden(boolean hidden) { this.hidden = hidden; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
}
