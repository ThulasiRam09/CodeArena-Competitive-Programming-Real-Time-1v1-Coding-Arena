package com.codearena.streak;

import com.codearena.user.User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.UUID;

@Service
public class StreakService {

    private final DailyActivityRepository activityRepository;
    private final StreakRepository streakRepository;

    public StreakService(DailyActivityRepository activityRepository, StreakRepository streakRepository) {
        this.activityRepository = activityRepository;
        this.streakRepository = streakRepository;
    }

    @Transactional
    public void recordSubmission(User user, boolean accepted) {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);

        DailyActivity activity = activityRepository.findByUserIdAndActivityDate(user.getId(), today)
                .orElseGet(() -> {
                    DailyActivity created = new DailyActivity();
                    created.setUser(user);
                    created.setActivityDate(today);
                    return created;
                });

        activity.setSubmissionCount(activity.getSubmissionCount() + 1);
        if (accepted) {
            activity.setAcceptedCount(activity.getAcceptedCount() + 1);
        }
        activityRepository.save(activity);

        if (!accepted) {
            return;
        }

        Streak streak = streakRepository.findByUserId(user.getId()).orElseGet(() -> {
            Streak created = new Streak();
            created.setUser(user);
            return created;
        });

        LocalDate last = streak.getLastActiveDate();
        if (last == null) {
            streak.setCurrentStreak(1);
        } else if (last.equals(today)) {
            // Already counted today — prevent duplicate streak increment.
            return;
        } else if (last.equals(today.minusDays(1))) {
            streak.setCurrentStreak(streak.getCurrentStreak() + 1);
        } else {
            streak.setCurrentStreak(1);
        }

        streak.setLastActiveDate(today);
        if (streak.getCurrentStreak() > streak.getLongestStreak()) {
            streak.setLongestStreak(streak.getCurrentStreak());
        }
        streakRepository.save(streak);
    }

    public StreakSummary getSummary(UUID userId) {
        return streakRepository.findByUserId(userId)
                .map(s -> new StreakSummary(s.getCurrentStreak(), s.getLongestStreak(), s.getLastActiveDate()))
                .orElse(new StreakSummary(0, 0, null));
    }

    public record StreakSummary(int currentStreak, int longestStreak, LocalDate lastActiveDate) {}
}
