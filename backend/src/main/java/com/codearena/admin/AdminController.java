package com.codearena.admin;

import com.codearena.common.ApiException;
import com.codearena.contest.ContestRepository;
import com.codearena.problem.Difficulty;
import com.codearena.problem.Problem;
import com.codearena.problem.ProblemRepository;
import com.codearena.problem.TestCase;
import com.codearena.problem.TestCaseRepository;
import com.codearena.submission.SubmissionRepository;
import com.codearena.user.Role;
import com.codearena.user.User;
import com.codearena.user.UserDto;
import com.codearena.user.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserRepository userRepository;
    private final ProblemRepository problemRepository;
    private final TestCaseRepository testCaseRepository;
    private final SubmissionRepository submissionRepository;
    private final ContestRepository contestRepository;
    private final String executionMode;

    public AdminController(
            UserRepository userRepository,
            ProblemRepository problemRepository,
            TestCaseRepository testCaseRepository,
            SubmissionRepository submissionRepository,
            ContestRepository contestRepository,
            @Value("${codearena.execution.mode}") String executionMode
    ) {
        this.userRepository = userRepository;
        this.problemRepository = problemRepository;
        this.testCaseRepository = testCaseRepository;
        this.submissionRepository = submissionRepository;
        this.contestRepository = contestRepository;
        this.executionMode = executionMode;
    }

    public record TestCasePayload(String input, String expectedOutput, String explanation, boolean hidden) {}

    public record CreateProblemPayload(
            Integer problemNumber,
            String slug,
            String title,
            Difficulty difficulty,
            String description,
            String inputFormat,
            String outputFormat,
            String constraints,
            String hints,
            String editorial,
            String starterCodeJson,
            List<String> topics,
            List<String> companies,
            Integer timeLimitMs,
            Integer memoryLimitMb,
            Integer points,
            List<TestCasePayload> testCases
    ) {}

    public record AdminProblemSummaryDto(
            UUID id,
            int problemNumber,
            String slug,
            String title,
            Difficulty difficulty,
            List<String> topics,
            int visibleTests,
            int hiddenTests,
            double acceptanceRate,
            int totalSubmissions
    ) {}

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        return Map.of(
                "totalUsers", userRepository.count(),
                "totalProblems", problemRepository.count(),
                "targetProblems", 150,
                "totalSubmissions", submissionRepository.count(),
                "totalContests", contestRepository.count(),
                "executionMode", executionMode
        );
    }

    @GetMapping("/users")
    public List<UserDto> listUsers() {
        return userRepository.findAll().stream().map(UserDto::fromPrivate).toList();
    }

    @PatchMapping("/users/{id}/suspend")
    @Transactional
    public UserDto toggleSuspend(@PathVariable UUID id, @RequestBody Map<String, Boolean> body) {
        User u = userRepository.findById(id).orElseThrow(() -> ApiException.notFound("User not found."));
        u.setSuspended(Boolean.TRUE.equals(body.get("suspended")));
        return UserDto.fromPrivate(userRepository.save(u));
    }

    @PatchMapping("/users/{id}/role")
    @Transactional
    public UserDto changeRole(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        User u = userRepository.findById(id).orElseThrow(() -> ApiException.notFound("User not found."));
        String next = body.getOrDefault("role", "USER").toUpperCase();
        u.setRole(Role.valueOf(next));
        return UserDto.fromPrivate(userRepository.save(u));
    }

    @GetMapping("/problems")
    @Transactional(readOnly = true)
    public List<AdminProblemSummaryDto> listProblems() {
        List<Problem> problems = problemRepository.findAll(Sort.by(Sort.Direction.ASC, "problemNumber"));
        List<AdminProblemSummaryDto> out = new ArrayList<>();
        for (Problem p : problems) {
            List<TestCase> tcs = testCaseRepository.findByProblemIdOrderBySortOrderAsc(p.getId());
            int visible = (int) tcs.stream().filter(tc -> !tc.isHidden()).count();
            int hidden = (int) tcs.stream().filter(TestCase::isHidden).count();
            out.add(new AdminProblemSummaryDto(
                    p.getId(), p.getProblemNumber(), p.getSlug(), p.getTitle(),
                    p.getDifficulty(), p.getTopicsList(), visible, hidden,
                    p.getAcceptanceRate(), p.getTotalSubmissions()
            ));
        }
        return out;
    }

    @PostMapping("/problems")
    @Transactional
    public AdminProblemSummaryDto createProblem(@RequestBody CreateProblemPayload payload) {
        return upsertProblem(payload, true);
    }

    @PostMapping("/problems/import")
    @Transactional
    public Map<String, Object> bulkImport(@RequestBody List<CreateProblemPayload> payloads) {
        if (payloads == null || payloads.isEmpty()) {
            throw ApiException.badRequest("Provide a non-empty JSON array of problems.");
        }
        if (payloads.size() > 150) {
            throw ApiException.badRequest("Maximum 150 problems per bulk import batch.");
        }

        int imported = 0;
        int updated = 0;
        int skipped = 0;
        List<String> errors = new ArrayList<>();

        for (int i = 0; i < payloads.size(); i++) {
            CreateProblemPayload item = payloads.get(i);
            try {
                String slug = resolveSlug(item);
                boolean existed = problemRepository.existsBySlug(slug);
                upsertProblem(item, false);
                if (existed) updated++;
                else imported++;
            } catch (Exception ex) {
                skipped++;
                errors.add("Item #" + (i + 1) + " (" + (item == null ? "null" : item.title()) + "): " + ex.getMessage());
            }
        }

        return Map.of(
                "imported", imported,
                "updated", updated,
                "skipped", skipped,
                "errors", errors
        );
    }

    @DeleteMapping("/problems/{id}")
    @Transactional
    public Map<String, Boolean> deleteProblem(@PathVariable UUID id) {
        if (!problemRepository.existsById(id)) {
            throw ApiException.notFound("Problem not found.");
        }
        problemRepository.deleteById(id);
        return Map.of("deleted", true);
    }

    private AdminProblemSummaryDto upsertProblem(CreateProblemPayload payload, boolean strictCreate) {
        if (payload == null || payload.title() == null || payload.title().isBlank()) {
            throw ApiException.badRequest("Problem title is required.");
        }
        Difficulty diff = payload.difficulty() == null ? Difficulty.EASY : payload.difficulty();
        String slug = resolveSlug(payload);

        if (strictCreate && problemRepository.existsBySlug(slug)) {
            throw ApiException.conflict("A problem with slug '" + slug + "' already exists.");
        }

        List<TestCasePayload> testCases = payload.testCases() == null ? List.of() : payload.testCases();
        long visibleCount = testCases.stream().filter(tc -> !tc.hidden()).count();
        long hiddenCount = testCases.stream().filter(TestCasePayload::hidden).count();
        int minHidden = switch (diff) {
            case EASY -> 5;
            case MEDIUM -> 7;
            case HARD, EXPERT -> 9;
        };
        if (visibleCount != 3 || hiddenCount < minHidden) {
            throw ApiException.badRequest(
                    "Invalid test cases for " + diff + ": required exactly 3 visible and at least " +
                            minHidden + " hidden cases (got " + visibleCount + " visible, " + hiddenCount + " hidden)."
            );
        }

        Problem p = problemRepository.findBySlug(slug).orElseGet(Problem::new);
        int nextNumber = payload.problemNumber() != null && payload.problemNumber() > 0
                ? payload.problemNumber()
                : (p.getId() != null ? p.getProblemNumber() : findNextProblemNumber());

        p.setProblemNumber(nextNumber);
        p.setSlug(slug);
        p.setTitle(payload.title().trim());
        p.setDifficulty(diff);
        p.setDescription(payload.description() == null || payload.description().isBlank()
                ? payload.title().trim() : payload.description().trim());
        p.setInputFormat(payload.inputFormat() == null ? "" : payload.inputFormat().trim());
        p.setOutputFormat(payload.outputFormat() == null ? "" : payload.outputFormat().trim());
        p.setConstraints(payload.constraints() == null ? "" : payload.constraints().trim());
        p.setHints(payload.hints() == null ? "" : payload.hints().trim());
        p.setEditorial(payload.editorial() == null ? "" : payload.editorial().trim());
        p.setStarterCodeJson(payload.starterCodeJson());
        p.setTopicsCsv(payload.topics() == null ? "" : String.join(",", payload.topics()));
        p.setCompaniesCsv(payload.companies() == null ? "" : String.join(",", payload.companies()));
        p.setTimeLimitMs(payload.timeLimitMs() == null ? 2000 : Math.max(500, payload.timeLimitMs()));
        p.setMemoryLimitMb(payload.memoryLimitMb() == null ? 256 : Math.max(64, payload.memoryLimitMb()));
        p.setPoints(payload.points() != null ? payload.points() : switch (diff) {
            case EASY -> 100;
            case MEDIUM -> 200;
            case HARD -> 300;
            case EXPERT -> 450;
        });

        p.getTestCases().clear();
        int order = 1;
        for (TestCasePayload tcSpec : testCases) {
            TestCase tc = new TestCase();
            tc.setProblem(p);
            tc.setInput(tcSpec.input() == null ? "" : tcSpec.input());
            tc.setExpectedOutput(tcSpec.expectedOutput() == null ? "" : tcSpec.expectedOutput());
            tc.setExplanation(tcSpec.explanation() == null ? "" : tcSpec.explanation());
            tc.setHidden(tcSpec.hidden());
            tc.setSortOrder(order++);
            p.getTestCases().add(tc);
        }

        Problem saved = problemRepository.save(p);
        return new AdminProblemSummaryDto(
                saved.getId(), saved.getProblemNumber(), saved.getSlug(), saved.getTitle(),
                saved.getDifficulty(), saved.getTopicsList(), (int) visibleCount, (int) hiddenCount,
                saved.getAcceptanceRate(), saved.getTotalSubmissions()
        );
    }

    private String resolveSlug(CreateProblemPayload payload) {
        String raw = (payload.slug() != null && !payload.slug().isBlank()) ? payload.slug() : payload.title();
        return raw.trim().toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
    }

    private int findNextProblemNumber() {
        return problemRepository.findAll().stream()
                .mapToInt(Problem::getProblemNumber)
                .max()
                .orElse(0) + 1;
    }
}
