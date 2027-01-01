package com.codearena.discussion;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface DiscussionRepository extends JpaRepository<Discussion, UUID> {
    List<Discussion> findAllByOrderByCreatedAtDesc();
    List<Discussion> findByCategoryIgnoreCaseOrderByCreatedAtDesc(String category);
    List<Discussion> findByProblemIdOrderByCreatedAtDesc(UUID problemId);
}
