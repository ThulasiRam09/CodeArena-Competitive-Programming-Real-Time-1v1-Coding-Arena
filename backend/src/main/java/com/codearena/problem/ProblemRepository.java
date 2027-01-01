package com.codearena.problem;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProblemRepository extends JpaRepository<Problem, UUID>, JpaSpecificationExecutor<Problem> {
    Optional<Problem> findBySlug(String slug);
    Optional<Problem> findByProblemNumber(int problemNumber);
    boolean existsBySlug(String slug);
    List<Problem> findByDifficulty(Difficulty difficulty);
    List<Problem> findTop20ByTitleContainingIgnoreCaseOrTopicsCsvContainingIgnoreCase(String title, String topic);
}
