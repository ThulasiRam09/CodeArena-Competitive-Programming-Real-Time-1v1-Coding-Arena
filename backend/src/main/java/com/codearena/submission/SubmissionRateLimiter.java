package com.codearena.submission;

import com.codearena.common.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class SubmissionRateLimiter {

    private static final long WINDOW_MS = 60_000L;
    private static final int MAX_RUNS_PER_MINUTE = 25;
    private static final int MAX_SUBMITS_PER_MINUTE = 12;

    private final ConcurrentHashMap<UUID, Deque<Long>> runWindows = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<UUID, Deque<Long>> submitWindows = new ConcurrentHashMap<>();

    public void checkRun(UUID userId) {
        checkLimit(runWindows, userId, MAX_RUNS_PER_MINUTE, "Too many Run requests. Please wait a minute and try again.");
    }

    public void checkSubmit(UUID userId) {
        checkLimit(submitWindows, userId, MAX_SUBMITS_PER_MINUTE, "Too many Submit requests. Please wait a minute before submitting again.");
    }

    private void checkLimit(ConcurrentHashMap<UUID, Deque<Long>> map, UUID userId, int maxRequests, String message) {
        long now = System.currentTimeMillis();
        Deque<Long> deque = map.computeIfAbsent(userId, k -> new ArrayDeque<>());
        synchronized (deque) {
            while (!deque.isEmpty() && now - deque.peekFirst() > WINDOW_MS) {
                deque.pollFirst();
            }
            if (deque.size() >= maxRequests) {
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED", message);
            }
            deque.addLast(now);
        }
    }
}
