package com.codearena.contest;

import com.codearena.problem.Problem;
import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "contest_problems", uniqueConstraints = {
        @UniqueConstraint(name = "uk_contest_problem", columnNames = {"contest_id", "problem_id"})
})
public class ContestProblem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "contest_id", nullable = false)
    private Contest contest;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "problem_id", nullable = false)
    private Problem problem;

    @Column(nullable = false)
    private int orderIndex = 0;

    @Column(nullable = false)
    private int points = 100;

    public UUID getId() { return id; }
    public Contest getContest() { return contest; }
    public void setContest(Contest contest) { this.contest = contest; }
    public Problem getProblem() { return problem; }
    public void setProblem(Problem problem) { this.problem = problem; }
    public int getOrderIndex() { return orderIndex; }
    public void setOrderIndex(int orderIndex) { this.orderIndex = orderIndex; }
    public int getPoints() { return points; }
    public void setPoints(int points) { this.points = points; }
}
