package com.codearena.submission;

import com.codearena.user.User;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/drafts")
public class CodeDraftController {

    private final CodeDraftRepository draftRepository;

    public CodeDraftController(CodeDraftRepository draftRepository) {
        this.draftRepository = draftRepository;
    }

    public record SaveDraftRequest(@NotNull @Size(max = 65000) String sourceCode) {}

    @GetMapping("/{slug}/{language}")
    @Transactional(readOnly = true)
    public Map<String, Object> getDraft(
            @PathVariable String slug,
            @PathVariable String language,
            @AuthenticationPrincipal User user
    ) {
        String lang = language.trim().toLowerCase();
        return draftRepository.findByUserIdAndProblemSlugAndLanguage(user.getId(), slug, lang)
                .<Map<String, Object>>map(d -> Map.of(
                        "sourceCode", d.getSourceCode(),
                        "updatedAt", d.getUpdatedAt()
                ))
                .orElse(Map.of("found", false));
    }

    @PutMapping("/{slug}/{language}")
    @Transactional
    public Map<String, Object> saveDraft(
            @PathVariable String slug,
            @PathVariable String language,
            @Valid @RequestBody SaveDraftRequest req,
            @AuthenticationPrincipal User user
    ) {
        String lang = language.trim().toLowerCase();
        CodeDraft draft = draftRepository
                .findByUserIdAndProblemSlugAndLanguage(user.getId(), slug, lang)
                .orElseGet(() -> {
                    CodeDraft created = new CodeDraft();
                    created.setUser(user);
                    created.setProblemSlug(slug);
                    created.setLanguage(lang);
                    return created;
                });
        draft.setSourceCode(req.sourceCode());
        draft.setUpdatedAt(Instant.now());
        CodeDraft saved = draftRepository.save(draft);
        return Map.of("saved", true, "updatedAt", saved.getUpdatedAt());
    }
}
