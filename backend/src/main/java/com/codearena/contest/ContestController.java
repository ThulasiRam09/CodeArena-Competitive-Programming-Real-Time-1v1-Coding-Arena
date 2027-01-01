package com.codearena.contest;

import com.codearena.achievement.AchievementService;
import com.codearena.common.ApiException;
import com.codearena.problem.Difficulty;
import com.codearena.problem.Problem;
import com.codearena.problem.ProblemRepository;
import com.codearena.submission.Submission;
import com.codearena.submission.SubmissionDtos;
import com.codearena.submission.SubmissionService;
import com.codearena.submission.Verdict;
import com.codearena.user.Role;
import com.codearena.user.User;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/contests")
public class ContestController {

    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final ContestRepository contestRepository;
    private final ContestParticipantRepository participantRepository;
    private final ContestProblemRepository contestProblemRepository;
    private final ContestSubmissionRepository contestSubmissionRepository;
    private final ProblemRepository problemRepository;
    private final SubmissionService submissionService;
    private final SimpMessagingTemplate messagingTemplate;
    private final AchievementService achievementService;

    public ContestController(
            ContestRepository contestRepository,
            ContestParticipantRepository participantRepository,
            ContestProblemRepository contestProblemRepository,
            ContestSubmissionRepository contestSubmissionRepository,
            ProblemRepository problemRepository,
            SubmissionService submissionService,
            SimpMessagingTemplate messagingTemplate,
            AchievementService achievementService
    ) {
        this.contestRepository = contestRepository;
        this.participantRepository = participantRepository;
        this.contestProblemRepository = contestProblemRepository;
        this.contestSubmissionRepository = contestSubmissionRepository;
        this.problemRepository = problemRepository;
        this.submissionService = submissionService;
        this.messagingTemplate = messagingTemplate;
        this.achievementService = achievementService;
    }

    public record ContestDto(
            UUID id, String slug, String title, String description,
            Contest.ContestType type, String difficulty, String status,
            Instant startTime, Instant endTime, int participantCount,
            String rules, boolean registered, boolean isPrivate,
            int problemCount, long durationMinutes, String inviteCode
    ) {}

    public record ContestProblemDto(
            UUID problemId, int orderIndex, int problemNumber,
            String slug, String title, Difficulty difficulty,
            int points, boolean solvedByMe
    ) {}

    public record StandingRowDto(
            int rank, String username, int rating,
            int score, int solvedCount, int penaltyMinutes
    ) {}

    public record ContestDetailDto(
            ContestDto contest,
            List<ContestProblemDto> problems,
            List<StandingRowDto> standings,
            Integer myRank,
            Integer myScore,
            Integer mySolvedCount
    ) {}

    public record RegisterRequest(String inviteCode) {}

    public record ContestSubmitRequest(
            @NotNull UUID problemId,
            @NotBlank String language,
            @NotBlank String sourceCode
    ) {}

    public record CreateContestRequest(
            @NotBlank String title,
            String description,
            String difficulty,
            Instant startTime,
            Integer durationMinutes,
            Boolean isPrivate,
            List<UUID> problemIds
    ) {}

    @GetMapping
    @Transactional(readOnly = true)
    public List<ContestDto> list(@AuthenticationPrincipal User user) {
        Set<UUID> joinedIds = user == null ? Set.of() :
                participantRepository.findByUserId(user.getId()).stream()
                        .map(cp -> cp.getContest().getId()).collect(Collectors.toSet());

        return contestRepository.findAllByOrderByStartTimeAsc().stream()
                .map(c -> toDto(c, joinedIds.contains(c.getId()), user != null && user.getRole() == Role.ADMIN))
                .toList();
    }

    @GetMapping("/{slug}")
    @Transactional(readOnly = true)
    public ContestDetailDto detail(@PathVariable String slug, @AuthenticationPrincipal User user) {
        Contest contest = contestRepository.findBySlug(slug)
                .orElseThrow(() -> ApiException.notFound("Contest not found: " + slug));

        boolean registered = user != null &&
                participantRepository.findByContestIdAndUserId(contest.getId(), user.getId()).isPresent();

        Set<UUID> solvedProblemIds = new HashSet<>();
        if (user != null) {
            for (ContestSubmission cs : contestSubmissionRepository.findByContestIdAndUserId(contest.getId(), user.getId())) {
                if (cs.isAccepted()) solvedProblemIds.add(cs.getProblem().getId());
            }
        }

        List<ContestProblemDto> problems = contestProblemRepository.findByContestIdOrderByOrderIndexAsc(contest.getId())
                .stream()
                .map(cp -> new ContestProblemDto(
                        cp.getProblem().getId(),
                        cp.getOrderIndex(),
                        cp.getProblem().getProblemNumber(),
                        cp.getProblem().getSlug(),
                        cp.getProblem().getTitle(),
                        cp.getProblem().getDifficulty(),
                        cp.getPoints(),
                        solvedProblemIds.contains(cp.getProblem().getId())
                )).toList();

        List<StandingRowDto> standings = buildStandings(contest.getId());
        Integer myRank = null;
        Integer myScore = null;
        Integer mySolvedCount = null;
        if (user != null) {
            for (StandingRowDto row : standings) {
                if (row.username().equalsIgnoreCase(user.getUsername())) {
                    myRank = row.rank();
                    myScore = row.score();
                    mySolvedCount = row.solvedCount();
                    break;
                }
            }
        }

        boolean showCode = user != null && (user.getRole() == Role.ADMIN || registered);
        return new ContestDetailDto(toDto(contest, registered, showCode), problems, standings, myRank, myScore, mySolvedCount);
    }

    @PostMapping
    @Transactional
    public ContestDto create(@Valid @RequestBody CreateContestRequest req, @AuthenticationPrincipal User user) {
        boolean isAdmin = user.getRole() == Role.ADMIN;
        boolean priv = !isAdmin || Boolean.TRUE.equals(req.isPrivate());

        Contest c = new Contest();
        String baseSlug = req.title().trim().toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        if (baseSlug.isEmpty()) baseSlug = "contest";
        c.setSlug(baseSlug + "-" + Long.toString(System.currentTimeMillis() % 100000, 36));
        c.setTitle(req.title().trim());
        c.setDescription(req.description() == null || req.description().isBlank()
                ? "Custom competitive programming contest on CodeArena."
                : req.description().trim());
        c.setType(priv ? Contest.ContestType.PRIVATE : Contest.ContestType.WEEKLY);
        c.setDifficulty(req.difficulty() == null || req.difficulty().isBlank() ? "Mixed" : req.difficulty().trim());
        Instant start = req.startTime() != null ? req.startTime() : Instant.now().plus(Duration.ofMinutes(1));
        int durMins = req.durationMinutes() != null ? Math.max(15, Math.min(req.durationMinutes(), 360)) : 90;
        c.setStartTime(start);
        c.setEndTime(start.plus(Duration.ofMinutes(durMins)));
        c.setPrivateContest(priv);
        if (priv) {
            c.setInviteCode(generateCode());
        }
        c.setParticipantCount(1);
        Contest saved = contestRepository.save(c);

        ContestParticipant hostCp = new ContestParticipant();
        hostCp.setContest(saved);
        hostCp.setUser(user);
        participantRepository.save(hostCp);

        List<Problem> selectedProblems = new ArrayList<>();
        if (req.problemIds() != null && !req.problemIds().isEmpty()) {
            for (UUID pid : req.problemIds()) {
                problemRepository.findById(pid).ifPresent(selectedProblems::add);
            }
        }
        if (selectedProblems.isEmpty()) {
            selectedProblems.addAll(problemRepository.findAll().stream().limit(3).toList());
        }
        int order = 1;
        for (Problem p : selectedProblems) {
            ContestProblem cp = new ContestProblem();
            cp.setContest(saved);
            cp.setProblem(p);
            cp.setOrderIndex(order++);
            cp.setPoints(p.getPoints());
            contestProblemRepository.save(cp);
        }

        return toDto(saved, true, true);
    }

    @PostMapping("/{id}/register")
    @Transactional
    public Map<String, Object> register(
            @PathVariable UUID id,
            @RequestBody(required = false) RegisterRequest req,
            @AuthenticationPrincipal User user
    ) {
        Contest contest = contestRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Contest not found."));
        if ("PAST".equals(contest.getStatus())) {
            throw ApiException.badRequest("Registration is closed for ended contests.");
        }
        if (participantRepository.findByContestIdAndUserId(id, user.getId()).isPresent()) {
            return Map.of("registered", true, "participantCount", contest.getParticipantCount());
        }
        if (contest.isPrivateContest() && user.getRole() != Role.ADMIN) {
            String supplied = req == null || req.inviteCode() == null ? "" : req.inviteCode().trim();
            if (contest.getInviteCode() == null || !contest.getInviteCode().equalsIgnoreCase(supplied)) {
                throw ApiException.forbidden("Valid invite code is required for this private contest.");
            }
        }
        ContestParticipant cp = new ContestParticipant();
        cp.setContest(contest);
        cp.setUser(user);
        participantRepository.save(cp);
        contest.setParticipantCount(contest.getParticipantCount() + 1);
        contestRepository.save(contest);
        achievementService.evaluateAndPersist(user);
        return Map.of("registered", true, "participantCount", contest.getParticipantCount());
    }

    @PostMapping("/{id}/submit")
    @Transactional
    public Map<String, Object> submit(
            @PathVariable UUID id,
            @Valid @RequestBody ContestSubmitRequest req,
            @AuthenticationPrincipal User user
    ) {
        Contest contest = contestRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Contest not found."));
        if (!"LIVE".equals(contest.getStatus())) {
            throw ApiException.badRequest("Contest is not currently live.");
        }

        ContestProblem contestProblem = contestProblemRepository.findByContestIdAndProblemId(id, req.problemId())
                .orElseThrow(() -> ApiException.badRequest("This problem is not part of the contest."));

        ContestParticipant participant = participantRepository.findByContestIdAndUserId(id, user.getId())
                .orElseGet(() -> {
                    if (contest.isPrivateContest() && user.getRole() != Role.ADMIN) {
                        throw ApiException.forbidden("Register with an invite code before submitting.");
                    }
                    ContestParticipant cp = new ContestParticipant();
                    cp.setContest(contest);
                    cp.setUser(user);
                    contest.setParticipantCount(contest.getParticipantCount() + 1);
                    contestRepository.save(contest);
                    return participantRepository.save(cp);
                });

        boolean alreadySolved = contestSubmissionRepository
                .existsByContestIdAndProblemIdAndUserIdAndAcceptedTrue(id, req.problemId(), user.getId());
        long wrongAttempts = contestSubmissionRepository
                .countByContestIdAndProblemIdAndUserIdAndAcceptedFalse(id, req.problemId(), user.getId());

        SubmissionDtos.SubmissionExecutionResponse exec = submissionService.submit(
                new SubmissionDtos.SubmitRequest(req.problemId(), req.language(), req.sourceCode()),
                user
        );

        boolean accepted = exec.verdict() == Verdict.ACCEPTED;
        int elapsedMins = (int) Math.max(0, Duration.between(contest.getStartTime(), Instant.now()).toMinutes());
        int penaltyAdded = (!alreadySolved && accepted) ? (elapsedMins + (int) wrongAttempts * 5) : 0;

        Submission subEntity = submissionService.getEntity(exec.submissionId());
        ContestSubmission cs = new ContestSubmission();
        cs.setContest(contest);
        cs.setProblem(contestProblem.getProblem());
        cs.setUser(user);
        cs.setSubmission(subEntity);
        cs.setAccepted(accepted);
        cs.setPenaltyMinutes(penaltyAdded);
        contestSubmissionRepository.save(cs);

        if (!alreadySolved && accepted) {
            participant.setScore(participant.getScore() + contestProblem.getPoints());
            participant.setSolvedCount(participant.getSolvedCount() + 1);
            participant.setPenaltyMinutes(participant.getPenaltyMinutes() + penaltyAdded);
            participantRepository.save(participant);
        }

        List<StandingRowDto> standings = buildStandings(contest.getId());
        messagingTemplate.convertAndSend("/topic/contest/" + contest.getSlug(), standings);
        return Map.of("execution", exec, "standings", standings);
    }

    @GetMapping("/{id}/standings")
    @Transactional(readOnly = true)
    public List<StandingRowDto> standings(@PathVariable UUID id) {
        return buildStandings(id);
    }

    private List<StandingRowDto> buildStandings(UUID contestId) {
        List<ContestParticipant> rows = participantRepository.findByContestIdOrderByScoreDescPenaltyMinutesAsc(contestId);
        List<StandingRowDto> out = new ArrayList<>();
        for (int i = 0; i < rows.size(); i++) {
            ContestParticipant cp = rows.get(i);
            out.add(new StandingRowDto(
                    i + 1,
                    cp.getUser().getUsername(),
                    cp.getUser().getRating(),
                    cp.getScore(),
                    cp.getSolvedCount(),
                    cp.getPenaltyMinutes()
            ));
        }
        return out;
    }

    private ContestDto toDto(Contest c, boolean registered, boolean includeInviteCode) {
        long durationMinutes = Math.max(1, Duration.between(c.getStartTime(), c.getEndTime()).toMinutes());
        int problemCount = (int) contestProblemRepository.countByContestId(c.getId());
        return new ContestDto(
                c.getId(), c.getSlug(), c.getTitle(), c.getDescription(),
                c.getType(), c.getDifficulty(), c.getStatus(),
                c.getStartTime(), c.getEndTime(), c.getParticipantCount(),
                c.getRules(), registered, c.isPrivateContest(),
                problemCount, durationMinutes,
                includeInviteCode ? c.getInviteCode() : null
        );
    }

    private String generateCode() {
        StringBuilder sb = new StringBuilder(6);
        for (int i = 0; i < 6; i++) {
            sb.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
        }
        return sb.toString();
    }
}
