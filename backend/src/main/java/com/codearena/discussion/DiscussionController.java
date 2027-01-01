package com.codearena.discussion;

import com.codearena.common.ApiException;
import com.codearena.user.User;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/discussions")
public class DiscussionController {

    private final DiscussionRepository discussionRepository;
    private final DiscussionReplyRepository replyRepository;

    public DiscussionController(
            DiscussionRepository discussionRepository,
            DiscussionReplyRepository replyRepository
    ) {
        this.discussionRepository = discussionRepository;
        this.replyRepository = replyRepository;
    }

    public record DiscussionDto(
            UUID id, String title, String body, String category,
            UUID problemId, String authorUsername, int authorRating,
            int likes, int replies, Instant createdAt
    ) {
        public static DiscussionDto from(Discussion d) {
            return new DiscussionDto(
                    d.getId(), d.getTitle(), d.getBody(), d.getCategory(),
                    d.getProblemId(), d.getAuthor().getUsername(), d.getAuthor().getRating(),
                    d.getLikes(), d.getReplies(), d.getCreatedAt()
            );
        }
    }

    public record ReplyDto(
            UUID id, UUID discussionId, String authorUsername,
            int authorRating, String body, Instant createdAt
    ) {
        public static ReplyDto from(DiscussionReply r) {
            return new ReplyDto(
                    r.getId(), r.getDiscussion().getId(),
                    r.getAuthor().getUsername(), r.getAuthor().getRating(),
                    r.getBody(), r.getCreatedAt()
            );
        }
    }

    public record CreateDiscussionRequest(
            @NotBlank @Size(min = 5, max = 180) String title,
            @NotBlank @Size(min = 10, max = 4000) String body,
            @Size(max = 40) String category,
            UUID problemId
    ) {}

    public record CreateReplyRequest(
            @NotBlank @Size(min = 2, max = 2000) String body
    ) {}

    @GetMapping
    public List<DiscussionDto> list(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) UUID problemId
    ) {
        List<Discussion> rows;
        if (problemId != null) {
            rows = discussionRepository.findByProblemIdOrderByCreatedAtDesc(problemId);
        } else if (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)) {
            rows = discussionRepository.findByCategoryIgnoreCaseOrderByCreatedAtDesc(category);
        } else {
            rows = discussionRepository.findAllByOrderByCreatedAtDesc();
        }
        return rows.stream().map(DiscussionDto::from).toList();
    }

    @PostMapping
    @Transactional
    public DiscussionDto create(@Valid @RequestBody CreateDiscussionRequest req, @AuthenticationPrincipal User user) {
        Discussion d = new Discussion();
        d.setAuthor(user);
        d.setTitle(req.title().trim());
        d.setBody(req.body().trim());
        d.setCategory(req.category() == null || req.category().isBlank() ? "DSA" : req.category().trim());
        d.setProblemId(req.problemId());
        return DiscussionDto.from(discussionRepository.save(d));
    }

    @PostMapping("/{id}/like")
    @Transactional
    public Map<String, Integer> like(@PathVariable UUID id) {
        Discussion d = discussionRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Discussion not found."));
        d.setLikes(d.getLikes() + 1);
        discussionRepository.save(d);
        return Map.of("likes", d.getLikes());
    }

    @GetMapping("/{id}/replies")
    @Transactional(readOnly = true)
    public List<ReplyDto> listReplies(@PathVariable UUID id) {
        return replyRepository.findByDiscussionIdOrderByCreatedAtAsc(id)
                .stream().map(ReplyDto::from).toList();
    }

    @PostMapping("/{id}/replies")
    @Transactional
    public ReplyDto addReply(
            @PathVariable UUID id,
            @Valid @RequestBody CreateReplyRequest req,
            @AuthenticationPrincipal User user
    ) {
        Discussion d = discussionRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Discussion not found."));
        DiscussionReply r = new DiscussionReply();
        r.setDiscussion(d);
        r.setAuthor(user);
        r.setBody(req.body().trim());
        DiscussionReply saved = replyRepository.save(r);
        d.setReplies(d.getReplies() + 1);
        discussionRepository.save(d);
        return ReplyDto.from(saved);
    }
}
