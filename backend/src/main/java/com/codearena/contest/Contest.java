package com.codearena.contest;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "contests")
public class Contest {

    public enum ContestType { WEEKLY, BIWEEKLY, BEGINNER, ADVANCED, UNIVERSITY, PRIVATE }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 100)
    private String slug;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, length = 1000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private ContestType type = ContestType.WEEKLY;

    @Column(nullable = false, length = 32)
    private String difficulty = "Mixed";

    @Column(nullable = false)
    private Instant startTime;

    @Column(nullable = false)
    private Instant endTime;

    @Column(nullable = false)
    private int participantCount = 0;

    @Column(nullable = false, length = 1000)
    private String rules = "Standard CodeArena scoring. Incorrect attempts incur a 5-minute penalty.";

    @Column
    private Boolean privateContest = false;

    @Column(length = 32)
    private String inviteCode;

    public UUID getId() { return id; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public ContestType getType() { return type; }
    public void setType(ContestType type) { this.type = type; }
    public String getDifficulty() { return difficulty; }
    public void setDifficulty(String difficulty) { this.difficulty = difficulty; }
    public Instant getStartTime() { return startTime; }
    public void setStartTime(Instant startTime) { this.startTime = startTime; }
    public Instant getEndTime() { return endTime; }
    public void setEndTime(Instant endTime) { this.endTime = endTime; }
    public int getParticipantCount() { return participantCount; }
    public void setParticipantCount(int participantCount) { this.participantCount = participantCount; }
    public String getRules() { return rules; }
    public void setRules(String rules) { this.rules = rules; }
    public boolean isPrivateContest() { return Boolean.TRUE.equals(privateContest); }
    public void setPrivateContest(Boolean privateContest) { this.privateContest = privateContest; }
    public String getInviteCode() { return inviteCode; }
    public void setInviteCode(String inviteCode) { this.inviteCode = inviteCode; }

    public String getStatus() {
        Instant now = Instant.now();
        if (now.isBefore(startTime)) return "UPCOMING";
        if (now.isAfter(endTime)) return "PAST";
        return "LIVE";
    }
}
