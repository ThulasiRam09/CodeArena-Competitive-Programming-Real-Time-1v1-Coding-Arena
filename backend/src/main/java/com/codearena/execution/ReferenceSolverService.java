package com.codearena.execution;

import org.springframework.stereotype.Service;

import java.math.BigInteger;
import java.util.*;

/**
 * Computes trusted expected outputs server-side for custom inputs on core problems
 * so CodeArena can display LeetCode-style Output vs Expected comparisons.
 */
@Service
public class ReferenceSolverService {

    public Optional<String> computeExpected(String slug, String rawInput) {
        if (slug == null || rawInput == null) return Optional.empty();
        try {
            return switch (slug) {
                case "reverse-string" -> Optional.of(new StringBuilder(rawInput.replace("\r\n", "\n").trim()).reverse().toString());
                case "valid-palindrome" -> Optional.of(solveValidPalindrome(rawInput));
                case "two-sum" -> solveTwoSum(rawInput);
                case "maximum-subarray" -> solveMaximumSubarray(rawInput);
                case "climbing-stairs" -> solveClimbingStairs(rawInput);
                default -> Optional.empty();
            };
        } catch (RuntimeException ex) {
            // Malformed custom input — fall back to running without auto-expected comparison.
            return Optional.empty();
        }
    }

    private String solveValidPalindrome(String raw) {
        StringBuilder cleaned = new StringBuilder();
        for (int i = 0; i < raw.length(); i++) {
            char ch = raw.charAt(i);
            if (Character.isLetterOrDigit(ch)) {
                cleaned.append(Character.toLowerCase(ch));
            }
        }
        int l = 0;
        int r = cleaned.length() - 1;
        while (l < r) {
            if (cleaned.charAt(l++) != cleaned.charAt(r--)) return "NO";
        }
        return "YES";
    }

    private Optional<String> solveTwoSum(String raw) {
        String[] tokens = raw.trim().split("\\s+");
        if (tokens.length < 4) return Optional.empty();
        int n = Integer.parseInt(tokens[0]);
        long target = Long.parseLong(tokens[1]);
        if (tokens.length < 2 + n) return Optional.empty();
        Map<Long, Integer> seen = new HashMap<>();
        for (int i = 0; i < n; i++) {
            long val = Long.parseLong(tokens[2 + i]);
            long need = target - val;
            if (seen.containsKey(need)) {
                return Optional.of(seen.get(need) + " " + i);
            }
            seen.put(val, i);
        }
        return Optional.empty();
    }

    private Optional<String> solveMaximumSubarray(String raw) {
        String[] tokens = raw.trim().split("\\s+");
        if (tokens.length < 2) return Optional.empty();
        int n = Integer.parseInt(tokens[0]);
        if (n <= 0 || tokens.length < 1 + n) return Optional.empty();
        long curr = Long.parseLong(tokens[1]);
        long best = curr;
        for (int i = 1; i < n; i++) {
            long val = Long.parseLong(tokens[1 + i]);
            curr = Math.max(val, curr + val);
            best = Math.max(best, curr);
        }
        return Optional.of(String.valueOf(best));
    }

    private Optional<String> solveClimbingStairs(String raw) {
        int n = Integer.parseInt(raw.trim().split("\\s+")[0]);
        if (n < 1 || n > 200) return Optional.empty();
        if (n == 1) return Optional.of("1");
        BigInteger prev = BigInteger.ONE;
        BigInteger curr = BigInteger.TWO;
        for (int i = 3; i <= n; i++) {
            BigInteger next = prev.add(curr);
            prev = curr;
            curr = next;
        }
        return Optional.of(curr.toString());
    }
}
