package com.codearena.submission;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface CodeDraftRepository extends JpaRepository<CodeDraft, UUID> {
    Optional<CodeDraft> findByUserIdAndProblemSlugAndLanguage(UUID userId, String problemSlug, String language);
}
