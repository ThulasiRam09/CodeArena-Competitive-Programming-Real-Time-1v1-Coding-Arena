package com.codearena.problem;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface TestCaseRepository extends JpaRepository<TestCase, UUID> {
    List<TestCase> findByProblemIdOrderBySortOrderAsc(UUID problemId);
    List<TestCase> findByProblemIdAndHiddenFalseOrderBySortOrderAsc(UUID problemId);
}
