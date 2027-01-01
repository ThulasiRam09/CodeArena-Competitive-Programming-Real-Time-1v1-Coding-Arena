package com.codearena.achievement;

import com.codearena.contest.ContestParticipantRepository;
import com.codearena.streak.StreakService;
import com.codearena.submission.SubmissionRepository;
import com.codearena.user.User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
public class AchievementService {

    public record BadgeSpec(String code, String title, String description, String icon) {}

    public record AchievementDto(
            String code,
            String title,
            String description,
            String icon,
            boolean unlocked,
            Instant unlockedAt
    ) {}

    private static final List<BadgeSpec> CATALOG = List.of(
            new BadgeSpec("FIRST_SOLVE", "First Solve", "Solve your first coding problem.", "sparkles"),
            new BadgeSpec("SOLVED_10", "10 Problems Solved", "Build consistent problem-solving momentum.", "target"),
            new BadgeSpec("SOLVED_25", "25 Problems Solved", "Steady mastery across core algorithms.", "zap"),
            new BadgeSpec("SOLVED_50", "50 Problems Solved", "Halfway to competitive mastery.", "award"),
            new BadgeSpec("SOLVED_100", "100 Problems Solved", "Century club problem solver.", "crown"),
            new BadgeSpec("STREAK_7", "7-Day Coding Streak", "Maintain 7 consecutive UTC coding days.", "flame"),
            new BadgeSpec("STREAK_30", "30-Day Coding Streak", "Unbreakable 30-day practice habit.", "flame"),
            new BadgeSpec("DUEL_WINNER", "Duel Winner", "Win a live 1v1 coding battle in Arena.", "swords"),
            new BadgeSpec("CONTEST_COMPETITOR", "Contest Competitor", "Register and participate in a contest.", "trophy"),
            new BadgeSpec("POLYGLOT_3", "Polyglot Coder", "Submit solutions in 3 or more languages.", "code")
    );

    private final UserAchievementRepository achievementRepository;
    private final SubmissionRepository submissionRepository;
    private final StreakService streakService;
    private final ContestParticipantRepository contestParticipantRepository;

    public AchievementService(
            UserAchievementRepository achievementRepository,
            SubmissionRepository submissionRepository,
            StreakService streakService,
            ContestParticipantRepository contestParticipantRepository
    ) {
        this.achievementRepository = achievementRepository;
        this.submissionRepository = submissionRepository;
        this.streakService = streakService;
        this.contestParticipantRepository = contestParticipantRepository;
    }

    @Transactional
    public List<AchievementDto> evaluateAndPersist(User user) {
        int solved = submissionRepository.findSolvedProblemIds(user.getId()).size();
        StreakService.StreakSummary streak = streakService.getSummary(user.getId());
        int contests = contestParticipantRepository.findByUserId(user.getId()).size();
        int langCount = submissionRepository.countByLanguageForUser(user.getId()).size();

        Map<String, Boolean> eligibility = new LinkedHashMap<>();
        eligibility.put("FIRST_SOLVE", solved >= 1);
        eligibility.put("SOLVED_10", solved >= 10);
        eligibility.put("SOLVED_25", solved >= 25);
        eligibility.put("SOLVED_50", solved >= 50);
        eligibility.put("SOLVED_100", solved >= 100);
        eligibility.put("STREAK_7", streak.longestStreak() >= 7);
        eligibility.put("STREAK_30", streak.longestStreak() >= 30);
        eligibility.put("DUEL_WINNER", user.getDuelWins() >= 1);
        eligibility.put("CONTEST_COMPETITOR", contests >= 1);
        eligibility.put("POLYGLOT_3", langCount >= 3);

        Map<String, UserAchievement> existingMap = new HashMap<>();
        for (UserAchievement ua : achievementRepository.findByUserIdOrderByUnlockedAtDesc(user.getId())) {
            existingMap.put(ua.getCode(), ua);
        }

        List<AchievementDto> result = new ArrayList<>();
        for (BadgeSpec spec : CATALOG) {
            UserAchievement existing = existingMap.get(spec.code());
            boolean eligible = Boolean.TRUE.equals(eligibility.get(spec.code()));
            if (existing == null && eligible) {
                UserAchievement created = new UserAchievement();
                created.setUser(user);
                created.setCode(spec.code());
                created.setTitle(spec.title());
                created.setDescription(spec.description());
                created.setIcon(spec.icon());
                existing = achievementRepository.save(created);
                existingMap.put(spec.code(), existing);
            }
            result.add(new AchievementDto(
                    spec.code(),
                    spec.title(),
                    spec.description(),
                    spec.icon(),
                    existing != null,
                    existing != null ? existing.getUnlockedAt() : null
            ));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public List<AchievementDto> getBadgesReadOnly(User user) {
        int solved = submissionRepository.findSolvedProblemIds(user.getId()).size();
        StreakService.StreakSummary streak = streakService.getSummary(user.getId());
        int contests = contestParticipantRepository.findByUserId(user.getId()).size();
        int langCount = submissionRepository.countByLanguageForUser(user.getId()).size();

        Map<String, UserAchievement> existingMap = new HashMap<>();
        for (UserAchievement ua : achievementRepository.findByUserIdOrderByUnlockedAtDesc(user.getId())) {
            existingMap.put(ua.getCode(), ua);
        }

        Map<String, Boolean> eligibility = Map.of(
                "FIRST_SOLVE", solved >= 1,
                "SOLVED_10", solved >= 10,
                "SOLVED_25", solved >= 25,
                "SOLVED_50", solved >= 50,
                "SOLVED_100", solved >= 100,
                "STREAK_7", streak.longestStreak() >= 7,
                "STREAK_30", streak.longestStreak() >= 30,
                "DUEL_WINNER", user.getDuelWins() >= 1,
                "CONTEST_COMPETITOR", contests >= 1,
                "POLYGLOT_3", langCount >= 3
        );

        List<AchievementDto> result = new ArrayList<>();
        for (BadgeSpec spec : CATALOG) {
            UserAchievement existing = existingMap.get(spec.code());
            boolean unlocked = existing != null || Boolean.TRUE.equals(eligibility.get(spec.code()));
            result.add(new AchievementDto(
                    spec.code(),
                    spec.title(),
                    spec.description(),
                    spec.icon(),
                    unlocked,
                    existing != null ? existing.getUnlockedAt() : null
            ));
        }
        return result;
    }
}
