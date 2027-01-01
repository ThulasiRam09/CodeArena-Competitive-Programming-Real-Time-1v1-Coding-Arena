package com.codearena.contest;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ContestSubmissionRepository extends JpaRepository<ContestSubmission, UUID> {
    boolean existsByContestIdAndProblemIdAndUserIdAndAcceptedTrue(UUID contestId, UUID problemId, UUID userId);
    long countByContestIdAndProblemIdAndUserIdAndAcceptedFalse(UUID contestId, UUID problemId, UUID userId);
    List<ContestSubmission> findByContestIdAndUserId(UUID contestId, UUID userId);
}
