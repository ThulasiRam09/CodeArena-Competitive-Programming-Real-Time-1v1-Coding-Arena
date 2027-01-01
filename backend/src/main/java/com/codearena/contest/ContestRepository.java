package com.codearena.contest;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ContestRepository extends JpaRepository<Contest, UUID> {
    Optional<Contest> findBySlug(String slug);
    List<Contest> findAllByOrderByStartTimeAsc();
}
