package com.codearena.problem;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface ProblemNoteRepository extends JpaRepository<ProblemNote, UUID> {
    Optional<ProblemNote> findByUserIdAndProblemId(UUID userId, UUID problemId);
}
