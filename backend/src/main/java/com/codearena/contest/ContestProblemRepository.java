package com.codearena.contest;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ContestProblemRepository extends JpaRepository<ContestProblem, UUID> {
    List<ContestProblem> findByContestIdOrderByOrderIndexAsc(UUID contestId);
    Optional<ContestProblem> findByContestIdAndProblemId(UUID contestId, UUID problemId);
    long countByContestId(UUID contestId);
}
