package com.codearena.user;

import com.codearena.achievement.AchievementService;
import com.codearena.common.ApiException;
import com.codearena.contest.ContestParticipantRepository;
import com.codearena.problem.Difficulty;
import com.codearena.streak.DailyActivity;
import com.codearena.streak.DailyActivityRepository;
import com.codearena.streak.StreakService;
import com.codearena.submission.SubmissionDtos;
import com.codearena.submission.SubmissionRepository;
import com.codearena.submission.Verdict;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserRepository userRepository;
    private final SubmissionRepository submissionRepository;
    private final StreakService streakService;
    private final DailyActivityRepository activityRepository;
    private final ContestParticipantRepository contestParticipantRepository;
    private final AchievementService achievementService;

    public UserController(
            UserRepository userRepository,
            SubmissionRepository submissionRepository,
            StreakService streakService,
            DailyActivityRepository activityRepository,
            ContestParticipantRepository contestParticipantRepository,
            AchievementService achievementService
    ) {
        this.userRepository = userRepository;
        this.submissionRepository = submissionRepository;
        this.streakService = streakService;
        this.activityRepository = activityRepository;
        this.contestParticipantRepository = contestParticipantRepository;
        this.achievementService = achievementService;
    }

    public record UpdateProfileRequest(
            @Size(min = 3, max = 32) String username,
            @Size(max = 80) String fullName,
            @Size(max = 240) String bio,
            @Size(max = 64) String country,
            @Size(max = 120) String university,
            @Size(max = 40) String preferredLanguage,
            @Size(max = 512) String avatarUrl,
            Boolean publicProfile
    ) {}

    @GetMapping("/{username}")
    @Transactional(readOnly = true)
    public Map<String, Object> publicProfile(
            @PathVariable String username,
            @AuthenticationPrincipal User viewer
    ) {
        User u = userRepository.findByUsernameIgnoreCase(username)
                .orElseThrow(() -> ApiException.notFound("User not found: " + username));

        boolean isSelfOrAdmin = viewer != null &&
                (viewer.getId().equals(u.getId()) || viewer.getRole() == Role.ADMIN);

        if (!u.isPublicProfile() && !isSelfOrAdmin) {
            Map<String, Object> hidden = new LinkedHashMap<>();
            hidden.put("privateProfile", true);
            hidden.put("user", UserDto.fromMinimal(u));
            hidden.put("solvedCount", 0);
            hidden.put("totalSubmissions", 0);
            hidden.put("acceptanceRate", 0.0);
            hidden.put("contestCount", 0);
            hidden.put("currentStreak", 0);
            hidden.put("longestStreak", 0);
            hidden.put("byDifficulty", Map.of());
            hidden.put("languages", List.of());
            hidden.put("recentSubmissions", List.of());
            hidden.put("heatmap", List.of());
            hidden.put("achievements", List.of());
            return hidden;
        }

        int solved = submissionRepository.findSolvedProblemIds(u.getId()).size();
        long totalSubs = submissionRepository.countByUserIdAndRunOnlyFalse(u.getId());
        long acceptedSubs = submissionRepository.countByUserIdAndVerdictAndRunOnlyFalse(u.getId(), Verdict.ACCEPTED);
        double acceptanceRate = totalSubs == 0 ? 0.0 : Math.round((acceptedSubs * 1000.0) / totalSubs) / 10.0;
        int contestCount = contestParticipantRepository.findByUserId(u.getId()).size();
        StreakService.StreakSummary streak = streakService.getSummary(u.getId());

        Map<String, Long> byDifficulty = new LinkedHashMap<>();
        for (Difficulty d : Difficulty.values()) {
            byDifficulty.put(d.name(), submissionRepository.countSolvedByDifficulty(u.getId(), d));
        }

        List<Map<String, Object>> languages = new ArrayList<>();
        for (Object[] row : submissionRepository.countByLanguageForUser(u.getId())) {
            languages.add(Map.of(
                    "language", row[0] == null ? "unknown" : String.valueOf(row[0]),
                    "count", row[1] == null ? 0L : row[1]
            ));
        }

        List<SubmissionDtos.SubmissionSummaryDto> recent = submissionRepository
                .findTop20ByUserIdAndRunOnlyFalseOrderBySubmittedAtDesc(u.getId())
                .stream().limit(8).map(SubmissionDtos.SubmissionSummaryDto::from).toList();

        LocalDate since = LocalDate.now(ZoneOffset.UTC).minusDays(180);
        List<DailyActivity> rows = activityRepository.findByUserIdAndActivityDateGreaterThanEqualOrderByActivityDateAsc(u.getId(), since);
        List<Map<String, Object>> heatmap = rows.stream()
                .map(r -> Map.<String, Object>of(
                        "date", r.getActivityDate().toString(),
                        "accepted", r.getAcceptedCount(),
                        "submissions", r.getSubmissionCount()
                )).toList();

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("privateProfile", false);
        resp.put("user", isSelfOrAdmin ? UserDto.fromPrivate(u) : UserDto.fromPublic(u));
        resp.put("solvedCount", solved);
        resp.put("totalSubmissions", totalSubs);
        resp.put("acceptanceRate", acceptanceRate);
        resp.put("contestCount", contestCount);
        resp.put("currentStreak", streak.currentStreak());
        resp.put("longestStreak", streak.longestStreak());
        resp.put("byDifficulty", byDifficulty);
        resp.put("languages", languages);
        resp.put("recentSubmissions", recent);
        resp.put("heatmap", heatmap);
        resp.put("achievements", achievementService.getBadgesReadOnly(u));
        return resp;
    }

    @PatchMapping("/me")
    @Transactional
    public UserDto updateProfile(@Valid @RequestBody UpdateProfileRequest req, @AuthenticationPrincipal User user) {
        if (req.username() != null && !req.username().isBlank()) {
            String nextUsername = req.username().trim();
            if (!nextUsername.matches("[a-zA-Z0-9_]{3,32}")) {
                throw ApiException.badRequest("Username must be 3-32 characters (letters, numbers, underscore).");
            }
            if (!nextUsername.equalsIgnoreCase(user.getUsername())) {
                if (userRepository.findByUsernameIgnoreCase(nextUsername).isPresent()) {
                    throw ApiException.conflict("Username '" + nextUsername + "' is already taken.");
                }
                user.setUsername(nextUsername);
            }
        }
        if (req.fullName() != null && !req.fullName().isBlank()) user.setFullName(req.fullName().trim());
        if (req.bio() != null) user.setBio(req.bio().trim());
        if (req.country() != null) user.setCountry(req.country().trim());
        if (req.university() != null) user.setUniversity(req.university().trim());
        if (req.preferredLanguage() != null && !req.preferredLanguage().isBlank()) {
            user.setPreferredLanguage(req.preferredLanguage().trim().toLowerCase());
        }
        if (req.avatarUrl() != null) {
            String url = req.avatarUrl().trim();
            user.setAvatarUrl(url.isEmpty() ? null : url);
        }
        if (req.publicProfile() != null) user.setPublicProfile(req.publicProfile());
        return UserDto.fromPrivate(userRepository.save(user));
    }
}
