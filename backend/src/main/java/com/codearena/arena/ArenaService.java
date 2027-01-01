package com.codearena.arena;

import com.codearena.achievement.AchievementService;
import com.codearena.common.ApiException;
import com.codearena.problem.Difficulty;
import com.codearena.problem.Problem;
import com.codearena.problem.ProblemRepository;
import com.codearena.submission.SubmissionDtos;
import com.codearena.submission.SubmissionService;
import com.codearena.submission.Verdict;
import com.codearena.user.Role;
import com.codearena.user.User;
import com.codearena.user.UserRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
public class ArenaService {

    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final ArenaMatchRepository matchRepository;
    private final RoomParticipantRepository participantRepository;
    private final ProblemRepository problemRepository;
    private final SubmissionService submissionService;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final AchievementService achievementService;

    public ArenaService(
            ArenaMatchRepository matchRepository,
            RoomParticipantRepository participantRepository,
            ProblemRepository problemRepository,
            SubmissionService submissionService,
            UserRepository userRepository,
            SimpMessagingTemplate messagingTemplate,
            AchievementService achievementService
    ) {
        this.matchRepository = matchRepository;
        this.participantRepository = participantRepository;
        this.problemRepository = problemRepository;
        this.submissionService = submissionService;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
        this.achievementService = achievementService;
    }

    public record PlayerInfo(UUID id, String username, int rating, int submissions) {}

    public record RoomProblemDto(UUID id, int problemNumber, String slug, String title, Difficulty difficulty) {}

    public record ParticipantDto(
            UUID userId,
            String username,
            int rating,
            int score,
            int problemsSolved,
            int submissions,
            List<String> solvedSlugs,
            Instant joinedAt,
            Instant lastSolvedAt
    ) {}

    public record MatchDto(
            UUID id,
            String roomCode,
            String roomName,
            ArenaMatch.MatchStatus status,
            Difficulty difficulty,
            String mode,
            boolean isPrivate,
            String problemSlug,
            String problemTitle,
            UUID problemId,
            List<RoomProblemDto> problems,
            List<ParticipantDto> participants,
            PlayerInfo host,
            PlayerInfo guest,
            String winnerUsername,
            int durationSeconds,
            int ratingDelta,
            Instant startedAt,
            Instant endedAt,
            Instant createdAt
    ) {}

    @Transactional
    public MatchDto createRoom(
            User host,
            Difficulty difficulty,
            String mode,
            int durationMinutes,
            List<UUID> problemIds,
            String roomName
    ) {
        Difficulty diff = difficulty == null ? Difficulty.EASY : difficulty;
        List<Problem> selectedProblems = new ArrayList<>();
        if (problemIds != null && !problemIds.isEmpty()) {
            for (UUID pid : problemIds.stream().distinct().limit(3).toList()) {
                problemRepository.findById(pid).ifPresent(selectedProblems::add);
            }
        }
        if (selectedProblems.isEmpty()) {
            List<Problem> pool = problemRepository.findByDifficulty(diff);
            if (pool.isEmpty()) pool = problemRepository.findAll();
            if (pool.isEmpty()) throw ApiException.badRequest("No problems available for Arena.");
            selectedProblems.add(pool.get(RANDOM.nextInt(pool.size())));
        }

        String resolvedMode = (mode == null || mode.isBlank()) ? "CHALLENGE_FRIENDS" : mode.trim().toUpperCase();
        boolean isPrivate = !"MATCHMAKING".equals(resolvedMode);

        ArenaMatch match = new ArenaMatch();
        match.setRoomCode(generateRoomCode());
        match.setRoomName(roomName == null || roomName.isBlank() ? null : roomName.trim());
        match.setDifficulty(selectedProblems.get(0).getDifficulty());
        match.setMode(resolvedMode);
        match.setPrivateRoom(isPrivate);
        match.setProblem(selectedProblems.get(0));
        match.setProblemSlugsCsv(String.join(",", selectedProblems.stream().map(Problem::getSlug).toList()));
        match.setHostUser(host);
        match.setDurationSeconds(Math.max(300, Math.min(durationMinutes, 90) * 60));

        ArenaMatch saved = matchRepository.save(match);
        ensureParticipant(saved, host);

        MatchDto dto = toDto(saved);
        broadcast(dto);
        return dto;
    }

    @Transactional
    public MatchDto joinRoom(String roomCode, User guest) {
        ArenaMatch match = matchRepository.findByRoomCodeIgnoreCase(roomCode.trim())
                .orElseThrow(() -> ApiException.notFound("Room not found: " + roomCode));

        if (match.getHostUser().getId().equals(guest.getId())) {
            ensureParticipant(match, guest);
            return toDto(match);
        }

        Optional<RoomParticipant> existing = participantRepository.findByMatchIdAndUserId(match.getId(), guest.getId());
        if (existing.isPresent()) {
            return toDto(match);
        }

        if (match.getStatus() != ArenaMatch.MatchStatus.WAITING) {
            if (match.getGuestUser() != null && match.getGuestUser().getId().equals(guest.getId())) {
                ensureParticipant(match, guest);
                return toDto(match);
            }
            throw ApiException.conflict("This room has already started or finished.");
        }

        boolean isMatchmaking = "MATCHMAKING".equalsIgnoreCase(match.getMode());
        if (isMatchmaking) {
            match.setGuestUser(guest);
            match.setStatus(ArenaMatch.MatchStatus.ACTIVE);
            match.setStartedAt(Instant.now());
            matchRepository.save(match);
            ensureParticipant(match, guest);
        } else {
            if (match.getGuestUser() == null) {
                match.setGuestUser(guest);
                matchRepository.save(match);
            }
            ensureParticipant(match, guest);
        }

        MatchDto dto = toDto(match);
        broadcast(dto);
        return dto;
    }

    @Transactional
    public MatchDto startRoom(String roomCode, User requester) {
        ArenaMatch match = matchRepository.findByRoomCodeIgnoreCase(roomCode.trim())
                .orElseThrow(() -> ApiException.notFound("Room not found: " + roomCode));
        if (!match.getHostUser().getId().equals(requester.getId()) && requester.getRole() != Role.ADMIN) {
            throw ApiException.forbidden("Only the room host can start the competition.");
        }
        if (match.getStatus() == ArenaMatch.MatchStatus.ACTIVE) {
            return toDto(match);
        }
        if (match.getStatus() != ArenaMatch.MatchStatus.WAITING) {
            throw ApiException.badRequest("Competition cannot be started from status " + match.getStatus());
        }
        match.setStatus(ArenaMatch.MatchStatus.ACTIVE);
        match.setStartedAt(Instant.now());
        MatchDto dto = toDto(matchRepository.save(match));
        broadcast(dto);
        return dto;
    }

    @Transactional
    public MatchDto finishRoom(String roomCode, User requester) {
        ArenaMatch match = matchRepository.findByRoomCodeIgnoreCase(roomCode.trim())
                .orElseThrow(() -> ApiException.notFound("Room not found: " + roomCode));
        boolean isHost = match.getHostUser().getId().equals(requester.getId());
        if (!isHost && requester.getRole() != Role.ADMIN) {
            throw ApiException.forbidden("Only the room host can end the competition.");
        }
        if (match.getStatus() == ArenaMatch.MatchStatus.COMPLETED) {
            return toDto(match);
        }
        finalizeMatch(match);
        MatchDto dto = toDto(matchRepository.save(match));
        broadcast(dto);
        return dto;
    }

    @Transactional
    public MatchDto findOrCreateMatchmaking(User user, Difficulty difficulty) {
        Difficulty diff = difficulty == null ? Difficulty.EASY : difficulty;
        List<ArenaMatch> waiting = matchRepository.findByStatusOrderByCreatedAtDesc(ArenaMatch.MatchStatus.WAITING);
        Optional<ArenaMatch> compatible = waiting.stream()
                .filter(m -> "MATCHMAKING".equalsIgnoreCase(m.getMode()))
                .filter(m -> !m.getHostUser().getId().equals(user.getId()))
                .filter(m -> m.getDifficulty() == diff)
                .min(Comparator.comparingInt(m -> Math.abs(m.getHostUser().getRating() - user.getRating())));

        if (compatible.isPresent()) {
            return joinRoom(compatible.get().getRoomCode(), user);
        }
        return createRoom(user, diff, "MATCHMAKING", 15, null, null);
    }

    @Transactional
    public synchronized Map<String, Object> submitInMatch(
            UUID matchId,
            User user,
            UUID problemId,
            String language,
            String sourceCode
    ) {
        ArenaMatch match = matchRepository.findById(matchId)
                .orElseThrow(() -> ApiException.notFound("Match not found."));

        RoomParticipant rp = participantRepository.findByMatchIdAndUserId(match.getId(), user.getId())
                .orElseGet(() -> {
                    boolean isHostOrGuest = match.getHostUser().getId().equals(user.getId()) ||
                            (match.getGuestUser() != null && match.getGuestUser().getId().equals(user.getId()));
                    if (!isHostOrGuest) {
                        throw ApiException.forbidden("You are not a participant in this room.");
                    }
                    return ensureParticipant(match, user);
                });

        if (match.getStatus() != ArenaMatch.MatchStatus.ACTIVE) {
            throw ApiException.badRequest("Competition is not currently active.");
        }

        List<Problem> roomProblems = resolveRoomProblems(match);
        Problem targetProblem = roomProblems.stream()
                .filter(p -> problemId == null || p.getId().equals(problemId))
                .findFirst()
                .orElseThrow(() -> ApiException.badRequest("Selected problem does not belong to this room."));

        SubmissionDtos.SubmissionExecutionResponse exec = submissionService.submit(
                new SubmissionDtos.SubmitRequest(targetProblem.getId(), language, sourceCode),
                user
        );

        boolean isHost = match.getHostUser().getId().equals(user.getId());
        if (isHost) match.setHostSubmissions(match.getHostSubmissions() + 1);
        else match.setGuestSubmissions(match.getGuestSubmissions() + 1);

        rp.setSubmissionsCount(rp.getSubmissionsCount() + 1);
        Set<String> solvedSlugs = parseCsvSet(rp.getSolvedSlugsCsv());
        if (exec.verdict() == Verdict.ACCEPTED && !solvedSlugs.contains(targetProblem.getSlug())) {
            solvedSlugs.add(targetProblem.getSlug());
            rp.setSolvedSlugsCsv(String.join(",", solvedSlugs));
            rp.setProblemsSolved(solvedSlugs.size());
            long elapsedSec = match.getStartedAt() == null ? 0 :
                    Math.max(0, Duration.between(match.getStartedAt(), Instant.now()).toSeconds());
            int speedBonus = (int) Math.max(0, Math.min(50, (match.getDurationSeconds() - elapsedSec) * 50 / Math.max(1, match.getDurationSeconds())));
            rp.setScore(rp.getScore() + 100 + speedBonus);
            rp.setLastSolvedAt(Instant.now());
        }
        participantRepository.save(rp);

        // Auto-finish if 1v1 matchmaking got an AC, or a participant solved every problem in the room.
        boolean isMatchmaking = "MATCHMAKING".equalsIgnoreCase(match.getMode());
        if (exec.verdict() == Verdict.ACCEPTED && (isMatchmaking || solvedSlugs.size() >= roomProblems.size())) {
            finalizeMatch(match);
        }

        MatchDto dto = toDto(matchRepository.save(match));
        broadcast(dto);
        return Map.of("execution", exec, "match", dto);
    }

    @Transactional(readOnly = true)
    public List<MatchDto> recentMatches(User viewer) {
        Set<UUID> myMatchIds = new HashSet<>();
        if (viewer != null) {
            for (RoomParticipant rp : participantRepository.findByUserId(viewer.getId())) {
                myMatchIds.add(rp.getMatch().getId());
            }
        }
        return matchRepository.findTop15ByOrderByCreatedAtDesc().stream()
                .filter(m -> {
                    if (!m.isPrivateRoom() || "MATCHMAKING".equalsIgnoreCase(m.getMode())) return true;
                    if (viewer == null) return false;
                    if (viewer.getRole() == Role.ADMIN) return true;
                    return m.getHostUser().getId().equals(viewer.getId())
                            || (m.getGuestUser() != null && m.getGuestUser().getId().equals(viewer.getId()))
                            || myMatchIds.contains(m.getId());
                })
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public MatchDto getByRoomCode(String roomCode, User viewer) {
        ArenaMatch match = matchRepository.findByRoomCodeIgnoreCase(roomCode.trim())
                .orElseThrow(() -> ApiException.notFound("Room not found."));
        return toDto(match);
    }

    private void finalizeMatch(ArenaMatch match) {
        List<RoomParticipant> ranked = participantRepository.findByMatchIdOrderByScoreDescProblemsSolvedDescLastSolvedAtAsc(match.getId());
        match.setStatus(ArenaMatch.MatchStatus.COMPLETED);
        match.setEndedAt(Instant.now());

        if (!ranked.isEmpty() && match.getWinnerUser() == null && ranked.get(0).getProblemsSolved() > 0) {
            User winner = ranked.get(0).getUser();
            match.setWinnerUser(winner);
            int delta = ranked.size() >= 2 ? 18 : 0;
            match.setRatingDelta(delta);

            if (delta > 0) {
                winner.setDuelWins(winner.getDuelWins() + 1);
                winner.setDuelMatches(winner.getDuelMatches() + 1);
                winner.setRating(winner.getRating() + delta);
                userRepository.save(winner);
                achievementService.evaluateAndPersist(winner);

                for (int i = 1; i < ranked.size(); i++) {
                    User other = ranked.get(i).getUser();
                    other.setDuelMatches(other.getDuelMatches() + 1);
                    other.setRating(Math.max(800, other.getRating() - (delta / 2)));
                    userRepository.save(other);
                }
            }
        }
    }

    private RoomParticipant ensureParticipant(ArenaMatch match, User user) {
        return participantRepository.findByMatchIdAndUserId(match.getId(), user.getId()).orElseGet(() -> {
            RoomParticipant rp = new RoomParticipant();
            rp.setMatch(match);
            rp.setUser(user);
            return participantRepository.save(rp);
        });
    }

    private List<Problem> resolveRoomProblems(ArenaMatch match) {
        List<Problem> list = new ArrayList<>();
        if (match.getProblemSlugsCsv() != null && !match.getProblemSlugsCsv().isBlank()) {
            for (String slug : match.getProblemSlugsCsv().split(",")) {
                String clean = slug.trim();
                if (!clean.isEmpty()) {
                    problemRepository.findBySlug(clean).ifPresent(list::add);
                }
            }
        }
        if (list.isEmpty()) {
            list.add(match.getProblem());
        }
        return list;
    }

    private MatchDto toDto(ArenaMatch m) {
        List<RoomProblemDto> problems = resolveRoomProblems(m).stream()
                .map(p -> new RoomProblemDto(p.getId(), p.getProblemNumber(), p.getSlug(), p.getTitle(), p.getDifficulty()))
                .toList();

        List<RoomParticipant> partRows = participantRepository.findByMatchIdOrderByScoreDescProblemsSolvedDescLastSolvedAtAsc(m.getId());
        List<ParticipantDto> participants = new ArrayList<>();
        if (partRows.isEmpty()) {
            participants.add(new ParticipantDto(m.getHostUser().getId(), m.getHostUser().getUsername(),
                    m.getHostUser().getRating(), 0, 0, m.getHostSubmissions(), List.of(), m.getCreatedAt(), null));
            if (m.getGuestUser() != null) {
                participants.add(new ParticipantDto(m.getGuestUser().getId(), m.getGuestUser().getUsername(),
                        m.getGuestUser().getRating(), 0, 0, m.getGuestSubmissions(), List.of(), m.getCreatedAt(), null));
            }
        } else {
            for (RoomParticipant rp : partRows) {
                participants.add(new ParticipantDto(
                        rp.getUser().getId(),
                        rp.getUser().getUsername(),
                        rp.getUser().getRating(),
                        rp.getScore(),
                        rp.getProblemsSolved(),
                        rp.getSubmissionsCount(),
                        new ArrayList<>(parseCsvSet(rp.getSolvedSlugsCsv())),
                        rp.getJoinedAt(),
                        rp.getLastSolvedAt()
                ));
            }
        }

        PlayerInfo host = new PlayerInfo(m.getHostUser().getId(), m.getHostUser().getUsername(), m.getHostUser().getRating(), m.getHostSubmissions());
        PlayerInfo guest = m.getGuestUser() == null ? null :
                new PlayerInfo(m.getGuestUser().getId(), m.getGuestUser().getUsername(), m.getGuestUser().getRating(), m.getGuestSubmissions());

        return new MatchDto(
                m.getId(), m.getRoomCode(), m.getRoomName(), m.getStatus(),
                m.getDifficulty(), m.getMode(), m.isPrivateRoom(),
                m.getProblem().getSlug(), m.getProblem().getTitle(), m.getProblem().getId(),
                problems, participants, host, guest,
                m.getWinnerUser() == null ? null : m.getWinnerUser().getUsername(),
                m.getDurationSeconds(), m.getRatingDelta(), m.getStartedAt(), m.getEndedAt(), m.getCreatedAt()
        );
    }

    private Set<String> parseCsvSet(String csv) {
        Set<String> set = new LinkedHashSet<>();
        if (csv != null && !csv.isBlank()) {
            for (String s : csv.split(",")) {
                if (!s.trim().isEmpty()) set.add(s.trim());
            }
        }
        return set;
    }

    private void broadcast(MatchDto dto) {
        messagingTemplate.convertAndSend("/topic/arena/" + dto.roomCode(), dto);
    }

    private String generateRoomCode() {
        StringBuilder sb = new StringBuilder(6);
        for (int i = 0; i < 6; i++) {
            sb.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
        }
        return sb.toString();
    }
}
