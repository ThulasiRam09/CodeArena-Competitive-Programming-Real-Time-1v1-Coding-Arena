package com.codearena.execution;

import com.codearena.submission.Verdict;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@ConditionalOnProperty(name = "codearena.execution.mode", havingValue = "judge0")
public class Judge0ExecutionClient implements ExecutionService {

    private static final Map<String, Integer> LANGUAGE_IDS = Map.of(
            "c", 50,
            "cpp", 54,
            "java", 62,
            "javascript", 63,
            "typescript", 74,
            "python", 71,
            "go", 60,
            "csharp", 51
    );

    private final RestClient restClient;

    public Judge0ExecutionClient(
            @Value("${codearena.execution.judge0-url}") String judge0Url,
            @Value("${codearena.execution.judge0-api-key:}") String apiKey
    ) {
        RestClient.Builder builder = RestClient.builder().baseUrl(judge0Url);
        if (apiKey != null && !apiKey.isBlank()) {
            builder.defaultHeader("X-Auth-Token", apiKey);
        }
        this.restClient = builder.build();
    }

    @Override
    @SuppressWarnings("unchecked")
    public ExecutionResult execute(String language, String sourceCode, List<TestInput> tests, int timeLimitMs, int memoryLimitMb) {
        Integer langId = LANGUAGE_IDS.get(language.toLowerCase());
        if (langId == null) {
            return new ExecutionResult(Verdict.COMPILATION_ERROR, 0, tests.size(), 0, 0,
                    "Unsupported language: " + language, List.of());
        }

        List<CaseResult> results = new ArrayList<>();
        int passed = 0;
        int totalTimeMs = 0;
        int peakMemKb = 0;
        Verdict overall = Verdict.ACCEPTED;
        String firstErr = "";
        int memoryLimitKb = Math.max(64000, memoryLimitMb * 1024);

        for (int i = 0; i < tests.size(); i++) {
            TestInput tc = tests.get(i);
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("language_id", langId);
            body.put("source_code", encode(sourceCode));
            body.put("stdin", encode(tc.input()));
            body.put("expected_output", encode(tc.expectedOutput()));
            body.put("cpu_time_limit", Math.max(1.0, timeLimitMs / 1000.0));
            body.put("memory_limit", memoryLimitKb);
            body.put("enable_network", false);

            Map<String, Object> resp = restClient.post()
                    .uri("/submissions?base64_encoded=true&wait=true")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(Map.class);

            if (resp == null) {
                overall = Verdict.RUNTIME_ERROR;
                firstErr = "Judge0 returned an empty response.";
                break;
            }

            Map<String, Object> status = (Map<String, Object>) resp.get("status");
            int statusId = status != null ? ((Number) status.get("id")).intValue() : 0;
            String statusDesc = status != null ? String.valueOf(status.getOrDefault("description", "")) : "";
            String stdout = decode((String) resp.get("stdout"));
            String stderr = decode((String) resp.get("stderr"));
            String compileOut = decode((String) resp.get("compile_output"));
            int runtimeMs = parseRuntimeMs(resp.get("time"));
            int memKb = resp.get("memory") instanceof Number n ? n.intValue() : 0;
            totalTimeMs += runtimeMs;
            peakMemKb = Math.max(peakMemKb, memKb);

            boolean isCustomNoExpected = !tc.hidden() && (tc.expectedOutput() == null || tc.expectedOutput().isBlank());
            Verdict v = mapStatus(statusId, statusDesc, stderr, isCustomNoExpected);
            boolean ok = v == Verdict.ACCEPTED;
            if (ok) passed++;
            else if (overall == Verdict.ACCEPTED) overall = v;
            if (!ok && firstErr.isEmpty()) firstErr = !compileOut.isBlank() ? compileOut : stderr;

            results.add(new CaseResult(
                    i + 1, tc.hidden(), ok,
                    tc.hidden() ? "[Hidden]" : tc.input(),
                    tc.hidden() ? "[Hidden]" : tc.expectedOutput(),
                    tc.hidden() ? (ok ? "[Hidden test passed]" : "[Hidden test mismatch]") : stdout.trim(),
                    v, runtimeMs
            ));
        }

        return new ExecutionResult(overall, passed, tests.size(),
                Math.max(1, totalTimeMs / Math.max(1, results.size())), peakMemKb, firstErr, results);
    }

    private Verdict mapStatus(int statusId, String statusDesc, String stderr, boolean isCustomNoExpected) {
        if (isCustomNoExpected && (statusId == 3 || statusId == 4)) {
            return Verdict.ACCEPTED;
        }
        return switch (statusId) {
            case 3 -> Verdict.ACCEPTED;
            case 4 -> Verdict.WRONG_ANSWER;
            case 5 -> Verdict.TIME_LIMIT_EXCEEDED;
            case 6 -> Verdict.COMPILATION_ERROR;
            default -> {
                String combined = (statusDesc + " " + stderr).toLowerCase();
                if (combined.contains("memory") || combined.contains("oom") || combined.contains("out of memory")) {
                    yield Verdict.MEMORY_LIMIT_EXCEEDED;
                }
                yield Verdict.RUNTIME_ERROR;
            }
        };
    }

    private int parseRuntimeMs(Object raw) {
        if (raw == null) return 1;
        try {
            return Math.max(1, (int) Math.round(Double.parseDouble(raw.toString()) * 1000.0));
        } catch (NumberFormatException ex) {
            return 1;
        }
    }

    private String encode(String s) {
        return Base64.getEncoder().encodeToString((s == null ? "" : s).getBytes());
    }

    private String decode(String s) {
        if (s == null || s.isBlank()) return "";
        return new String(Base64.getDecoder().decode(s));
    }
}
