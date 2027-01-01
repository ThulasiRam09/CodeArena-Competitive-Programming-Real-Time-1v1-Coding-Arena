package com.codearena.common;

import com.codearena.problem.ProblemRepository;
import com.codearena.user.UserRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/search")
public class SearchController {

    private final ProblemRepository problemRepository;
    private final UserRepository userRepository;

    public SearchController(ProblemRepository problemRepository, UserRepository userRepository) {
        this.problemRepository = problemRepository;
        this.userRepository = userRepository;
    }

    @GetMapping
    public Map<String, Object> search(@RequestParam(defaultValue = "") String q) {
        String query = q.trim();
        if (query.isEmpty()) {
            return Map.of("problems", List.of(), "users", List.of());
        }

        var problems = problemRepository
                .findTop20ByTitleContainingIgnoreCaseOrTopicsCsvContainingIgnoreCase(query, query)
                .stream()
                .limit(8)
                .map(p -> Map.of(
                        "slug", p.getSlug(),
                        "title", p.getTitle(),
                        "difficulty", p.getDifficulty().name(),
                        "problemNumber", p.getProblemNumber()
                )).toList();

        var users = userRepository
                .findByUsernameContainingIgnoreCaseOrFullNameContainingIgnoreCase(query, query)
                .stream()
                .limit(5)
                .map(u -> Map.of(
                        "username", u.getUsername(),
                        "fullName", u.getFullName(),
                        "rating", u.getRating()
                )).toList();

        return Map.of("problems", problems, "users", users);
    }
}
