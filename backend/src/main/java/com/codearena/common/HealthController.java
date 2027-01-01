package com.codearena.common;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/health")
public class HealthController {

    @Value("${codearena.execution.mode}")
    private String executionMode;

    @Value("${codearena.redis.enabled}")
    private boolean redisEnabled;

    @GetMapping
    public Map<String, Object> health() {
        return Map.of(
                "status", "UP",
                "executionMode", executionMode,
                "redisEnabled", redisEnabled,
                "timestamp", Instant.now()
        );
    }
}
