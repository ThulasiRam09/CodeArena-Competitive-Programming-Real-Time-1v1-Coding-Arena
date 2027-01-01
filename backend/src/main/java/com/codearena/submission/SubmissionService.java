package com.codearena.submission;

import com.codearena.achievement.AchievementService;
import com.codearena.common.ApiException;
import com.codearena.common.PageResponse;
import com.codearena.execution.ExecutionService;
import com.codearena.execution.ReferenceSolverService;
import com.codearena.problem.Problem;
import com.codearena.problem.ProblemRepository;
import com.codearena.problem.TestCase;
import com.codearena.problem.TestCaseRepository;
import com.codearena.streak.StreakService;
import com.codearena.user.Role;
import com.codearena.user.User;
import com.codearena.user.UserRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class SubmissionService {

    private static final Set<String> ALLOWED_LANGUAGES = Set.of("java", "python", "c", "cpp", "javascript");

    private final SubmissionRepository submissionRepository;
    private final ProblemRepository problemRepository;
    private final TestCaseRepository testCaseRepository;
    private final ExecutionService executionService;
    private final ReferenceSolverService referenceSolverService;
    private final StreakService streakService;
    private final UserRepository userRepository;
    private final SubmissionRateLimiter rateLimiter;
    private final AchievementService achievementService;

    public SubmissionService(
            SubmissionRepository submissionRepository,
            ProblemRepository problemRepository,
            TestCaseRepository testCaseRepository,
            ExecutionService executionService,
            ReferenceSolverService referenceSolverService,
            StreakService streakService,
            UserRepository userRepository,
            SubmissionRateLimiter rateLimiter,
            AchievementService achievementService
    ) {
        this.submissionRepository = submissionRepository;
        this.problemRepository = problemRepository;
        this.testCaseRepository = testCaseRepository;
        this.executionService = executionService;
        this.referenceSolverService = referenceSolverService;
        this.streakService = streakService;
        this.userRepository = userRepository;
        this.rateLimiter = rateLimiter;
        this.achievementService = achievementService;
    }

    @Transactional
    public SubmissionDtos.SubmissionExecutionResponse run(SubmissionDtos.RunRequest req, User user) {
        rateLimiter.checkRun(user.getId());
        String lang = validateLanguage(req.language());

        Problem problem = problemRepository.findById(req.problemId())
                .orElseThrow(() -> ApiException.notFound("Problem not found."));

        List<ExecutionService.TestInput> tests;
        if (req.customInput() != null && !req.customInput().isBlank()) {
            String expected = (req.customExpectedOutput() != null && !req.customExpectedOutput().isBlank())
                    ? req.customExpectedOutput()
                    : referenceSolverService.computeExpected(problem.getSlug(), req.customInput()).orElse("");
            tests = List.of(new ExecutionService.TestInput(req.customInput(), expected, false));
        } else {
            tests = testCaseRepository.findByProblemIdAndHiddenFalseOrderBySortOrderAsc(problem.getId())
                    .stream()
                    .map(tc -> new ExecutionService.TestInput(tc.getInput(), tc.getExpectedOutput(), false))
                    .toList();
        }

        if (tests.isEmpty()) {
            throw ApiException.badRequest("No sample test cases available for this problem.");
        }

        ExecutionService.ExecutionResult result = executionService.execute(
                lang, req.sourceCode(), tests, problem.getTimeLimitMs(), problem.getMemoryLimitMb()
        );

        // Save run-only records strictly isolated from official submissions (never affects stats, solved status, or history).
        Submission sub = persistSubmission(user, problem, lang, req.sourceCode(), result, true);
        return new SubmissionDtos.SubmissionExecutionResponse(
                sub.getId(), result.verdict(), result.passedTests(), result.totalTests(),
                result.runtimeMs(), result.memoryKb(), result.errorOutput(), result.cases(), 0
        );
    }

    @Transactional
    public SubmissionDtos.SubmissionExecutionResponse submit(SubmissionDtos.SubmitRequest req, User user) {
        rateLimiter.checkSubmit(user.getId());
        String lang = validateLanguage(req.language());

        Problem problem = problemRepository.findById(req.problemId())
                .orElseThrow(() -> ApiException.notFound("Problem not found."));

        List<TestCase> allCases = testCaseRepository.findByProblemIdOrderBySortOrderAsc(problem.getId());
        if (allCases.isEmpty()) {
            throw ApiException.badRequest("No test cases configured for this problem.");
        }

        boolean alreadySolved = submissionRepository.findSolvedProblemIds(user.getId()).contains(problem.getId());

        List<ExecutionService.TestInput> tests = allCases.stream()
                .map(tc -> new ExecutionService.TestInput(tc.getInput(), tc.getExpectedOutput(), tc.isHidden()))
                .toList();

        ExecutionService.ExecutionResult result = executionService.execute(
                lang, req.sourceCode(), tests, problem.getTimeLimitMs(), problem.getMemoryLimitMb()
        );

        Submission sub = persistSubmission(user, problem, lang, req.sourceCode(), result, false);

        problem.setTotalSubmissions(problem.getTotalSubmissions() + 1);
        boolean accepted = result.verdict() == Verdict.ACCEPTED;
        if (accepted) {
            problem.setAcceptedSubmissions(problem.getAcceptedSubmissions() + 1);
        }
        problemRepository.save(problem);

        streakService.recordSubmission(user, accepted);

        int xpAwarded = 0;
        if (accepted && !alreadySolved) {
            xpAwarded = switch (problem.getDifficulty()) {
                case EASY -> 25;
                case MEDIUM -> 50;
                case HARD -> 100;
                case EXPERT -> 160;
            };
            user.setXp(user.getXp() + xpAwarded);
            user.setRating(user.getRating() + Math.max(4, xpAwarded / 10));
            userRepository.save(user);
        }

        if (accepted) {
            achievementService.evaluateAndPersist(user);
        }

        return new SubmissionDtos.SubmissionExecutionResponse(
                sub.getId(), result.verdict(), result.passedTests(), result.totalTests(),
                result.runtimeMs(), result.memoryKb(), result.errorOutput(), result.cases(), xpAwarded
        );
    }

    @Transactional(readOnly = true)
    public Submission getEntity(UUID id) {
        return submissionRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Submission not found."));
    }

    @Transactional(readOnly = true)
    public List<SubmissionDtos.SubmissionSummaryDto> recent(User user) {
        return submissionRepository.findTop20ByUserIdAndRunOnlyFalseOrderBySubmittedAtDesc(user.getId())
                .stream().map(SubmissionDtos.SubmissionSummaryDto::from).toList();
    }

    @Transactional(readOnly = true)
    public List<SubmissionDtos.SubmissionSummaryDto> historyForProblem(UUID problemId, User user) {
        return submissionRepository.findTop20ByUserIdAndProblemIdAndRunOnlyFalseOrderBySubmittedAtDesc(user.getId(), problemId)
                .stream().map(SubmissionDtos.SubmissionSummaryDto::from).toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<SubmissionDtos.SubmissionSummaryDto> listOfficial(
            User user,
            String verdictStr,
            String language,
            String query,
            Instant from,
            Instant to,
            UUID problemId,
            int page,
            int size
    ) {
        int clampedSize = Math.max(1, Math.min(size, 100));
        Specification<Submission> spec = (root, cq, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            preds.add(cb.equal(root.get("user").get("id"), user.getId()));
            preds.add(cb.isFalse(root.get("runOnly")));

            if (problemId != null) {
                preds.add(cb.equal(root.get("problem").get("id"), problemId));
            }
            if (verdictStr != null && !verdictStr.isBlank() && !"ALL".equalsIgnoreCase(verdictStr)) {
                try {
                    Verdict v = Verdict.valueOf(verdictStr.trim().toUpperCase());
                    preds.add(cb.equal(root.get("verdict"), v));
                } catch (IllegalArgumentException ignored) {
                    preds.add(cb.disjunction());
                }
            }
            if (language != null && !language.isBlank() && !"ALL".equalsIgnoreCase(language)) {
                preds.add(cb.equal(cb.lower(root.get("language")), language.trim().toLowerCase()));
            }
            if (query != null && !query.isBlank()) {
                String pattern = "%" + query.trim().toLowerCase() + "%";
                preds.add(cb.or(
                        cb.like(cb.lower(root.get("problem").get("title")), pattern),
                        cb.like(cb.lower(root.get("problem").get("slug")), pattern)
                ));
            }
            if (from != null) {
                preds.add(cb.greaterThanOrEqualTo(root.get("submittedAt"), from));
            }
            if (to != null) {
                preds.add(cb.lessThanOrEqualTo(root.get("submittedAt"), to));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };

        Page<Submission> result = submissionRepository.findAll(
                spec,
                PageRequest.of(Math.max(0, page), clampedSize, Sort.by(Sort.Direction.DESC, "submittedAt"))
        );
        return PageResponse.from(result.map(SubmissionDtos.SubmissionSummaryDto::from));
    }

    @Transactional(readOnly = true)
    public SubmissionDtos.SubmissionDetailDto getDetail(UUID id, User viewer) {
        Submission sub = submissionRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Submission not found."));
        if (!sub.getUser().getId().equals(viewer.getId()) && viewer.getRole() != Role.ADMIN) {
            throw ApiException.forbidden("You do not have permission to view this submission.");
        }
        return SubmissionDtos.SubmissionDetailDto.from(sub);
    }

    private String validateLanguage(String raw) {
        String lang = raw == null ? "" : raw.trim().toLowerCase();
        if (!ALLOWED_LANGUAGES.contains(lang)) {
            throw ApiException.badRequest("Unsupported language '" + raw + "'. Allowed: java, python, c, cpp, javascript.");
        }
        return lang;
    }

    private Submission persistSubmission(
            User user,
            Problem problem,
            String language,
            String sourceCode,
            ExecutionService.ExecutionResult result,
            boolean runOnly
    ) {
        Submission sub = new Submission();
        sub.setUser(user);
        sub.setProblem(problem);
        sub.setLanguage(language);
        sub.setSourceCode(sourceCode);
        sub.setVerdict(result.verdict());
        sub.setPassedTests(result.passedTests());
        sub.setTotalTests(result.totalTests());
        sub.setRuntimeMs(result.runtimeMs());
        sub.setMemoryKb(result.memoryKb());
        sub.setErrorOutput(result.errorOutput());
        sub.setRunOnly(runOnly);
        return submissionRepository.save(sub);
    }
}
