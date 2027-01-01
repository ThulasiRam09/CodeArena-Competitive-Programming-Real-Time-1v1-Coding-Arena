package com.codearena.problem;

import com.codearena.common.ApiException;
import com.codearena.common.PageResponse;
import com.codearena.submission.SubmissionRepository;
import com.codearena.user.User;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;

@Service
public class ProblemService {

    private static final Random RANDOM = new Random();
    private static final int TARGET_BANK_SIZE = 150;

    private final ProblemRepository problemRepository;
    private final TestCaseRepository testCaseRepository;
    private final SavedProblemRepository savedProblemRepository;
    private final SubmissionRepository submissionRepository;
    private final ProblemReactionRepository reactionRepository;
    private final ProblemNoteRepository noteRepository;

    public ProblemService(
            ProblemRepository problemRepository,
            TestCaseRepository testCaseRepository,
            SavedProblemRepository savedProblemRepository,
            SubmissionRepository submissionRepository,
            ProblemReactionRepository reactionRepository,
            ProblemNoteRepository noteRepository
    ) {
        this.problemRepository = problemRepository;
        this.testCaseRepository = testCaseRepository;
        this.savedProblemRepository = savedProblemRepository;
        this.submissionRepository = submissionRepository;
        this.reactionRepository = reactionRepository;
        this.noteRepository = noteRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProblemDtos.ProblemSummaryDto> listProblems(
            String query,
            Difficulty difficulty,
            String topic,
            String company,
            String status,
            String sortBy,
            int page,
            int size,
            User user
    ) {
        int clampedSize = Math.max(1, Math.min(size, 150));
        Sort sort = switch (sortBy == null ? "number" : sortBy) {
            case "difficulty" -> Sort.by(Sort.Direction.ASC, "difficulty", "problemNumber");
            case "popular" -> Sort.by(Sort.Direction.DESC, "totalSubmissions");
            case "points" -> Sort.by(Sort.Direction.DESC, "points");
            default -> Sort.by(Sort.Direction.ASC, "problemNumber");
        };

        Set<UUID> solvedIds = user != null ? new HashSet<>(submissionRepository.findSolvedProblemIds(user.getId())) : Set.of();
        Set<UUID> attemptedIds = user != null ? new HashSet<>(submissionRepository.findAttemptedProblemIds(user.getId())) : Set.of();
        Set<UUID> savedIds = new HashSet<>();
        Set<UUID> revisionIds = new HashSet<>();
        if (user != null) {
            for (SavedProblem sp : savedProblemRepository.findByUserId(user.getId())) {
                if (sp.isBookmarked()) savedIds.add(sp.getProblem().getId());
                if (sp.isInRevisionList()) revisionIds.add(sp.getProblem().getId());
            }
        }

        Set<UUID> attemptedOnlyIds = new HashSet<>(attemptedIds);
        attemptedOnlyIds.removeAll(solvedIds);

        Specification<Problem> spec = (root, cq, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (query != null && !query.isBlank()) {
                String trimmed = query.trim();
                String pattern = "%" + trimmed.toLowerCase() + "%";
                String numericCandidate = trimmed.startsWith("#") ? trimmed.substring(1).trim() : trimmed;
                Integer parsedNum = null;
                try {
                    if (!numericCandidate.isEmpty() && numericCandidate.chars().allMatch(Character::isDigit)) {
                        parsedNum = Integer.parseInt(numericCandidate);
                    }
                } catch (NumberFormatException ignored) {
                    parsedNum = null;
                }

                if (parsedNum != null) {
                    preds.add(cb.or(
                            cb.equal(root.get("problemNumber"), parsedNum),
                            cb.like(cb.lower(root.get("title")), pattern),
                            cb.like(cb.lower(root.get("slug")), pattern)
                    ));
                } else {
                    preds.add(cb.or(
                            cb.like(cb.lower(root.get("title")), pattern),
                            cb.like(cb.lower(root.get("topicsCsv")), pattern),
                            cb.like(cb.lower(root.get("slug")), pattern)
                    ));
                }
            }
            if (difficulty != null) {
                preds.add(cb.equal(root.get("difficulty"), difficulty));
            }
            if (topic != null && !topic.isBlank()) {
                preds.add(cb.like(cb.lower(root.get("topicsCsv")), "%" + topic.trim().toLowerCase() + "%"));
            }
            if (company != null && !company.isBlank()) {
                preds.add(cb.like(cb.lower(root.get("companiesCsv")), "%" + company.trim().toLowerCase() + "%"));
            }
            if (status != null && !status.isBlank() && user != null) {
                switch (status.toLowerCase()) {
                    case "solved" -> preds.add(solvedIds.isEmpty() ? cb.disjunction() : root.get("id").in(solvedIds));
                    case "attempted" -> preds.add(attemptedOnlyIds.isEmpty() ? cb.disjunction() : root.get("id").in(attemptedOnlyIds));
                    case "bookmarked" -> preds.add(savedIds.isEmpty() ? cb.disjunction() : root.get("id").in(savedIds));
                    case "revision" -> preds.add(revisionIds.isEmpty() ? cb.disjunction() : root.get("id").in(revisionIds));
                    case "todo", "unsolved" -> {
                        if (!solvedIds.isEmpty()) preds.add(cb.not(root.get("id").in(solvedIds)));
                    }
                    default -> {}
                }
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };

        Page<Problem> result = problemRepository.findAll(spec, PageRequest.of(Math.max(0, page), clampedSize, sort));
        return PageResponse.from(result.map(p -> ProblemDtos.ProblemSummaryDto.from(
                p,
                solvedIds.contains(p.getId()),
                attemptedIds.contains(p.getId()),
                savedIds.contains(p.getId()),
                revisionIds.contains(p.getId())
        )));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDailyChallenge(User user) {
        List<Problem> all = problemRepository.findAll(Sort.by(Sort.Direction.ASC, "problemNumber"));
        if (all.isEmpty()) {
            throw ApiException.notFound("No problems available.");
        }
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        int idx = (int) Math.floorMod(today.toEpochDay(), all.size());
        Problem p = all.get(idx);

        boolean solved = user != null && submissionRepository.findSolvedProblemIds(user.getId()).contains(p.getId());
        boolean attempted = user != null && submissionRepository.findAttemptedProblemIds(user.getId()).contains(p.getId());
        Optional<SavedProblem> sp = user != null ? savedProblemRepository.findByUserIdAndProblemId(user.getId(), p.getId()) : Optional.empty();

        return Map.of(
                "date", today.toString(),
                "problem", ProblemDtos.ProblemSummaryDto.from(
                        p,
                        solved,
                        attempted,
                        sp.map(SavedProblem::isBookmarked).orElse(false),
                        sp.map(SavedProblem::isInRevisionList).orElse(false)
                )
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getProgress(User user) {
        List<Problem> all = problemRepository.findAll();
        Set<UUID> solvedIds = user != null ? new HashSet<>(submissionRepository.findSolvedProblemIds(user.getId())) : Set.of();

        Map<String, Map<String, Integer>> byDifficulty = new LinkedHashMap<>();
        for (Difficulty d : Difficulty.values()) {
            int total = 0;
            int solved = 0;
            for (Problem p : all) {
                if (p.getDifficulty() == d) {
                    total++;
                    if (solvedIds.contains(p.getId())) solved++;
                }
            }
            byDifficulty.put(d.name(), Map.of("solved", solved, "total", total));
        }

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("totalProblems", all.size());
        resp.put("targetBank", TARGET_BANK_SIZE);
        resp.put("solvedTotal", solvedIds.size());
        resp.put("byDifficulty", byDifficulty);
        return resp;
    }

    @Transactional(readOnly = true)
    public ProblemDtos.ProblemDetailDto getBySlug(String slug, User user) {
        Problem p = problemRepository.findBySlug(slug)
                .orElseThrow(() -> ApiException.notFound("Problem not found: " + slug));

        List<TestCase> allCases = testCaseRepository.findByProblemIdOrderBySortOrderAsc(p.getId());
        List<ProblemDtos.SampleTestCaseDto> samples = allCases.stream()
                .filter(tc -> !tc.isHidden())
                .map(ProblemDtos.SampleTestCaseDto::from)
                .toList();
        int hiddenCount = (int) allCases.stream().filter(TestCase::isHidden).count();

        boolean solved = user != null && submissionRepository.findSolvedProblemIds(user.getId()).contains(p.getId());
        Optional<SavedProblem> sp = user != null ? savedProblemRepository.findByUserIdAndProblemId(user.getId(), p.getId()) : Optional.empty();
        boolean bookmarked = sp.map(SavedProblem::isBookmarked).orElse(false);
        boolean inRevision = sp.map(SavedProblem::isInRevisionList).orElse(false);

        long likesCount = reactionRepository.countByProblemIdAndReaction(p.getId(), "LIKE");
        long dislikesCount = reactionRepository.countByProblemIdAndReaction(p.getId(), "DISLIKE");
        String userReaction = user == null ? null :
                reactionRepository.findByUserIdAndProblemId(user.getId(), p.getId())
                        .map(ProblemReaction::getReaction).orElse(null);

        List<Problem> ordered = problemRepository.findAll(Sort.by(Sort.Direction.ASC, "problemNumber"));
        String prevSlug = null;
        String nextSlug = null;
        for (int i = 0; i < ordered.size(); i++) {
            if (ordered.get(i).getId().equals(p.getId())) {
                if (i > 0) prevSlug = ordered.get(i - 1).getSlug();
                if (i + 1 < ordered.size()) nextSlug = ordered.get(i + 1).getSlug();
                break;
            }
        }

        List<String> topics = p.getTopicsList();
        String primaryTopic = topics.isEmpty() ? "" : topics.get(0).toLowerCase();
        List<ProblemDtos.RelatedProblemDto> related = ordered.stream()
                .filter(other -> !other.getId().equals(p.getId()))
                .filter(other -> !primaryTopic.isEmpty() && other.getTopicsCsv().toLowerCase().contains(primaryTopic))
                .limit(4)
                .map(other -> new ProblemDtos.RelatedProblemDto(
                        other.getSlug(), other.getTitle(), other.getProblemNumber(), other.getDifficulty()
                ))
                .toList();

        List<String> hintsList = p.getHints() == null || p.getHints().isBlank()
                ? List.of()
                : Arrays.stream(p.getHints().split("\\|\\|")).map(String::trim).filter(s -> !s.isEmpty()).toList();

        return new ProblemDtos.ProblemDetailDto(
                p.getId(), p.getProblemNumber(), p.getSlug(), p.getTitle(),
                p.getDifficulty(), p.getDescription(), p.getInputFormat(),
                p.getOutputFormat(), p.getConstraints(), hintsList,
                p.getEditorial() == null ? "" : p.getEditorial(),
                p.getStarterCodeJson(),
                topics, p.getCompaniesList(), p.getTimeLimitMs(), p.getMemoryLimitMb(),
                p.getAcceptanceRate(), p.getTotalSubmissions(), p.getAcceptedSubmissions(),
                p.getPoints(), hiddenCount, samples, solved, bookmarked, inRevision,
                likesCount, dislikesCount, userReaction, prevSlug, nextSlug, related
        );
    }

    @Transactional(readOnly = true)
    public String getRandomSlug() {
        List<Problem> all = problemRepository.findAll();
        if (all.isEmpty()) throw ApiException.notFound("No problems available.");
        return all.get(RANDOM.nextInt(all.size())).getSlug();
    }

    @Transactional
    public boolean toggleBookmark(UUID problemId, User user) {
        Problem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> ApiException.notFound("Problem not found."));
        Optional<SavedProblem> existingOpt = savedProblemRepository.findByUserIdAndProblemId(user.getId(), problemId);
        if (existingOpt.isPresent()) {
            SavedProblem sp = existingOpt.get();
            boolean next = !sp.isBookmarked();
            if (!next && !sp.isInRevisionList()) {
                savedProblemRepository.delete(sp);
            } else {
                sp.setBookmarked(next);
                savedProblemRepository.save(sp);
            }
            return next;
        }
        SavedProblem sp = new SavedProblem();
        sp.setUser(user);
        sp.setProblem(problem);
        sp.setBookmarked(true);
        sp.setInRevisionList(false);
        savedProblemRepository.save(sp);
        return true;
    }

    @Transactional
    public boolean toggleRevision(UUID problemId, User user) {
        Problem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> ApiException.notFound("Problem not found."));
        Optional<SavedProblem> existingOpt = savedProblemRepository.findByUserIdAndProblemId(user.getId(), problemId);
        if (existingOpt.isPresent()) {
            SavedProblem sp = existingOpt.get();
            boolean next = !sp.isInRevisionList();
            if (!next && !sp.isBookmarked()) {
                savedProblemRepository.delete(sp);
            } else {
                sp.setInRevisionList(next);
                savedProblemRepository.save(sp);
            }
            return next;
        }
        SavedProblem sp = new SavedProblem();
        sp.setUser(user);
        sp.setProblem(problem);
        sp.setBookmarked(false);
        sp.setInRevisionList(true);
        savedProblemRepository.save(sp);
        return true;
    }

    @Transactional
    public Map<String, Object> toggleReaction(UUID problemId, String reaction, User user) {
        Problem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> ApiException.notFound("Problem not found."));
        String normalized = reaction == null ? "" : reaction.trim().toUpperCase();
        if (!"LIKE".equals(normalized) && !"DISLIKE".equals(normalized)) {
            throw ApiException.badRequest("Reaction must be LIKE or DISLIKE.");
        }

        Optional<ProblemReaction> existingOpt = reactionRepository.findByUserIdAndProblemId(user.getId(), problemId);
        String userReaction;
        if (existingOpt.isPresent()) {
            ProblemReaction pr = existingOpt.get();
            if (normalized.equals(pr.getReaction())) {
                reactionRepository.delete(pr);
                userReaction = null;
            } else {
                pr.setReaction(normalized);
                pr.setUpdatedAt(Instant.now());
                reactionRepository.save(pr);
                userReaction = normalized;
            }
        } else {
            ProblemReaction pr = new ProblemReaction();
            pr.setUser(user);
            pr.setProblem(problem);
            pr.setReaction(normalized);
            pr.setUpdatedAt(Instant.now());
            reactionRepository.save(pr);
            userReaction = normalized;
        }

        long likes = reactionRepository.countByProblemIdAndReaction(problemId, "LIKE");
        long dislikes = reactionRepository.countByProblemIdAndReaction(problemId, "DISLIKE");
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("likesCount", likes);
        resp.put("dislikesCount", dislikes);
        resp.put("userReaction", userReaction);
        return resp;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getNote(UUID problemId, User user) {
        Optional<ProblemNote> noteOpt = noteRepository.findByUserIdAndProblemId(user.getId(), problemId);
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("content", noteOpt.map(ProblemNote::getContent).orElse(""));
        resp.put("updatedAt", noteOpt.map(ProblemNote::getUpdatedAt).orElse(null));
        return resp;
    }

    @Transactional
    public Map<String, Object> saveNote(UUID problemId, String content, User user) {
        Problem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> ApiException.notFound("Problem not found."));
        String safe = content == null ? "" : (content.length() > 8000 ? content.substring(0, 8000) : content);
        ProblemNote note = noteRepository.findByUserIdAndProblemId(user.getId(), problemId).orElseGet(() -> {
            ProblemNote created = new ProblemNote();
            created.setUser(user);
            created.setProblem(problem);
            return created;
        });
        note.setContent(safe);
        note.setUpdatedAt(Instant.now());
        noteRepository.save(note);
        return Map.of("content", note.getContent(), "updatedAt", note.getUpdatedAt());
    }
}
