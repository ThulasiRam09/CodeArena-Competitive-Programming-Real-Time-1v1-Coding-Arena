package com.codearena.analytics;

import com.codearena.achievement.AchievementService;
import com.codearena.arena.ArenaMatchRepository;
import com.codearena.contest.ContestParticipantRepository;
import com.codearena.contest.ContestRepository;
import com.codearena.problem.Difficulty;
import com.codearena.problem.Problem;
import com.codearena.problem.ProblemRepository;
import com.codearena.streak.DailyActivity;
import com.codearena.streak.DailyActivityRepository;
import com.codearena.streak.StreakService;
import com.codearena.submission.SubmissionRepository;
import com.codearena.submission.Verdict;
import com.codearena.user.User;
import com.codearena.user.UserRepository;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;

@RestController
@RequestMapping("/api/v1/analytics")
public class AnalyticsController {

    private final UserRepository userRepository;
    private final ProblemRepository problemRepository;
    private final SubmissionRepository submissionRepository;
    private final ContestRepository contestRepository;
    private final ContestParticipantRepository contestParticipantRepository;
    private final ArenaMatchRepository matchRepository;
    private final DailyActivityRepository activityRepository;
    private final StreakService streakService;
    private final AchievementService achievementService;

    public AnalyticsController(
            UserRepository userRepository,
            ProblemRepository problemRepository,
            SubmissionRepository submissionRepository,
            ContestRepository contestRepository,
            ContestParticipantRepository contestParticipantRepository,
            ArenaMatchRepository matchRepository,
            DailyActivityRepository activityRepository,
            StreakService streakService,
            AchievementService achievementService
    ) {
        this.userRepository = userRepository;
        this.problemRepository = problemRepository;
        this.submissionRepository = submissionRepository;
        this.contestRepository = contestRepository;
        this.contestParticipantRepository = contestParticipantRepository;
        this.matchRepository = matchRepository;
        this.activityRepository = activityRepository;
        this.streakService = streakService;
        this.achievementService = achievementService;
    }

    @GetMapping("/public-stats")
    @Transactional(readOnly = true)
    public Map<String, Object> publicStats() {
        return Map.of(
                "totalUsers", userRepository.count(),
                "totalProblems", problemRepository.count(),
                "totalSubmissions", submissionRepository.count(),
                "totalContests", contestRepository.count(),
                "totalMatches", matchRepository.count()
        );
    }

    @GetMapping("/topics")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> topics(@AuthenticationPrincipal User user) {
        List<Problem> all = problemRepository.findAll();
        Set<UUID> solvedIds = user != null ? new HashSet<>(submissionRepository.findSolvedProblemIds(user.getId())) : Set.of();

        Map<String, int[]> counts = new LinkedHashMap<>();
        for (Problem p : all) {
            boolean isSolved = solvedIds.contains(p.getId());
            for (String t : p.getTopicsList()) {
                int[] pair = counts.computeIfAbsent(t, k -> new int[]{0, 0});
                pair[0]++;
                if (isSolved) pair[1]++;
            }
        }

        return counts.entrySet().stream()
                .sorted((a, b) -> Integer.compare(b.getValue()[0], a.getValue()[0]))
                .map(e -> Map.<String, Object>of(
                        "topic", e.getKey(),
                        "total", e.getValue()[0],
                        "solved", e.getValue()[1]
                ))
                .toList();
    }

    @GetMapping("/dashboard")
    @Transactional(readOnly = true)
    public Map<String, Object> dashboard(@AuthenticationPrincipal User user) {
        List<UUID> solvedIds = submissionRepository.findSolvedProblemIds(user.getId());
        long totalSubs = submissionRepository.countByUserIdAndRunOnlyFalse(user.getId());
        long acceptedSubs = submissionRepository.countByUserIdAndVerdictAndRunOnlyFalse(user.getId(), Verdict.ACCEPTED);
        double acceptanceRate = totalSubs == 0 ? 0.0 : Math.round((acceptedSubs * 1000.0) / totalSubs) / 10.0;
        int contestCount = contestParticipantRepository.findByUserId(user.getId()).size();

        StreakService.StreakSummary streak = streakService.getSummary(user.getId());

        List<User> ranked = userRepository.findTop50ByOrderByRatingDesc();
        int globalRank = ranked.size() + 1;
        for (int i = 0; i < ranked.size(); i++) {
            if (ranked.get(i).getId().equals(user.getId())) {
                globalRank = i + 1;
                break;
            }
        }

        List<Problem> allProblems = problemRepository.findAll();
        Map<String, Long> byDifficulty = new LinkedHashMap<>();
        Map<String, Long> totalByDifficulty = new LinkedHashMap<>();
        for (Difficulty d : Difficulty.values()) {
            byDifficulty.put(d.name(), submissionRepository.countSolvedByDifficulty(user.getId(), d));
            totalByDifficulty.put(d.name(), allProblems.stream().filter(p -> p.getDifficulty() == d).count());
        }

        List<Map<String, Object>> languages = new ArrayList<>();
        for (Object[] row : submissionRepository.countByLanguageForUser(user.getId())) {
            String lang = row[0] == null ? "unknown" : String.valueOf(row[0]);
            Object cnt = row[1] == null ? 0L : row[1];
            languages.add(Map.of("language", lang, "count", cnt));
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("solvedCount", solvedIds.size());
        result.put("totalProblems", allProblems.size());
        result.put("totalSubmissions", totalSubs);
        result.put("acceptanceRate", acceptanceRate);
        result.put("contestCount", contestCount);
        result.put("rating", user.getRating());
        result.put("xp", user.getXp());
        result.put("level", user.getLevel());
        result.put("globalRank", globalRank);
        result.put("currentStreak", streak.currentStreak());
        result.put("longestStreak", streak.longestStreak());
        result.put("byDifficulty", byDifficulty);
        result.put("totalByDifficulty", totalByDifficulty);
        result.put("languages", languages);
        result.put("achievements", achievementService.getBadgesReadOnly(user));
        return result;
    }

    @GetMapping("/heatmap")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> heatmap(@AuthenticationPrincipal User user) {
        LocalDate since = LocalDate.now(ZoneOffset.UTC).minusDays(364);
        List<DailyActivity> rows = activityRepository.findByUserIdAndActivityDateGreaterThanEqualOrderByActivityDateAsc(user.getId(), since);
        return rows.stream()
                .map(r -> Map.<String, Object>of(
                        "date", r.getActivityDate().toString(),
                        "accepted", r.getAcceptedCount(),
                        "submissions", r.getSubmissionCount()
                )).toList();
    }
}
