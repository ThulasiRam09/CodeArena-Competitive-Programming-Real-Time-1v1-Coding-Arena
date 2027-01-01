package com.codearena.problem;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface ProblemReactionRepository extends JpaRepository<ProblemReaction, UUID> {
    Optional<ProblemReaction> findByUserIdAndProblemId(UUID userId, UUID problemId);
    long countByProblemIdAndReaction(UUID problemId, String reaction);
}
