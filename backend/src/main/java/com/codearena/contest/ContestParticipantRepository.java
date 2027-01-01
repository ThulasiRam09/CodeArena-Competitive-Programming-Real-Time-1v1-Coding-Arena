package com.codearena.contest;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ContestParticipantRepository extends JpaRepository<ContestParticipant, UUID> {
    Optional<ContestParticipant> findByContestIdAndUserId(UUID contestId, UUID userId);
    List<ContestParticipant> findByContestIdOrderByScoreDescPenaltyMinutesAsc(UUID contestId);
    List<ContestParticipant> findByUserId(UUID userId);
}
