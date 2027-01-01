package com.codearena.execution;

import com.codearena.submission.Verdict;
import java.util.List;

public interface ExecutionService {

    record TestInput(String input, String expectedOutput, boolean hidden) {}

    record CaseResult(
            int index,
            boolean hidden,
            boolean passed,
            String input,
            String expectedOutput,
            String actualOutput,
            Verdict verdict,
            int runtimeMs
    ) {}

    record ExecutionResult(
            Verdict verdict,
            int passedTests,
            int totalTests,
            int runtimeMs,
            int memoryKb,
            String errorOutput,
            List<CaseResult> cases
    ) {}

    ExecutionResult execute(String language, String sourceCode, List<TestInput> tests, int timeLimitMs, int memoryLimitMb);

    default ExecutionResult execute(String language, String sourceCode, List<TestInput> tests, int timeLimitMs) {
        return execute(language, sourceCode, tests, timeLimitMs, 256);
    }
}
