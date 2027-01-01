package com.codearena.arena;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ArenaMatchRepository extends JpaRepository<ArenaMatch, UUID> {
    Optional<ArenaMatch> findByRoomCodeIgnoreCase(String roomCode);
    List<ArenaMatch> findTop15ByOrderByCreatedAtDesc();
    List<ArenaMatch> findByStatusOrderByCreatedAtDesc(ArenaMatch.MatchStatus status);
}
