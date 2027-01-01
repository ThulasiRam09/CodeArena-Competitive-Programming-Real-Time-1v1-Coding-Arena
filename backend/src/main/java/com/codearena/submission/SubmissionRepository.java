package com.codearena.submission;

import com.codearena.problem.Difficulty;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface SubmissionRepository extends JpaRepository<Submission, UUID>, JpaSpecificationExecutor<Submission> {
    List<Submission> findTop20ByUserIdOrderBySubmittedAtDesc(UUID userId);
    List<Submission> findTop20ByUserIdAndRunOnlyFalseOrderBySubmittedAtDesc(UUID userId);
    List<Submission> findTop20ByUserIdAndProblemIdOrderBySubmittedAtDesc(UUID userId, UUID problemId);
    List<Submission> findTop20ByUserIdAndProblemIdAndRunOnlyFalseOrderBySubmittedAtDesc(UUID userId, UUID problemId);
    long countByUserId(UUID userId);
    long countByUserIdAndVerdict(UUID userId, Verdict verdict);
    long countByUserIdAndVerdictAndRunOnlyFalse(UUID userId, Verdict verdict);
    long countByUserIdAndRunOnlyFalse(UUID userId);

    @Query("SELECT DISTINCT s.problem.id FROM Submission s WHERE s.user.id = :userId AND s.verdict = :verdict AND s.runOnly = false")
    List<UUID> findProblemIdsByVerdict(@Param("userId") UUID userId, @Param("verdict") Verdict verdict);

    default List<UUID> findSolvedProblemIds(UUID userId) {
        return findProblemIdsByVerdict(userId, Verdict.ACCEPTED);
    }

    @Query("SELECT DISTINCT s.problem.id FROM Submission s WHERE s.user.id = :userId AND s.runOnly = false")
    List<UUID> findAttemptedProblemIds(@Param("userId") UUID userId);

    @Query("SELECT s.language, COUNT(s) FROM Submission s WHERE s.user.id = :userId AND s.runOnly = false GROUP BY s.language")
    List<Object[]> countByLanguageForUser(@Param("userId") UUID userId);

    @Query("SELECT COUNT(DISTINCT s.problem.id) FROM Submission s WHERE s.user.id = :userId AND s.verdict = :verdict AND s.runOnly = false AND s.problem.difficulty = :diff")
    long countDistinctByVerdictAndDifficulty(
            @Param("userId") UUID userId,
            @Param("verdict") Verdict verdict,
            @Param("diff") Difficulty diff
    );

    default long countSolvedByDifficulty(UUID userId, Difficulty diff) {
        return countDistinctByVerdictAndDifficulty(userId, Verdict.ACCEPTED, diff);
    }
}
