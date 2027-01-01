package com.codearena.problem;

import com.codearena.common.PageResponse;
import com.codearena.user.User;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/problems")
public class ProblemController {

    private final ProblemService problemService;

    public ProblemController(ProblemService problemService) {
        this.problemService = problemService;
    }

    public record ReactionRequest(String reaction) {}
    public record NoteRequest(String content) {}

    @GetMapping
    public PageResponse<ProblemDtos.ProblemSummaryDto> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Difficulty difficulty,
            @RequestParam(required = false) String topic,
            @RequestParam(required = false) String company,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "number") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal User user
    ) {
        return problemService.listProblems(q, difficulty, topic, company, status, sort, page, size, user);
    }

    @GetMapping("/random")
    public Map<String, String> random() {
        return Map.of("slug", problemService.getRandomSlug());
    }

    @GetMapping("/daily")
    public Map<String, Object> daily(@AuthenticationPrincipal User user) {
        return problemService.getDailyChallenge(user);
    }

    @GetMapping("/progress")
    public Map<String, Object> progress(@AuthenticationPrincipal User user) {
        return problemService.getProgress(user);
    }

    @GetMapping("/{slug}")
    public ProblemDtos.ProblemDetailDto detail(
            @PathVariable String slug,
            @AuthenticationPrincipal User user
    ) {
        return problemService.getBySlug(slug, user);
    }

    @PostMapping("/{id}/bookmark")
    public Map<String, Boolean> toggleBookmark(
            @PathVariable UUID id,
            @AuthenticationPrincipal User user
    ) {
        return Map.of("bookmarked", problemService.toggleBookmark(id, user));
    }

    @PostMapping("/{id}/revision")
    public Map<String, Boolean> toggleRevision(
            @PathVariable UUID id,
            @AuthenticationPrincipal User user
    ) {
        return Map.of("inRevisionList", problemService.toggleRevision(id, user));
    }

    @PostMapping("/{id}/reaction")
    public Map<String, Object> toggleReaction(
            @PathVariable UUID id,
            @RequestBody ReactionRequest req,
            @AuthenticationPrincipal User user
    ) {
        return problemService.toggleReaction(id, req != null ? req.reaction() : "", user);
    }

    @GetMapping("/{id}/note")
    public Map<String, Object> getNote(
            @PathVariable UUID id,
            @AuthenticationPrincipal User user
    ) {
        return problemService.getNote(id, user);
    }

    @PutMapping("/{id}/note")
    public Map<String, Object> saveNote(
            @PathVariable UUID id,
            @RequestBody NoteRequest req,
            @AuthenticationPrincipal User user
    ) {
        return problemService.saveNote(id, req != null ? req.content() : "", user);
    }
}
