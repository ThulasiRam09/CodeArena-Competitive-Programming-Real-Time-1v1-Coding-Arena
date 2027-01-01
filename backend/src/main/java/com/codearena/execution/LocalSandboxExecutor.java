package com.codearena.execution;

import com.codearena.submission.Verdict;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;

/**
 * Local development execution adapter used when Docker/Judge0 is unavailable.
 * Runs code in an isolated temp directory with hard timeouts and output capping.
 * Never use in untrusted multi-tenant production; use Judge0ExecutionClient instead.
 */
@Service
@ConditionalOnProperty(name = "codearena.execution.mode", havingValue = "local-dev", matchIfMissing = true)
public class LocalSandboxExecutor implements ExecutionService {

    private static final int MAX_OUTPUT_CHARS = 8000;

    @Override
    public ExecutionResult execute(String language, String sourceCode, List<TestInput> tests, int timeLimitMs, int memoryLimitMb) {
        String lang = language == null ? "javascript" : language.trim().toLowerCase();
        long timeoutMs = Math.max(500, Math.min(timeLimitMs, 5000));
        int safeMemMb = Math.max(64, Math.min(memoryLimitMb, 512));
        Path tempDir = null;

        try {
            tempDir = Files.createTempDirectory("codearena-exec-");
            List<String> runCmd = prepareExecutable(lang, sourceCode, tempDir, safeMemMb);

            List<CaseResult> caseResults = new ArrayList<>();
            int passed = 0;
            int totalRuntime = 0;
            Verdict overall = Verdict.ACCEPTED;
            String firstError = "";

            for (int i = 0; i < tests.size(); i++) {
                TestInput tc = tests.get(i);
                long start = System.nanoTime();
                ProcessOutcome outcome = runProcess(runCmd, tc.input(), tempDir, timeoutMs);
                int elapsedMs = (int) Math.max(1, (System.nanoTime() - start) / 1_000_000L);
                totalRuntime += elapsedMs;

                if (outcome.timedOut()) {
                    overall = Verdict.TIME_LIMIT_EXCEEDED;
                    if (firstError.isEmpty()) firstError = "Execution exceeded " + timeoutMs + " ms time limit.";
                    caseResults.add(buildCase(i + 1, tc, false, "Time Limit Exceeded", Verdict.TIME_LIMIT_EXCEEDED, elapsedMs));
                    break;
                }
                if (outcome.exitCode() != 0) {
                    String cleanErr = sanitizeTempPath(truncate(outcome.stderr()), tempDir);
                    boolean isOom = cleanErr.toLowerCase().contains("outofmemoryerror") || cleanErr.toLowerCase().contains("memoryerror");
                    Verdict errVerdict = isOom ? Verdict.MEMORY_LIMIT_EXCEEDED : Verdict.RUNTIME_ERROR;
                    overall = errVerdict;
                    if (firstError.isEmpty()) firstError = cleanErr;
                    caseResults.add(buildCase(i + 1, tc, false, cleanErr, errVerdict, elapsedMs));
                    continue;
                }

                String actual = normalize(outcome.stdout());
                String expected = normalize(tc.expectedOutput());
                boolean isCustomRun = !tc.hidden() && expected.isEmpty();
                boolean match = isCustomRun || actual.equals(expected);
                if (match) {
                    passed++;
                } else if (overall == Verdict.ACCEPTED) {
                    overall = Verdict.WRONG_ANSWER;
                }

                caseResults.add(buildCase(
                        i + 1,
                        tc,
                        match,
                        tc.hidden() ? (match ? "[Hidden test passed]" : "[Hidden test mismatch]") : truncate(actual),
                        match ? Verdict.ACCEPTED : Verdict.WRONG_ANSWER,
                        elapsedMs
                ));
            }

            return new ExecutionResult(
                    overall,
                    passed,
                    tests.size(),
                    Math.max(1, totalRuntime / Math.max(1, caseResults.size())),
                    0,
                    firstError,
                    caseResults
            );
        } catch (CompileFailureException ex) {
            return new ExecutionResult(Verdict.COMPILATION_ERROR, 0, tests.size(), 0, 0,
                    sanitizeTempPath(truncate(ex.getMessage()), tempDir), List.of());
        } catch (IOException | InterruptedException ex) {
            if (ex instanceof InterruptedException) Thread.currentThread().interrupt();
            return new ExecutionResult(Verdict.RUNTIME_ERROR, 0, tests.size(), 0, 0,
                    "Local executor failed: " + ex.getMessage(), List.of());
        } finally {
            cleanup(tempDir);
        }
    }

    private CaseResult buildCase(int index, TestInput tc, boolean passed, String actual, Verdict verdict, int runtimeMs) {
        return new CaseResult(
                index,
                tc.hidden(),
                passed,
                tc.hidden() ? "[Hidden]" : tc.input(),
                tc.hidden() ? "[Hidden]" : tc.expectedOutput(),
                actual,
                verdict,
                runtimeMs
        );
    }

    private List<String> prepareExecutable(String lang, String sourceCode, Path dir, int memLimitMb)
            throws IOException, InterruptedException {
        boolean isWindows = System.getProperty("os.name", "").toLowerCase().contains("win");
        return switch (lang) {
            case "javascript", "js" -> {
                Path file = dir.resolve("solution.js");
                Files.writeString(file, sourceCode, StandardCharsets.UTF_8);
                yield List.of("node", file.toString());
            }
            case "python", "py" -> {
                Path file = dir.resolve("solution.py");
                Files.writeString(file, sourceCode, StandardCharsets.UTF_8);
                yield List.of("python", file.toString());
            }
            case "java" -> {
                Path file = dir.resolve("Main.java");
                Files.writeString(file, sourceCode, StandardCharsets.UTF_8);
                ProcessOutcome compile = runProcess(List.of("javac", file.toString()), "", dir, 8000);
                if (compile.exitCode() != 0) {
                    throw new CompileFailureException(compile.stderr().isBlank() ? compile.stdout() : compile.stderr());
                }
                yield List.of("java", "-Xmx" + memLimitMb + "m", "-cp", dir.toString(), "Main");
            }
            case "c" -> {
                Path file = dir.resolve("solution.c");
                Path bin = dir.resolve(isWindows ? "solution.exe" : "solution");
                Files.writeString(file, sourceCode, StandardCharsets.UTF_8);
                try {
                    ProcessOutcome compile = runProcess(List.of("gcc", "-O2", file.toString(), "-o", bin.toString()), "", dir, 10000);
                    if (compile.exitCode() != 0) {
                        throw new CompileFailureException(compile.stderr().isBlank() ? compile.stdout() : compile.stderr());
                    }
                    yield List.of(bin.toString());
                } catch (IOException e) {
                    throw new CompileFailureException("gcc compiler is not installed locally. Install GCC or enable Judge0 mode for C.");
                }
            }
            case "cpp", "c++" -> {
                Path file = dir.resolve("solution.cpp");
                Path bin = dir.resolve(isWindows ? "solution.exe" : "solution");
                Files.writeString(file, sourceCode, StandardCharsets.UTF_8);
                try {
                    ProcessOutcome compile = runProcess(List.of("g++", "-O2", "-std=c++17", file.toString(), "-o", bin.toString()), "", dir, 10000);
                    if (compile.exitCode() != 0) {
                        throw new CompileFailureException(compile.stderr().isBlank() ? compile.stdout() : compile.stderr());
                    }
                    yield List.of(bin.toString());
                } catch (IOException e) {
                    throw new CompileFailureException("g++ compiler is not installed locally. Install G++ or enable Judge0 mode for C++.");
                }
            }
            default -> throw new CompileFailureException(
                    "Unsupported language: " + lang + ". Supported languages: Java, Python, C, C++, JavaScript."
            );
        };
    }

    private ProcessOutcome runProcess(List<String> cmd, String stdin, Path workDir, long timeoutMs)
            throws IOException, InterruptedException {
        ProcessBuilder pb = new ProcessBuilder(cmd);
        pb.directory(workDir.toFile());
        Process proc = pb.start();

        try (OutputStream os = proc.getOutputStream()) {
            os.write(stdin.getBytes(StandardCharsets.UTF_8));
            os.flush();
        } catch (IOException ignored) {
            // Process may exit early before consuming stdin.
        }

        boolean finished = proc.waitFor(timeoutMs, TimeUnit.MILLISECONDS);
        if (!finished) {
            proc.destroyForcibly();
            return new ProcessOutcome(-1, "", "Timed out", true);
        }

        String stdout = new String(proc.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        String stderr = new String(proc.getErrorStream().readAllBytes(), StandardCharsets.UTF_8);
        return new ProcessOutcome(proc.exitValue(), stdout, stderr, false);
    }

    private String normalize(String raw) {
        if (raw == null) return "";
        return raw.replace("\r\n", "\n").trim();
    }

    private String truncate(String raw) {
        if (raw == null) return "";
        return raw.length() <= MAX_OUTPUT_CHARS ? raw : raw.substring(0, MAX_OUTPUT_CHARS) + "\n...[truncated]";
    }

    private String sanitizeTempPath(String raw, Path tempDir) {
        if (raw == null || tempDir == null) return raw == null ? "" : raw;
        String dirStr = tempDir.toAbsolutePath().toString();
        return raw.replace(dirStr + "\\", "").replace(dirStr + "/", "").replace(dirStr, "");
    }

    private void cleanup(Path dir) {
        if (dir == null) return;
        try (Stream<Path> walk = Files.walk(dir)) {
            walk.sorted(Comparator.reverseOrder()).forEach(path -> {
                try {
                    Files.deleteIfExists(path);
                } catch (IOException ignored) {
                    // Best-effort temp cleanup.
                }
            });
        } catch (IOException ignored) {
            // Best-effort temp cleanup.
        }
    }

    private record ProcessOutcome(int exitCode, String stdout, String stderr, boolean timedOut) {}

    private static class CompileFailureException extends RuntimeException {
        CompileFailureException(String message) {
            super(message);
        }
    }
}
