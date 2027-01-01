package com.codearena.submission;

import com.codearena.execution.ExecutionService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class SubmissionDtos {
    private SubmissionDtos() {}

    public record RunRequest(
            @NotNull UUID problemId,
            @NotBlank @Size(max = 32) String language,
            @NotBlank @Size(max = 65000) String sourceCode,
            @Size(max = 4000) String customInput,
            @Size(max = 4000) String customExpectedOutput
    ) {}

    public record SubmitRequest(
            @NotNull UUID problemId,
            @NotBlank @Size(max = 32) String language,
            @NotBlank @Size(max = 65000) String sourceCode
    ) {}

    public record SubmissionSummaryDto(
            UUID id,
            UUID problemId,
            String problemSlug,
            String problemTitle,
            int problemNumber,
            String language,
            Verdict verdict,
            int passedTests,
            int totalTests,
            int runtimeMs,
            int memoryKb,
            boolean runOnly,
            Instant submittedAt
    ) {
        public static SubmissionSummaryDto from(Submission s) {
            return new SubmissionSummaryDto(
                    s.getId(), s.getProblem().getId(), s.getProblem().getSlug(),
                    s.getProblem().getTitle(), s.getProblem().getProblemNumber(),
                    s.getLanguage(), s.getVerdict(),
                    s.getPassedTests(), s.getTotalTests(), s.getRuntimeMs(),
                    s.getMemoryKb(), s.isRunOnly(), s.getSubmittedAt()
            );
        }
    }

    public record SubmissionDetailDto(
            UUID id,
            UUID problemId,
            String problemSlug,
            String problemTitle,
            int problemNumber,
            String language,
            String sourceCode,
            Verdict verdict,
            int passedTests,
            int totalTests,
            int runtimeMs,
            int memoryKb,
            String errorOutput,
            boolean runOnly,
            Instant submittedAt
    ) {
        public static SubmissionDetailDto from(Submission s) {
            return new SubmissionDetailDto(
                    s.getId(), s.getProblem().getId(), s.getProblem().getSlug(),
                    s.getProblem().getTitle(), s.getProblem().getProblemNumber(),
                    s.getLanguage(), s.getSourceCode(), s.getVerdict(),
                    s.getPassedTests(), s.getTotalTests(), s.getRuntimeMs(),
                    s.getMemoryKb(), s.getErrorOutput() == null ? "" : s.getErrorOutput(),
                    s.isRunOnly(), s.getSubmittedAt()
            );
        }
    }

    public record SubmissionExecutionResponse(
            UUID submissionId,
            Verdict verdict,
            int passedTests,
            int totalTests,
            int runtimeMs,
            int memoryKb,
            String errorOutput,
            List<ExecutionService.CaseResult> cases,
            int xpAwarded
    ) {}
}
