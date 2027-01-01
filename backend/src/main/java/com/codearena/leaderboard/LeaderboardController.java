package com.codearena.leaderboard;

import com.codearena.submission.SubmissionRepository;
import com.codearena.user.User;
import com.codearena.user.UserRepository;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/v1/leaderboard")
public class LeaderboardController {

    private final UserRepository userRepository;
    private final SubmissionRepository submissionRepository;

    public LeaderboardController(UserRepository userRepository, SubmissionRepository submissionRepository) {
        this.userRepository = userRepository;
        this.submissionRepository = submissionRepository;
    }

    public record LeaderboardEntryDto(
            int rank,
            String username,
            String fullName,
            String country,
            int rating,
            int xp,
            int level,
            int solvedCount,
            int duelWins,
            int duelMatches,
            double winRate
    ) {}

    @GetMapping
    public List<LeaderboardEntryDto> getLeaderboard(
            @RequestParam(defaultValue = "global") String scope
    ) {
        List<User> users = userRepository.findTop50ByOrderByRatingDesc();
        List<LeaderboardEntryDto> entries = new ArrayList<>();
        int rank = 1;
        for (User u : users) {
            int solved = submissionRepository.findSolvedProblemIds(u.getId()).size();
            double winRate = u.getDuelMatches() == 0 ? 0.0 :
                    Math.round((u.getDuelWins() * 1000.0) / u.getDuelMatches()) / 10.0;
            entries.add(new LeaderboardEntryDto(
                    rank++, u.getUsername(), u.getFullName(), u.getCountry(),
                    u.getRating(), u.getXp(), u.getLevel(), solved,
                    u.getDuelWins(), u.getDuelMatches(), winRate
            ));
        }
        return entries;
    }
}
