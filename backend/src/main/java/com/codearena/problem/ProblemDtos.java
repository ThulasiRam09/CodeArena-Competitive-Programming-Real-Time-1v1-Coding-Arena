package com.codearena.problem;

import java.util.List;
import java.util.UUID;

public final class ProblemDtos {
    private ProblemDtos() {}

    public record SampleTestCaseDto(
            UUID id,
            String input,
            String expectedOutput,
            String explanation
    ) {
        public static SampleTestCaseDto from(TestCase tc) {
            return new SampleTestCaseDto(tc.getId(), tc.getInput(), tc.getExpectedOutput(), tc.getExplanation());
        }
    }

    public record RelatedProblemDto(
            String slug,
            String title,
            int problemNumber,
            Difficulty difficulty
    ) {}

    public record ProblemSummaryDto(
            UUID id,
            int problemNumber,
            String slug,
            String title,
            Difficulty difficulty,
            double acceptanceRate,
            int totalSubmissions,
            int points,
            List<String> topics,
            List<String> companies,
            boolean solved,
            boolean attempted,
            boolean bookmarked,
            boolean inRevisionList
    ) {
        public static ProblemSummaryDto from(
                Problem p,
                boolean solved,
                boolean attempted,
                boolean bookmarked,
                boolean inRevisionList
        ) {
            return new ProblemSummaryDto(
                    p.getId(), p.getProblemNumber(), p.getSlug(), p.getTitle(),
                    p.getDifficulty(), p.getAcceptanceRate(), p.getTotalSubmissions(),
                    p.getPoints(), p.getTopicsList(), p.getCompaniesList(),
                    solved, attempted, bookmarked, inRevisionList
            );
        }
    }

    public record ProblemDetailDto(
            UUID id,
            int problemNumber,
            String slug,
            String title,
            Difficulty difficulty,
            String description,
            String inputFormat,
            String outputFormat,
            String constraints,
            List<String> hints,
            String editorial,
            String starterCodeJson,
            List<String> topics,
            List<String> companies,
            int timeLimitMs,
            int memoryLimitMb,
            double acceptanceRate,
            int totalSubmissions,
            int acceptedSubmissions,
            int points,
            int hiddenTestCount,
            List<SampleTestCaseDto> sampleTestCases,
            boolean solved,
            boolean bookmarked,
            boolean inRevisionList,
            long likesCount,
            long dislikesCount,
            String userReaction,
            String prevSlug,
            String nextSlug,
            List<RelatedProblemDto> relatedProblems
    ) {}
}
