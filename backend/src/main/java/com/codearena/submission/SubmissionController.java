package com.codearena.submission;

import com.codearena.common.PageResponse;
import com.codearena.user.User;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/submissions")
public class SubmissionController {

    private final SubmissionService submissionService;

    public SubmissionController(SubmissionService submissionService) {
        this.submissionService = submissionService;
    }

    @GetMapping
    public PageResponse<SubmissionDtos.SubmissionSummaryDto> list(
            @RequestParam(required = false) String verdict,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) UUID problemId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal User user
    ) {
        Instant fromInstant = parseInstant(from);
        Instant toInstant = parseInstant(to);
        return submissionService.listOfficial(user, verdict, language, q, fromInstant, toInstant, problemId, page, size);
    }

    @GetMapping("/{id}")
    public SubmissionDtos.SubmissionDetailDto detail(
            @PathVariable UUID id,
            @AuthenticationPrincipal User user
    ) {
        return submissionService.getDetail(id, user);
    }

    @PostMapping("/run")
    public SubmissionDtos.SubmissionExecutionResponse run(
            @Valid @RequestBody SubmissionDtos.RunRequest req,
            @AuthenticationPrincipal User user
    ) {
        return submissionService.run(req, user);
    }

    @PostMapping("/submit")
    public SubmissionDtos.SubmissionExecutionResponse submit(
            @Valid @RequestBody SubmissionDtos.SubmitRequest req,
            @AuthenticationPrincipal User user
    ) {
        return submissionService.submit(req, user);
    }

    @GetMapping("/recent")
    public List<SubmissionDtos.SubmissionSummaryDto> recent(@AuthenticationPrincipal User user) {
        return submissionService.recent(user);
    }

    @GetMapping("/problem/{problemId}")
    public List<SubmissionDtos.SubmissionSummaryDto> forProblem(
            @PathVariable UUID problemId,
            @AuthenticationPrincipal User user
    ) {
        return submissionService.historyForProblem(problemId, user);
    }

    private Instant parseInstant(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return Instant.parse(raw.trim());
        } catch (Exception ex) {
            return null;
        }
    }
}
