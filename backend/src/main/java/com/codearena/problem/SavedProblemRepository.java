package com.codearena.problem;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SavedProblemRepository extends JpaRepository<SavedProblem, UUID> {
    Optional<SavedProblem> findByUserIdAndProblemId(UUID userId, UUID problemId);
    List<SavedProblem> findByUserId(UUID userId);
    void deleteByUserIdAndProblemId(UUID userId, UUID problemId);
}
