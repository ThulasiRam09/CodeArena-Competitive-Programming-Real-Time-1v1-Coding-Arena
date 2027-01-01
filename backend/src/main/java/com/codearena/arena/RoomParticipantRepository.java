package com.codearena.arena;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RoomParticipantRepository extends JpaRepository<RoomParticipant, UUID> {
    List<RoomParticipant> findByMatchIdOrderByScoreDescProblemsSolvedDescLastSolvedAtAsc(UUID matchId);
    Optional<RoomParticipant> findByMatchIdAndUserId(UUID matchId, UUID userId);
    List<RoomParticipant> findByUserId(UUID userId);
}
