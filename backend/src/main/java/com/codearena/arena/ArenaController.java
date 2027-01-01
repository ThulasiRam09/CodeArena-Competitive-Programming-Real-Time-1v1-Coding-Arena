package com.codearena.arena;

import com.codearena.problem.Difficulty;
import com.codearena.user.User;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/arena")
public class ArenaController {

    private final ArenaService arenaService;

    public ArenaController(ArenaService arenaService) {
        this.arenaService = arenaService;
    }

    public record CreateRoomRequest(
            Difficulty difficulty,
            String mode,
            Integer durationMinutes,
            List<UUID> problemIds,
            String roomName
    ) {}

    public record MatchSubmitRequest(
            UUID problemId,
            @NotBlank String language,
            @NotBlank String sourceCode
    ) {}

    @GetMapping("/matches")
    public List<ArenaService.MatchDto> recentMatches(@AuthenticationPrincipal User user) {
        return arenaService.recentMatches(user);
    }

    @GetMapping("/rooms/{code}")
    public ArenaService.MatchDto getRoom(@PathVariable String code, @AuthenticationPrincipal User user) {
        return arenaService.getByRoomCode(code, user);
    }

    @PostMapping("/rooms")
    public ArenaService.MatchDto createRoom(
            @RequestBody(required = false) CreateRoomRequest req,
            @AuthenticationPrincipal User user
    ) {
        Difficulty diff = req != null ? req.difficulty() : Difficulty.EASY;
        String mode = req != null ? req.mode() : "CHALLENGE_FRIENDS";
        int mins = (req != null && req.durationMinutes() != null) ? req.durationMinutes() : 30;
        List<UUID> problemIds = req != null ? req.problemIds() : null;
        String roomName = req != null ? req.roomName() : null;
        return arenaService.createRoom(user, diff, mode, mins, problemIds, roomName);
    }

    @PostMapping("/rooms/{code}/join")
    public ArenaService.MatchDto joinRoom(@PathVariable String code, @AuthenticationPrincipal User user) {
        return arenaService.joinRoom(code, user);
    }

    @PostMapping("/rooms/{code}/start")
    public ArenaService.MatchDto startRoom(@PathVariable String code, @AuthenticationPrincipal User user) {
        return arenaService.startRoom(code, user);
    }

    @PostMapping("/rooms/{code}/finish")
    public ArenaService.MatchDto finishRoom(@PathVariable String code, @AuthenticationPrincipal User user) {
        return arenaService.finishRoom(code, user);
    }

    @PostMapping("/matchmaking/join")
    public ArenaService.MatchDto matchmaking(
            @RequestBody(required = false) CreateRoomRequest req,
            @AuthenticationPrincipal User user
    ) {
        Difficulty diff = req != null ? req.difficulty() : Difficulty.EASY;
        return arenaService.findOrCreateMatchmaking(user, diff);
    }

    @PostMapping("/matches/{id}/submit")
    public Map<String, Object> submit(
            @PathVariable UUID id,
            @Valid @RequestBody MatchSubmitRequest req,
            @AuthenticationPrincipal User user
    ) {
        return arenaService.submitInMatch(id, user, req.problemId(), req.language(), req.sourceCode());
    }
}
